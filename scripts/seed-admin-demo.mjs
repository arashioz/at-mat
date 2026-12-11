import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../backend/package.json', import.meta.url));
const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');
const { planFromCatalog } = require('../backend/dist/kitchen/kitchen-planner.js');
const { BRINE_DESCRIPTION } = require('../backend/dist/common/brand-copy.js');
const env = { ...parseEnv(await readFile(new URL('../backend/.env', import.meta.url), 'utf8')), ...process.env };
assert.ok(process.env.MONGO_URI, 'Set MONGO_URI explicitly to the running local backend database.');
assert.ok(['localhost', '127.0.0.1'].includes(new URL(process.env.MONGO_URI).hostname), 'This seed runs on a local database only.');
const api = 'http://127.0.0.1:3010/api';
const digest = key => createHash('sha256').update(`atmat-admin-demo-v1:${key}`).digest('hex');
const oid = key => new ObjectId(digest(key).slice(0, 24));
const uuid = key => { const h = digest(key); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };
const now = Date.now(), ago = days => new Date(now - days * 86400000);
async function request(path, method = 'GET', body, token) {
  const response = await fetch(`${api}${path}`, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, ...(body && { body: JSON.stringify(body) }) });
  const data = await response.json();
  if (!response.ok) throw new Error(`${method} ${path} failed (${response.status}): ${data.message ?? 'request failed'}`);
  return data;
}
const auth = await request('/auth/login', 'POST', { identifier: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD });
const client = await new MongoClient(process.env.MONGO_URI).connect();
try {
  const db = client.db();
  assert.ok(await db.collection('users').findOne({ _id: new ObjectId(auth.user._id) }), 'The database must match the authenticated local backend.');
  const [catalog, products, assets, recipes, articles] = await Promise.all([
    request('/sales-outlets/catalog', 'GET', undefined, auth.accessToken), request('/products', 'GET', undefined, auth.accessToken),
    request('/storage/images?available=1', 'GET', undefined, auth.accessToken), request('/public/recipes'), request('/public/articles'),
  ]);
  const report = { productsCreated: 0, productsKept: 0, membersCreated: 0, conversationsCreated: 0, favoritesCreated: 0, savedCreated: 0, commentsCreated: 0 };
  for (const product of catalog) {
    const sku = `AT-${product.slug.toUpperCase()}-180`;
    if (products.some(row => row.flavor === product.slug || row.sku === sku)) { report.productsKept++; continue; }
    const image = assets.findLast(row => row.description === `${product.slug}-lid-1k`);
    assert.ok(image, `Registered product image missing for ${product.slug}`);
    const description = product.slug === 'brine' ? BRINE_DESCRIPTION : `${product.label} ات‌مت، بسته‌بندی ۱۸۰ گرمی.`;
    await request('/products', 'POST', { name: product.label, sku, flavor: product.slug, category: 'تن ماهی', unit: 'قوطی', netWeightGrams: 180, description, price: null, stockQuantity: null, imageKey: image.key, isActive: true }, auth.accessToken);
    report.productsCreated++;
  }
  const names = ['نازنین', 'آرمان', 'سپیده', 'سامان', 'نگین', 'کیان', 'مهمان یک', 'مهمان دو'];
  const members = [];
  for (const [index, label] of names.entries()) {
    const _id = oid(`member:${index}`), guest = index >= 6;
    const existing = await db.collection('kitchen_members').findOne({ _id });
    if (existing) assert.equal(existing.isSample, true, 'Never overwrite a real member.');
    else {
      const row = { _id, name: `کاربر نمونه · ${label}`, guest, isSample: true, isActive: ![4, 5].includes(index), phone: '', city: ['تهران', 'شیراز', 'اصفهان'][index % 3], bio: 'پروفایل نمونه برای بررسی تجربهٔ مدیریت کاربران؛ اطلاعات واقعی نیست.', adminNote: 'دادهٔ سید اولیهٔ ادمین. این حساب امکان ورود به سایت ندارد.', createdAt: ago([1, 2, 4, 12, 24, 36, 1, 3][index]), updatedAt: ago(index % 3), lastLoginAt: ago(index % 5) };
      if (!guest) Object.assign(row, { email: `demo-member-${index + 1}@example.invalid`, passwordHash: await bcrypt.hash(randomBytes(32).toString('hex'), 12) });
      const inserted = await db.collection('kitchen_members').updateOne({ _id }, { $setOnInsert: row }, { upsert: true }); report.membersCreated += inserted.upsertedCount;
    }
    members.push(await db.collection('kitchen_members').findOne({ _id }));
  }
  const prompts = ['سالاد تن برای دو نفر بدون لبنیات', 'با تن و سیب‌زمینی برای چهار نفر غذا می‌خوام', 'لیست خرید یک سالاد تن برای دو نفر'];
  for (const [index, member] of members.entries()) {
    const conversationId = uuid(`conversation:${index}`), prompt = prompts[index % prompts.length], reply = planFromCatalog(recipes, [], prompt);
    assert.ok(reply.recipe, 'A sample reply must use a published recipe.');
    const at = ago((index % 4) + .1), messageId = uuid(`assistant:${index}`);
    const row = { _id: conversationId, memberId: member._id, title: `گفتگوی نمونه · ${prompt}`, messages: [
      { id: uuid(`user:${index}`), requestId: uuid(`request:${index}`), role: 'user', text: `نمونهٔ آزمایشی: ${prompt}`, createdAt: at.toISOString() },
      { id: messageId, requestId: uuid(`request:${index}`), role: 'assistant', text: reply.text, reply, createdAt: at.toISOString() },
    ], busyUntil: null, lease: null, createdAt: at, updatedAt: at };
    const conversation = await db.collection('kitchen_conversations').updateOne({ _id: conversationId, memberId: member._id }, { $setOnInsert: row }, { upsert: true }); report.conversationsCreated += conversation.upsertedCount;
    if (!member.guest) {
      for (const offset of [0, 2]) {
        const recipe = recipes[(index + offset) % recipes.length];
        const favorite = await db.collection('kitchen_favorites').updateOne({ memberId: member._id, slug: recipe.slug }, { $setOnInsert: { memberId: member._id, slug: recipe.slug, title: recipe.title, createdAt: at, updatedAt: at } }, { upsert: true }); report.favoritesCreated += favorite.upsertedCount;
      }
      if (index < 4) { const saved = await db.collection('kitchen_saved_recipes').updateOne({ memberId: member._id, messageId }, { $setOnInsert: { memberId: member._id, messageId, conversationId, recipe: reply.recipe, createdAt: at, updatedAt: at } }, { upsert: true }); report.savedCreated += saved.upsertedCount; }
    }
  }
  const examples = ['برای نسخهٔ بدون لبنیات چه جایگزینی پیشنهاد می‌کنید؟', 'مراحل تهیه روشن و قابل دنبال‌کردن بود.', 'آیا می‌شود این رسپی را برای چهار نفر تنظیم کرد؟', 'دربارهٔ طعم و روش مصرف بیشتر توضیح بدهید.', 'اندازهٔ وعده در جدول غذایی برایم سؤال بود.', 'یک پیشنهاد برای آماده‌سازی سریع‌تر دارم.'];
  for (let index = 0; index < 12; index++) {
    const kind = index % 3 === 0 && articles.length ? 'article' : index % 3 === 1 ? 'flavor' : 'recipe';
    const target = kind === 'article' ? articles[index % articles.length] : kind === 'flavor' ? catalog[index % catalog.length] : recipes[index % recipes.length];
    const member = index % 4 === 0 ? null : members[index % 6], requestId = uuid(`comment:${index}`), _id = oid(`comment:${index}`);
    const status = index < 6 ? 'pending' : index < 10 ? 'approved' : 'rejected';
    const existing = await db.collection('recipecomments').findOne({ _id });
    if (existing) assert.equal(existing.isSample, true, 'Never overwrite a real comment.');
    const inserted = await db.collection('recipecomments').updateOne({ _id }, { $setOnInsert: {
      _id, requestId, targetKind: kind, targetSlug: target.slug, targetTitle: target.title ?? target.label, ...(kind === 'recipe' && { recipeId: target.id }),
      name: member?.name ?? `مهمان نمونه ${index + 1}`, email: member?.email ?? `demo-visitor-${index + 1}@example.invalid`, ...(member && { memberId: member._id }),
      message: `دیدگاه نمونه — ${examples[index % examples.length]}`, status, revision: 0, isSample: true, moderationNote: 'دادهٔ نمونه برای بررسی رابط مدیریت؛ در سایت منتشر نمی‌شود.', createdAt: ago((index % 6) + .2), ...(status !== 'pending' && { reviewedBy: auth.user._id, reviewedAt: ago(index % 3) }),
    } }, { upsert: true }); report.commentsCreated += inserted.upsertedCount;
  }
  console.log(JSON.stringify(report, null, 2));
} finally { await client.close(); }

import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { createRequire } from 'node:module';
import { localCaptcha } from './local-captcha-fixture.mjs';
const require = createRequire(import.meta.url);
const { MongoClient, ObjectId } = require('mongodb');
const env = { ...parseEnv(await readFile(new URL('../.env', import.meta.url), 'utf8')), ...process.env };
const api = env.ATMAT_QA_API ?? 'http://127.0.0.1:3010/api';
const site = env.ATMAT_QA_SITE ?? 'http://localhost:3002';
const fixturePath = new URL('../../artifacts/qc-2026-11-29/community-fixture.json', import.meta.url);
assert.ok(['localhost', '127.0.0.1'].includes(new URL(api).hostname), 'local tests only');
assert.ok(['localhost', '127.0.0.1'].includes(new URL(site).hostname), 'local tests only');
assert.ok(['localhost', '127.0.0.1'].includes(new URL(env.MONGO_URI).hostname), 'local database only');
async function cleanup(db, fixture) {
  const memberIds = fixture.memberIds.map(id => new ObjectId(id));
  for (const collection of ['kitchen_sessions', 'kitchen_conversations', 'kitchen_saved_recipes', 'kitchen_favorites']) await db.collection(collection).deleteMany({ memberId: { $in: memberIds } });
  await db.collection('recipecomments').deleteMany({ requestId: { $in: fixture.requestIds } });
  await db.collection('kitchen_members').deleteMany({ _id: { $in: memberIds } });
}
if (env.COMMUNITY_QA_CLEAN === '1') {
  const client = await new MongoClient(env.MONGO_URI).connect();
  try { await cleanup(client.db(), JSON.parse(await readFile(fixturePath, 'utf8'))); await unlink(fixturePath); console.log('Temporary community QA records removed.'); }
  finally { await client.close(); }
} else test('site-member profiles, ownership, favorites and moderation work end to end', async () => {
  const database = await new MongoClient(env.MONGO_URI).connect();
  const fixture = { memberIds: [], requestIds: [], recipeSlug: '', userId: '', tag: randomUUID() };
  let checks = 0;
  let preserved = false;
  // Known local fixture signed with this test instance's secret; no production CAPTCHA is solved or bypassed.
  const captcha = () => localCaptcha(env.JWT_SECRET);
  async function request(url, { method = 'GET', body, headers = {}, status = 200 } = {}) {
    const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json', ...headers }, ...(body !== undefined && { body: JSON.stringify(body) }) });
    const data = await response.json();
    assert.equal(response.status, status, `${method} ${new URL(url).pathname}: ${JSON.stringify({ ...data, token: undefined, accessToken: undefined })}`); checks++;
    return { data, response };
  }
  const a = { cookie: '' }, b = { cookie: '' };
  async function consumer(client, path, method = 'GET', body, status = 200) {
    const { data, response } = await request(`${site}/api/kitchen/${path}`, { method, body, status, headers: { Origin: site, ...(client.cookie && { Cookie: client.cookie }) } });
    const cookie = response.headers.get('set-cookie'); if (cookie) client.cookie = cookie.split(';')[0];
    assert.equal(data.token, undefined);
    if (data.user && !fixture.memberIds.includes(data.user.id)) fixture.memberIds.push(data.user.id);
    return data;
  }
  try {
    const login = await request(`${api}/auth/login`, { method: 'POST', body: { identifier: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }, status: 200 });
    const headers = { Authorization: `Bearer ${login.data.accessToken}` };
    const admin = async (path, method = 'GET', body, status = 200) => (await request(`${api}${path}`, { method, body, status, headers })).data;
    await request(`${api}/site-users`, { status: 401 }); await request(`${api}/comments`, { status: 401 });
    const recipes = (await request(`${api}/public/recipes`)).data;
    const articles = (await request(`${api}/public/articles`)).data;
    fixture.recipeSlug = recipes[0].slug;
    await consumer(a, 'session', 'POST', {}, 201); await consumer(b, 'session', 'POST', {}, 201);
    const guestCookie = a.cookie;
    const conversationId = randomUUID();
    await consumer(a, `conversations/${conversationId}`, 'PUT', {});
    const chat = await consumer(a, `conversations/${conversationId}/messages`, 'POST', { requestId: randomUUID(), text: 'با تن و سیب‌زمینی برای دو نفر غذا می‌خوام' }, 201);
    assert.ok(chat.messages[1].reply.recipe);
    const account = { name: 'کاربر آزمایشی مدیریت', email: `community-qa-${fixture.tag}@example.invalid`, password: randomUUID() };
    const registered = await consumer(a, 'register', 'POST', { ...account, ...captcha() }, 201);
    fixture.userId = registered.user.id;
    await consumer({ cookie: guestCookie }, 'conversations', 'GET', undefined, 401);
    await consumer(a, 'profile', 'PUT', { name: account.name, phone: '', city: 'تهران', bio: 'پروفایل آزمایشی برای بررسی مدیریت کاربران.' });
    await consumer(a, 'profile', 'PUT', { name: account.name, phone: '', city: '', bio: '', role: 'admin' }, 400);
    await consumer(a, `favorites/${fixture.recipeSlug}`, 'PUT'); await consumer(a, `favorites/${fixture.recipeSlug}`, 'PUT');
    assert.equal((await consumer(a, `favorites/${fixture.recipeSlug}`)).saved, true);
    assert.equal((await consumer(a, 'favorites')).total, 1);
    await consumer(b, `favorites/${fixture.recipeSlug}`, 'PUT', undefined, 401);
    await consumer(a, 'saved', 'POST', { conversationId, messageId: chat.messages[1].id }, 201);
    const detail = await admin(`/site-users/${fixture.userId}`);
    assert.deepEqual(detail.totals, { conversations: 1, saved: 1, favorites: 1 });
    assert.equal(detail.member.city, 'تهران'); assert.equal(detail.member.passwordHash, undefined);
    assert.equal((await admin(`/site-users/${fixture.userId}/conversations/${conversationId}`)).messages.length, 2);
    await admin(`/site-users/${fixture.memberIds[1]}/conversations/${conversationId}`, 'GET', undefined, 404);
    await request(`${api}/site-users/${fixture.userId}`, { headers: { Authorization: `Bearer ${a.cookie.split('=')[1]}` }, status: 401 });
    await consumer(b, `conversations/${conversationId}`, 'GET', undefined, 404);
    const targets = [{ kind: 'recipe', slug: fixture.recipeSlug }, { kind: 'flavor', slug: 'smoked' }, ...(articles.length ? [{ kind: 'article', slug: articles[0].slug }] : [])];
    for (const [index, target] of targets.entries()) {
      const requestId = randomUUID(); fixture.requestIds.push(requestId);
      const message = `دیدگاه آزمایشی صف تأیید ${fixture.tag} ${index}`;
      const query = new URLSearchParams(target);
      const postUrl = `${site}/api/comments?${query}`;
      const body = () => ({ requestId, message, ...captcha() });
      for (const cookie of ['', b.cookie]) {
        await request(postUrl, { method: 'POST', status: 401, headers: { Origin: site, ...(cookie && { Cookie: cookie }) }, body: body() });
      }
      const memberHeaders = { Origin: site, Cookie: a.cookie };
      const post = await request(postUrl, { method: 'POST', status: 201, headers: memberHeaders, body: body() });
      assert.equal(post.data.accepted, true);
      if (index === 0) await request(postUrl, { method: 'POST', status: 201, headers: memberHeaders, body: body() });
      assert.ok(!(await request(`${site}/api/comments?${query}`)).data.items.some(item => item.message === message));
      const pending = await admin(`/comments?status=pending&q=${fixture.tag}`), row = pending.items.find(item => item.message === message);
      assert.ok(row); assert.equal(row.status, 'pending');
      assert.equal(pending.items.filter(item => item.message === message).length, 1);
      assert.equal(row.memberId, fixture.userId); assert.equal(row.name, account.name);
      assert.equal(row.email, '');
      await admin(`/comments/${row.id}`, 'PATCH', { status: 'approved', note: 'یادداشت خصوصی آزمایشی', revision: row.revision });
      await admin(`/comments/${row.id}`, 'PATCH', { status: 'rejected', note: '', revision: row.revision }, 409);
      const publicRow = (await request(`${site}/api/comments?${query}`)).data.items.find(item => item.id === row.id);
      assert.ok(publicRow); assert.deepEqual(Object.keys(publicRow).sort(), ['createdAt', 'id', 'message', 'name']);
      await admin(`/comments/${row.id}`, 'PATCH', { status: 'rejected', note: '', revision: row.revision + 1 });
      assert.ok(!(await request(`${site}/api/comments?${query}`)).data.items.some(item => item.id === row.id));
      await admin(`/comments/${row.id}`, 'PATCH', { status: 'pending', note: '', revision: row.revision + 2 });
    }
    const legacyId = randomUUID(); fixture.requestIds.push(legacyId);
    const legacyApi = `${api}/public/recipes/${fixture.recipeSlug}/comments`;
    const legacyWeb = `${site}/api/recipes/${fixture.recipeSlug}/comments`;
    const legacyMessage = `دیدگاه آزمایشی مسیر قبلی ${fixture.tag}`;
    const legacyBody = () => ({ requestId: legacyId, name: 'نام ارسالی قدیمی', email: 'legacy@example.invalid', message: legacyMessage, ...captcha() });
    await request(legacyApi, { method: 'POST', status: 401, body: legacyBody() });
    await request(legacyApi, { method: 'POST', status: 401, headers: { Authorization: `Bearer ${b.cookie.split('=')[1]}` }, body: legacyBody() });
    await request(legacyApi, { method: 'POST', status: 201, headers: { Authorization: `Bearer ${a.cookie.split('=')[1]}` }, body: legacyBody() });
    await request(legacyWeb, { method: 'POST', status: 401, headers: { Origin: site }, body: legacyBody() });
    await request(legacyWeb, { method: 'POST', status: 201, headers: { Origin: site, Cookie: a.cookie }, body: legacyBody() });
    const legacyRow = (await admin(`/comments?status=pending&q=${fixture.tag}`)).items.find(item => item.message === legacyMessage);
    assert.equal(legacyRow.name, account.name); assert.equal(legacyRow.memberId, fixture.userId); assert.equal(legacyRow.email, '');
    assert.ok(!(await request(`${api}/public/recipes/${fixture.recipeSlug}/comments`)).data.items.some(item => item.message.includes(fixture.tag)));
    const csrf = await fetch(`${site}/api/comments?kind=flavor&slug=smoked`, { method: 'POST', headers: { Origin: 'https://foreign.example', 'Content-Type': 'application/json' }, body: '{}' }); assert.equal(csrf.status, 403); checks++;
    await admin('/site-users?q=%5B&kind=all');
    await admin('/site-users?page=-1', 'GET', undefined, 400);
    const { id, guest, createdAt, updatedAt, lastLoginAt, isSample, ...editable } = detail.member;
    await admin(`/site-users/${id}`, 'PUT', { ...editable, isActive: false, adminNote: 'فقط در مدیریت' });
    assert.equal((await consumer(a, 'session')).user, null);
    await consumer(a, `conversations/${conversationId}`, 'GET', undefined, 401);
    await request(`${site}/api/comments?kind=flavor&slug=smoked`, { method: 'POST', status: 401, headers: { Origin: site, Cookie: a.cookie }, body: { requestId: randomUUID(), message: 'آزمایش حساب غیرفعال', ...captcha() } });
    await consumer(a, 'login', 'POST', { email: account.email, password: account.password, ...captcha() }, 401);
    await admin(`/site-users/${id}`, 'PUT', { ...editable, isActive: true, adminNote: 'فقط در مدیریت' });
    await consumer(a, 'login', 'POST', { email: account.email, password: account.password, ...captcha() }, 201);
    const session = await consumer(a, 'session'); assert.equal(session.user.adminNote, undefined); assert.equal(session.user.passwordHash, undefined);
    await consumer(a, `favorites/${fixture.recipeSlug}`, 'DELETE'); assert.equal((await consumer(a, 'favorites')).total, 0);
    await consumer(a, `favorites/${fixture.recipeSlug}`, 'PUT');
    assert.equal((await admin(`/comments?status=all&memberId=${fixture.userId}`)).total, targets.length + 1);
    console.log(JSON.stringify({ checks, memberOwnership: true, profile: true, favorites: true, moderation: true, privateFields: true, legacyRoute: true, csrf: true }));
    if (env.COMMUNITY_QA_KEEP === '1') { await writeFile(fixturePath, JSON.stringify(fixture, null, 2)); preserved = true; }
  } finally {
    if (!preserved) await cleanup(database.db(), fixture);
    await database.close();
  }
});

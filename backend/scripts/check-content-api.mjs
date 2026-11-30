import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';

const require = createRequire(import.meta.url);
const { MongoClient, ObjectId } = require('mongodb');
const { DeleteBucketCommand, DeleteObjectCommand, S3Client } = require('@aws-sdk/client-s3');
const { NestFactory } = require('@nestjs/core');
const { ValidationPipe } = require('@nestjs/common');
const bcrypt = require('bcryptjs');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jxZkAAAAASUVORK5CYII=', 'base64');
const tag = randomUUID().replaceAll('-', '').slice(0, 16);
const fixtureName = `atmat-content-qa-${tag}`;
const originalCwd = process.cwd();
const fetchHttp = globalThis.fetch;
const authRoute = '/settings/content-keys';
const content = '/content/v1';
let app;
let address;
let mongo;
let db;
let storage;
let sandbox;
let checks = 0;
let admin;
let otherAdmin;
let staff;
const imageKeys = [];

before(async () => {
  assert.ok(process.env.MONGO_URI && process.env.MINIO_ENDPOINT, 'Load local MongoDB and MinIO credentials.');
  const dbUrl = new URL(process.env.MONGO_URI);
  const storageUrl = new URL(process.env.MINIO_ENDPOINT);
  const local = ['localhost', '127.0.0.1'];
  assert.ok(local.includes(dbUrl.hostname) && local.includes(storageUrl.hostname), 'Use local services for this test.');
  if (dbUrl.username && !dbUrl.searchParams.has('authSource')) {
    dbUrl.searchParams.set('authSource', dbUrl.pathname.slice(1) || 'admin');
  }
  dbUrl.pathname = `/${fixtureName}`;
  Object.assign(process.env, {
    MONGO_URI: dbUrl.toString(), MINIO_BUCKET: fixtureName, MINIO_PUBLIC_URL: storageUrl.origin,
    ADMIN_FULL_NAME: 'Fixture admin', ADMIN_EMAIL: 'admin@example.invalid',
    ADMIN_PASSWORD: randomUUID(), JWT_SECRET: randomUUID(), JWT_EXPIRES_IN: '1h',
  });
  sandbox = await mkdtemp(join(tmpdir(), 'atmat-content-api-'));
  await mkdir(join(sandbox, 'backend'));
  process.chdir(join(sandbox, 'backend'));
  const { AppModule } = require('../dist/app.module');
  mongo = await new MongoClient(dbUrl.toString(), { serverSelectionTimeoutMS: 5000 }).connect();
  db = mongo.db();
  storage = new S3Client({
    endpoint: storageUrl.origin, forcePathStyle: true, region: process.env.MINIO_REGION ?? 'us-east-1',
    requestChecksumCalculation: 'WHEN_REQUIRED', responseChecksumValidation: 'WHEN_REQUIRED',
    credentials: { accessKeyId: process.env.MINIO_ACCESS_KEY, secretAccessKey: process.env.MINIO_SECRET_KEY },
  });
  app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  await app.listen(0, '127.0.0.1');
  address = `${await app.getUrl()}/api`;
  admin = await login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
  otherAdmin = await addUser('other', 'super_admin');
  staff = await addUser('staff', 'sales_manager');
});

after(async () => {
  globalThis.fetch = fetchHttp;
  try {
    await app?.close();
    if (storage) {
      for (const Key of imageKeys) await storage.send(new DeleteObjectCommand({ Bucket: fixtureName, Key }));
      await storage.send(new DeleteBucketCommand({ Bucket: fixtureName })).catch(error => {
        if (error.name !== 'NoSuchBucket') throw error;
      });
    }
  } finally {
    storage?.destroy();
    try {
      await db?.dropDatabase();
    } finally {
      await mongo?.close();
      process.chdir(originalCwd);
      if (sandbox) await rm(sandbox, { recursive: true, force: true });
    }
  }
});

async function request(path, { token, method = 'GET', body, status = 200 } = {}) {
  const multipart = body instanceof FormData;
  const response = await fetchHttp(`${address}${path}`, {
    method, signal: AbortSignal.timeout(15_000), headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body !== undefined && !multipart && { 'Content-Type': 'application/json' }),
    },
    ...(body !== undefined && { body: multipart ? body : JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => null);
  assert.equal(response.status, status, `${method} ${path} returned ${response.status}`);
  checks++;
  return { data, headers: response.headers };
}

async function login(identifier, password) {
  return (await request('/auth/login', { method: 'POST', body: { identifier, password } })).data;
}

async function addUser(name, role) {
  const password = randomUUID(), email = `${name}@example.invalid`;
  await db.collection('users').insertOne({ email, fullName: name, role, isActive: true, passwordHash: await bcrypt.hash(password, 4) });
  return login(email, password);
}

async function issue(user, scopes) {
  return request(authRoute, { token: user.accessToken, method: 'POST', status: 201, body: { name: ' Test integration ', scopes, expiresInDays: 30 } });
}

function multipart(category, type = 'image/png', bytes = png) {
  const form = new FormData();
  form.append('category', category);
  form.append('description', 'atmat-logo-fa');
  form.append('file', new Blob([bytes], { type }), 'fixture.png');
  return form;
}

test('isolates keys by owner, scope, expiry and current role and revokes immediately', async () => {
  const { data: key, headers } = await issue(admin, ['articles:read']);
  assert.equal(headers.get('cache-control'), 'no-store');
  assert.match(key.token, /^atmat_[0-9a-f]{24}_[\w-]{43}$/);
  assert.equal(key.name, 'Test integration');
  const stored = await db.collection('content_api_keys').findOne({ _id: new ObjectId(key.id) });
  assert.match(stored.secretHash, /^[0-9a-f]{64}$/);
  assert.ok(!JSON.stringify(stored).includes(key.token.split('_').slice(2).join('_')));
  const { data: keys } = await request(authRoute, { token: admin.accessToken });
  assert.deepEqual(Object.keys(keys[0]).sort(), ['createdAt', 'expiresAt', 'id', 'lastUsedAt', 'name', 'prefix', 'scopes']);
  assert.equal((await request(authRoute, { token: otherAdmin.accessToken })).data.length, 0);
  await request(authRoute, { token: key.token, status: 401 });
  await request(authRoute, { token: staff.accessToken, status: 403 });
  await request(authRoute, { token: admin.accessToken, method: 'POST', body: { name: 'bad', scopes: ['admin:all'], expiresInDays: 30 }, status: 400 });
  await request(`${authRoute}/${key.id}`, { token: otherAdmin.accessToken, method: 'DELETE', status: 404 });
  await request(`${content}/articles`, { token: key.token });
  const recent = (await request(authRoute, { token: admin.accessToken })).data.find(row => row.id === key.id);
  assert.ok(recent.lastUsedAt);
  await request(`${content}/articles`, { token: admin.accessToken, status: 401 });
  const wrongSecret = `${key.token.slice(0, -1)}${key.token.endsWith('A') ? 'B' : 'A'}`;
  await request(`${content}/articles`, { token: wrongSecret, status: 401 });
  await request(`${content}/recipes`, { token: key.token, status: 403 });
  await request(`${content}/articles`, { token: key.token, method: 'POST', body: {}, status: 403 });
  await request('/storage/images', { token: key.token, method: 'POST', body: multipart('general'), status: 403 });
  await request('/articles', { token: key.token, status: 401 });
  await request('/storage/images', { token: key.token, status: 401 });
  const otherKey = (await issue(otherAdmin, ['recipes:read'])).data;
  const otherId = new ObjectId(otherAdmin.user._id);
  await db.collection('users').updateOne({ _id: otherId }, { $set: { isActive: false } });
  await request(`${content}/recipes`, { token: otherKey.token, status: 401 });
  await db.collection('users').updateOne({ _id: otherId }, { $set: { isActive: true, role: 'driver' } });
  await request(`${content}/recipes`, { token: otherKey.token, status: 401 });
  await db.collection('users').updateOne({ _id: otherId }, { $set: { role: 'admin' } });
  await db.collection('content_api_keys').updateOne({ _id: new ObjectId(otherKey.id) }, { $set: { expiresAt: new Date(0) } });
  await request(`${content}/recipes`, { token: otherKey.token, status: 401 });
  await request(`${authRoute}/${key.id}`, { token: admin.accessToken, method: 'DELETE', status: 204 });
  await request(`${content}/articles`, { token: key.token, status: 401 });
  assert.equal(await db.collection('content_api_keys').findOne({ _id: new ObjectId(key.id) }), null);
});

test('limits requests atomically and resets the rate window', async () => {
  const { data: { token, id } } = await issue(admin, ['articles:read']);
  const keyId = new ObjectId(id);
  await db.collection('content_api_keys').updateOne({ _id: keyId }, { $set: { windowStartedAt: new Date(), requestCount: 119 } });
  const options = { headers: { Authorization: `Bearer ${token}` } };
  const responses = await Promise.all(Array.from({ length: 4 }, () => fetchHttp(`${address}${content}/articles`, options)));
  assert.deepEqual(responses.map(response => response.status).sort(), [200, 429, 429, 429]);
  await Promise.all(responses.map(response => response.text()));
  await db.collection('content_api_keys').updateOne({ _id: keyId }, { $set: { windowStartedAt: new Date(0) } });
  await request(`${content}/articles`, { token });
  assert.equal((await db.collection('content_api_keys').findOne({ _id: keyId })).requestCount, 1);
});

test('publishes article and recipe revisions through actual HTTP, MongoDB and MinIO', async t => {
  const { CONTENT_SCOPES } = require('../dist/content-keys/content-scopes');
  const token = (await issue(admin, CONTENT_SCOPES)).data.token;
  const noPublish = (await issue(admin, ['articles:edit', 'recipes:edit'])).data.token;
  const { data: schema } = await request(`${content}/openapi.json`);
  const operations = Object.values(schema.paths).flatMap(Object.values);
  assert.equal(operations.length, 12);
  assert.equal(schema.components.schemas.ChatGPTImage.properties.openaiFileIdRefs.items.type, 'string');
  assert.ok(operations.filter(operation => operation.requestBody).every(operation => operation['x-openai-isConsequential']));
  await request('/storage/images', { token, method: 'POST', body: multipart('branding'), status: 400 });
  await request('/storage/images', { token, method: 'POST', body: multipart('general', 'image/png', 'not an image'), status: 400 });
  await request('/storage/images', { token, method: 'POST', body: multipart('general', 'image/png', Buffer.alloc(5 * 1024 * 1024 + 1)), status: 413 });
  await request('/storage/images?key=general/fake.png', { token, method: 'DELETE', status: 401 });
  const canonical = (await request('/storage/images', { token, method: 'POST', body: multipart('general'), status: 201 })).data;
  imageKeys.push(canonical.key);
  const legacyUpload = (await request('/storage/images', { token: staff.accessToken, method: 'POST', body: multipart('branding'), status: 201 })).data;
  imageKeys.push(legacyUpload.key);
  assert.equal(legacyUpload.description, 'atmat-logo-fa');
  assert.equal(canonical.description, undefined);
  assert.equal(canonical.notes, 'atmat-logo-fa');
  const file = { name: 'fixture.png', id: 'file-fixture', mime_type: 'image/png', download_link: 'https://files.oaiusercontent.com/file-fixture?sig=fixture' };
  const outbound = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.origin, 'https://files.oaiusercontent.com');
    assert.equal(options.redirect, 'error');
    assert.ok(options.signal);
    return new Response(png, { headers: { 'Content-Type': 'image/png' } });
  });
  const upload = (ref, status) => request(`${content}/images`, {
    token, method: 'POST', body: { openaiFileIdRefs: [ref] }, status,
  });
  await upload({ ...file, download_link: 'https://files.oaiusercontent.com.example.invalid/file-fixture' }, 400);
  await upload({ ...file, download_link: 'https://files.oaiusercontent.com:444/file-fixture' }, 400);
  assert.equal(outbound.mock.callCount(), 0);
  const { data: imported } = await upload(file, 201);
  imageKeys.push(imported.key);
  assert.deepEqual([imported.width, imported.height, imported.mimeType], [1, 1, 'image/png']);
  assert.equal(outbound.mock.callCount(), 1);
  outbound.mock.mockImplementation(async () => new Response(Buffer.alloc(5 * 1024 * 1024 + 1)));
  await upload(file, 413);
  outbound.mock.mockImplementation(async () => { throw new Error('upstream'); });
  await upload(file, 502);
  outbound.mock.restore();
  for (const image of [canonical, imported]) {
    const res = await fetchHttp(image.url);
    assert.ok(res.ok);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), png);
  }
  const manifest = JSON.parse(await readFile(join(sandbox, 'assets/image-manifest.json'), 'utf8'));
  assert.ok(manifest.images.some(image => image.key === imported.key && image.uploadedBy === admin.user._id));
  const articleInput = {
    slug: 'content-api-article', title: 'Article draft', category: 'تغذیه', excerpt: 'Short summary.', intro: 'Introduction.',
    cover: { key: imported.key, alt: 'Test cover' },
    sections: Array.from({ length: 3 }, (_, i) => ({ id: `section-${i}`, title: `Section ${i}`, paragraphs: ['word '.repeat(250)] })),
    sources: [{ title: 'Fixture source', url: 'https://example.invalid/source' }],
  };
  const createArticle = (body, status = 201) => request(`${content}/articles`, { token, method: 'POST', body, status });
  const article = (await createArticle(articleInput)).data;
  assert.equal(article.createdBy, admin.user._id);
  await createArticle(articleInput, 409);
  await createArticle({ ...articleInput, status: 'published' }, 400);
  await request(`/public/articles/${article.slug}`, { status: 404 });
  const articlePath = `${content}/articles/${article._id}`;
  const statusArticle = (document, desired, status = 200, auth = token) => request(`${articlePath}/status`, { token: auth, method: 'PATCH', body: { status: desired, expectedUpdatedAt: document.updatedAt }, status });
  await statusArticle(article, 'published', 403, noPublish);
  const published = (await statusArticle(article, 'published')).data;
  const patch = (version, title, status) => request(articlePath, { token, method: 'PATCH', body: { expectedUpdatedAt: version, changes: { title } }, status });
  await patch(article.updatedAt, 'Stale title', 409);
  const saved = (await patch(published.updatedAt, 'Updated public article', 200)).data;
  assert.equal((await request(`/public/articles/${article.slug}`)).data.title, articleInput.title);
  assert.equal((await request(articlePath, { token })).data.title, 'Updated public article');
  const publishedAgain = (await statusArticle(saved, 'published')).data;
  assert.equal((await request(`/public/articles/${article.slug}`)).data.title, 'Updated public article');
  await statusArticle(publishedAgain, 'draft');
  await request(`/public/articles/${article.slug}`, { status: 404 });
  const recipeInput = {
    slug: 'content-api-recipe', draft: {
      title: 'Recipe draft', intro: 'Introduction', category: 'Test', flavor: 'brine', flavorLabel: 'Brine',
      servings: '2', timing: '5 minutes', duration: '5 minutes', difficulty: 'Easy', preparation: 'Prepare', tip: 'Tip',
      seoTitle: 'Recipe SEO', metaDescription: 'Recipe SEO description', ingredients: ['Tuna'],
      steps: [{ title: 'Step', text: 'Prepare the dish' }],
      nutrition: { serving: '1 serving', rows: [{ name: 'Protein', value: 'example' }] },
      faq: [{ question: 'What is this?', answer: 'A test.' }],
      photos: { 'cover-a': { key: canonical.key, alt: 'Test cover', width: 1, height: 1 } },
      pageText: { startCooking: 'Start cooking' },
    },
  };
  const createRecipe = (body, status = 201) => request(`${content}/recipes`, { token, method: 'POST', body, status });
  const recipe = (await createRecipe(recipeInput)).data;
  await createRecipe(recipeInput, 409);
  const recipePath = `${content}/recipes/${recipe.slug}`;
  const recipeStatus = (action, revision, status = 200, auth = token) => request(`${recipePath}/${action}`, { token: auth, method: 'POST', body: { expectedRevision: revision }, status });
  await request(`/public/recipes/${recipe.slug}`, { status: 404 });
  await recipeStatus('publish', recipe.revision, 403, noPublish);
  await recipeStatus('publish', null, 400);
  const recipePublished = (await recipeStatus('publish', recipe.revision)).data;
  await recipeStatus('unpublish', recipe.revision, 409);
  const recipeSaved = (await request(recipePath, { token, method: 'PUT', body: { expectedRevision: recipePublished.revision, draft: { ...recipePublished.draft, title: 'Updated public recipe' } } })).data;
  assert.equal(recipeSaved.draft.pageText.startCooking, 'Start cooking');
  assert.equal((await request(`/public/recipes/${recipe.slug}`)).data.title, recipeInput.draft.title);
  const recipeRepublished = (await recipeStatus('publish', recipeSaved.revision)).data;
  assert.equal((await request(`/public/recipes/${recipe.slug}`)).data.title, 'Updated public recipe');
  await recipeStatus('unpublish', recipeRepublished.revision);
  await request(`/public/recipes/${recipe.slug}`, { status: 404 });
  const first = (await request(`${content}/recipes?limit=1`, { token })).data;
  const second = (await request(`${content}/recipes?limit=1&offset=${first.nextOffset}`, { token })).data;
  assert.notEqual(first.items[0].slug, second.items[0].slug);
  await request(`${content}/articles?limit=51`, { token, status: 400 });
  console.log(`Content API integration: ${checks} HTTP checks with isolated MongoDB and MinIO fixtures.`);
});

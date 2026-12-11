require('reflect-metadata');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { validate } = require('class-validator');
const { plainToInstance } = require('class-transformer');
const { assistantSources, planAssistantSources, projectAssistantMessages } = require('../dist/admin-assistant/assistant.policy');
const { AssistantSendDto } = require('../dist/admin-assistant/assistant.dto');
const { CreateProductDto } = require('../dist/products/dto/create-product.dto');
const { InsightsService } = require('../dist/insights/insights.service');

test('assistant tools respect role and feature permissions', () => {
  const ids = (role, flags = {}) => assistantSources(role, flags).map(source => source.id);
  assert.deepEqual(ids('driver'), ['overview']);
  assert.ok(!ids('sales_manager').includes('members'));
  assert.ok(!ids('marketer').includes('comments'));
  assert.ok(!ids('admin', { 'erp.products': false }).includes('products'));
  assert.ok(ids('super_admin', { 'erp.products': false }).includes('products'));
  assert.ok(ids('admin').includes('campaigns'));
  assert.ok(ids('super_admin').includes('campaigns'));
  assert.ok(!ids('marketer').includes('campaigns'));
  assert.deepEqual(planAssistantSources('وضعیت کمپین‌ها', 'all'), ['campaigns']);
  assert.deepEqual(planAssistantSources('وضعیت محصولات و دیدگاه‌ها', 'all'), ['products', 'comments']);
  assert.deepEqual(planAssistantSources('وضعیت محصولات', 'members'), ['members']);
});
test('saved reports are redacted when current permissions no longer cover their sources', () => {
  const report = (id, grants) => ({ role: 'assistant', text: 'private report', result: { sources: [{ id }], accessSources: grants } });
  const userMessage = { role: 'user', text: 'my question' };
  const previous = [userMessage, report('members'), report('overview', ['overview', 'members'])];
  const safe = projectAssistantMessages(previous, ['overview']);
  assert.equal(safe[0], userMessage);
  assert.equal(safe[1].result, undefined);
  assert.equal(safe[2].result, undefined);
  assert.ok(!JSON.stringify(safe).includes('private report'));
  assert.ok(projectAssistantMessages(previous, ['overview', 'members'])[1].result);
  assert.equal(projectAssistantMessages([report('overview')], ['overview'])[0].result, undefined);
  assert.ok(previous[1].result, 'projection must not mutate stored history');
});
test('product unknown values and real zero remain distinct; booleans and image keys validate', async () => {
  const options = { whitelist: true, forbidNonWhitelisted: true };
  const valid = { name: 'محصول آزمایشی', sku: 'QA-PRODUCT', price: null, stockQuantity: 0, isActive: true };
  assert.equal((await validate(plainToInstance(CreateProductDto, valid), options)).length, 0);
  for (const extra of [{ price: -1 }, { stockQuantity: -1 }, { isActive: null }, { imageKey: '../private' }, { flavor: 'unknown' }]) assert.ok((await validate(plainToInstance(CreateProductDto, { ...valid, ...extra }), options)).length);
  const question = { requestId: '707d7b39-0e3b-48c1-8e04-96ff3cd91c73', text: 'وضعیت امروز', scope: 'overview' };
  assert.equal((await validate(plainToInstance(AssistantSendDto, question), options)).length, 0);
  for (const extra of [{ scope: 'sql' }, { text: 'x'.repeat(1801) }, { requestId: 'replay' }, { role: 'admin' }]) assert.ok((await validate(plainToInstance(AssistantSendDto, { ...question, ...extra }), options)).length);
});
test('overview never queries privileged models for driver or feature-disabled sales accounts', async () => {
  const forbidden = new Proxy({}, { get() { throw new Error('privileged data queried'); } });
  const outlets = { countDocuments: async () => 0 };
  const features = { getEnabledMap: async () => ({ 'erp.products': false, 'crm.customers': false }) };
  const service = new InsightsService(forbidden, forbidden, forbidden, forbidden, forbidden, forbidden, forbidden, outlets, forbidden, forbidden, features, forbidden);
  assert.deepEqual((await service.snapshot({ role: 'driver' })).sections, []);
  const sales = await service.snapshot({ role: 'sales_manager' });
  assert.deepEqual(sales.sections.map(section => section.key), ['sales-outlets']);
  assert.deepEqual(sales.unavailable, []);
  assert.deepEqual((await service.snapshot({ role: 'sales_manager' }, 'comments')).sections, []);
});

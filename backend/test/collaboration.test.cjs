require('reflect-metadata');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { plainToInstance } = require('class-transformer');
const { validate } = require('class-validator');
const { CreateCollaborationDto } = require('../dist/collaboration/collaboration.dto');

const base = { requestId: '707d7b39-0e3b-48c1-8e04-96ff3cd91c73', captchaToken: 'test-captcha-token-fixture', captchaAnswer: 'QA234' };
const validateForm = fields => validate(plainToInstance(CreateCollaborationDto, { ...base, ...fields }), {
  whitelist: true, forbidNonWhitelisted: true,
});

test('customer forms accept anonymous responses with the fields required for their kind', async () => {
  assert.deepEqual(await validateForm({ kind: 'satisfaction', rating: 5, productSlug: 'brine' }), []);
  assert.deepEqual(await validateForm({ kind: 'feedback', feedbackType: 'suggestion', details: 'برای خرید دوباره بسته‌های چندتایی عرضه کنید.' }), []);
  for (const [body, missingOrInvalid] of [
    [{ kind: 'satisfaction' }, 'rating'],
    [{ kind: 'satisfaction', rating: '5' }, 'rating'],
    [{ kind: 'satisfaction', rating: 6 }, 'rating'],
    [{ kind: 'satisfaction', rating: 4, productSlug: 'unknown' }, 'productSlug'],
    [{ kind: 'feedback', details: 'توضیحات پیام با طول معتبر' }, 'feedbackType'],
    [{ kind: 'feedback', feedbackType: 'complaint', details: '   ' }, 'details'],
  ]) {
    assert.ok((await validateForm(body)).some(error => error.property === missingOrInvalid));
  }
});

test('sales and employment requests still require applicant and city details', async () => {
  const applicant = { name: 'کاربر آزمایشی', phone: '۰۹۱۲۳۴۵۶۷۸۹', city: 'تهران', details: 'درخواست آزمایشی برای بررسی فرم.' };
  assert.deepEqual(await validateForm({ kind: 'sales', ...applicant }), []);
  const errors = await validateForm({ kind: 'sales', details: applicant.details });
  assert.deepEqual(errors.map(error => error.property).sort(), ['city', 'name', 'phone']);
  assert.ok((await validateForm({ kind: 'employment', ...applicant })).some(error => error.property === 'jobArea'));
});

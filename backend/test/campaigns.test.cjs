require('reflect-metadata');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { plainToInstance } = require('class-transformer');
const { validate } = require('class-validator');
const { CreateCampaignDto, UpdateCampaignDto } = require('../dist/campaigns/campaign.dto');
const { CampaignsService, campaignBrief } = require('../dist/campaigns/campaigns.service');

const draft = { title: 'معرفی محصول آب‌نمک', status: 'draft' };
const plan = {
  ...draft, status: 'planned', objective: 'آشنایی با محصول', channels: ['website'],
  startsOn: '2026-12-12', endsOn: '2026-12-18',
};
const errors = (dto, fields) => validate(plainToInstance(dto, fields), {
  whitelist: true, forbidNonWhitelisted: true,
});

test('a draft can be incomplete while campaign dates and channel values remain strict', async () => {
  assert.deepEqual(await errors(CreateCampaignDto, draft), []);
  assert.deepEqual(await errors(CreateCampaignDto, { ...draft, ...plan, budget: 0 }), []);
  for (const [extra, expected] of [
    [{ title: '   ' }, 'title'],
    [{ startsOn: '2026-02-31' }, 'startsOn'],
    [{ startsOn: '2026-12-12T00:00:00Z' }, 'startsOn'],
    [{ channels: ['website', 'website'] }, 'channels'],
    [{ channels: ['unknown'] }, 'channels'],
    [{ budget: -100 }, 'budget'],
  ]) {
    assert.ok((await errors(CreateCampaignDto, { ...draft, ...extra })).some(error => error.property === expected));
  }
  assert.ok((await errors(UpdateCampaignDto, draft)).some(error => error.property === 'revision'));
});

test('launch plans require an objective, channel and ordered dates; a zero outcome is retained', () => {
  assert.throws(() => campaignBrief({ ...draft, status: 'active' }), { status: 400 });
  assert.throws(() => campaignBrief({ ...plan, endsOn: '2026-12-11' }), { status: 400 });
  assert.throws(() => campaignBrief({ ...plan, target: 20 }), { status: 400 });
  const saved = campaignBrief({ ...plan, budget: 0, indicator: 'بازدید (نفر)', target: 20, actual: 0 });
  assert.equal(saved.budget, 0);
  assert.equal(saved.actual, 0);
});

test('campaign updates compare revision in the atomic write and stale inputs are rejected', async () => {
  const id = '661abdb6348740730b0058f6';
  const model = {
    findOneAndUpdate(filter, update) {
      assert.deepEqual(filter, { _id: id, revision: 3 });
      assert.deepEqual(update.$inc, { revision: 1 });
      assert.equal(update.$set.updatedBy, 'admin-id');
      return { select: () => ({ lean: () => ({ exec: async () => null }) }) };
    },
    exists: async () => ({ _id: id }),
  };
  await assert.rejects(() => new CampaignsService(model).update(id, { ...draft, revision: 3 }, 'admin-id'), { status: 409 });
});

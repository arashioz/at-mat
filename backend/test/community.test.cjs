require('reflect-metadata');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { validate } = require('class-validator');
const { plainToInstance } = require('class-transformer');
const { Reflector } = require('@nestjs/core');
const { RolesGuard } = require('../dist/common/guards/roles.guard');
const { SiteUsersController } = require('../dist/site-users/site-users.controller');
const { AdminCommentsController } = require('../dist/comments/comments.controller');
const { KitchenProfileDto } = require('../dist/kitchen/kitchen.dto');
const { CreateCommentDto, ModerateCommentDto } = require('../dist/comments/comments.dto');
const options = { whitelist: true, forbidNonWhitelisted: true };

test('chat histories and comment moderation stay restricted to admins', () => {
  const guard = new RolesGuard(new Reflector());
  for (const [controller, method] of [[SiteUsersController, 'conversation'], [SiteUsersController, 'update'], [AdminCommentsController, 'list'], [AdminCommentsController, 'moderate']]) {
    for (const role of ['super_admin', 'admin', 'sales_manager', 'marketer', 'driver', 'distribution_agent']) {
      const context = { getClass: () => controller, getHandler: () => controller.prototype[method], switchToHttp: () => ({ getRequest: () => ({ user: { role } }) }) };
      if (['admin', 'super_admin'].includes(role)) assert.equal(guard.canActivate(context), true);
      else assert.throws(() => guard.canActivate(context), /دسترسی/);
    }
  }
});
test('members cannot change account status, role or private admin notes through their profile', async () => {
  const profile = { name: 'نام آزمایشی', phone: '', city: '', bio: '' };
  assert.equal((await validate(plainToInstance(KitchenProfileDto, profile), options)).length, 0);
  for (const extra of [{ guest: false }, { isActive: true }, { adminNote: 'note' }, { role: 'admin' }, { email: 'other@example.invalid' }]) assert.ok((await validate(plainToInstance(KitchenProfileDto, { ...profile, ...extra }), options)).length);
});
test('a public comment cannot approve itself, set ownership or accept invalid text', async () => {
  const comment = { requestId: '707d7b39-0e3b-48c1-8e04-96ff3cd91c73', name: 'آزمایش', message: 'دیدگاه آزمایشی', captchaToken: 'x'.repeat(25), captchaAnswer: 'ABCDE' };
  assert.equal((await validate(plainToInstance(CreateCommentDto, comment), options)).length, 0);
  for (const extra of [{ status: 'approved' }, { memberId: '000000000000000000000000' }, { moderationNote: 'note' }, { message: '<' }, { message: 'x'.repeat(801) }, { email: null }]) assert.ok((await validate(plainToInstance(CreateCommentDto, { ...comment, ...extra }), options)).length);
});
test('moderation requires a supported state and an explicit nonnegative revision', async () => {
  assert.equal((await validate(plainToInstance(ModerateCommentDto, { status: 'approved', note: '', revision: 0 }), options)).length, 0);
  for (const value of [{ status: 'deleted', note: '', revision: 0 }, { status: 'approved', note: '' }, { status: 'pending', note: '', revision: -1 }]) assert.ok((await validate(plainToInstance(ModerateCommentDto, value), options)).length);
});

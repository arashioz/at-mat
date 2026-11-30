require('reflect-metadata');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { plainToInstance } = require('class-transformer');
const { validate } = require('class-validator');
const { Reflector } = require('@nestjs/core');
const { SalesOutletDto } = require('../dist/sales-outlets/dto/sales-outlet.dto');
const { SalesOutletsController } = require('../dist/sales-outlets/sales-outlets.controller');
const { RolesGuard } = require('../dist/common/guards/roles.guard');
const valid = { name: 'مرکز نمونه', kind: 'store', city: 'تهران', address: 'موقعیت آزمایشی', latitude: 35.75, longitude: 51.4, productSlugs: ['brine'] };
const errors = value => validate(plainToInstance(SalesOutletDto, value), { whitelist: true, forbidNonWhitelisted: true });

test('normalizes Persian phone digits and surrounding whitespace before saving', async () => {
  const dto = plainToInstance(SalesOutletDto, { ...valid, name: ' مرکز نمونه ', phone: '۰۲۱ (۰۰۰۰) ۰۰۰۰' });
  assert.equal((await validate(dto)).length, 0);
  assert.equal(dto.name, 'مرکز نمونه');
  assert.equal(dto.phone, '02100000000');
  assert.equal((await errors(valid)).length, 0);
});

test('rejects invalid GPS positions, unknown products, nulls and privileged extra fields', async () => {
  for (const change of [
    { latitude: 91 }, { longitude: -181 }, { latitude: '35.75' }, { latitude: null },
    { name: '   ' }, { kind: 'unknown' }, { productSlugs: ['missing'] }, { productSlugs: ['brine', 'brine'] },
    { isActive: null }, { phone: null }, { phone: 'not a phone' }, { createdBy: 'other-user' },
  ]) assert.ok((await errors({ ...valid, ...change })).length > 0, JSON.stringify(change));
});

test('sales staff can read locations while only admins and sales managers can change them', () => {
  const guard = new RolesGuard(new Reflector());
  const context = (method, role) => ({
    getClass: () => SalesOutletsController,
    getHandler: () => SalesOutletsController.prototype[method],
    switchToHttp: () => ({ getRequest: () => ({ user: { role } }) }),
  });
  for (const role of ['admin', 'super_admin', 'sales_manager', 'marketer', 'distribution_agent']) {
    assert.equal(guard.canActivate(context('findAll', role)), true);
    assert.equal(guard.canActivate(context('catalog', role)), true);
    for (const method of ['create', 'update']) {
      if (['admin', 'super_admin', 'sales_manager'].includes(role)) assert.equal(guard.canActivate(context(method, role)), true);
      else assert.throws(() => guard.canActivate(context(method, role)), /دسترسی/);
    }
  }
  assert.throws(() => guard.canActivate(context('findAll', 'driver')), /دسترسی/);
});

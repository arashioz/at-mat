import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NAV_ITEMS, activeNavigationItem, canOpen, isActivePath, quickNavigation } from './navigation.ts';

test('admin quick navigation has four destinations plus the all-sections trigger', () => {
  for (const role of ['admin', 'super_admin']) {
    assert.deepEqual(quickNavigation(role, {}).map(item => item.href), ['/dashboard', '/products', '/articles', '/recipes']);
  }
});

test('content studio and editorial shortcuts remain restricted to content admins', () => {
  const studio = NAV_ITEMS.find(item => item.href === '/studio');
  for (const role of ['marketer', 'driver', 'sales_manager', 'distribution_agent']) {
    assert.equal(canOpen(studio, role, {}), false);
    const shortcuts = quickNavigation(role, {});
    assert.equal(shortcuts[0].href, '/dashboard');
    assert.ok(shortcuts.every(item => item.group !== 'content' && canOpen(item, role, {})));
  }
  assert.deepEqual(quickNavigation('sales_manager', {}).map(item => item.href), ['/dashboard', '/products', '/sales-outlets', '/customers']);
  assert.deepEqual(quickNavigation('driver', {}).map(item => item.href), ['/dashboard']);
});

test('disabled operational features stay out of the section drawer', () => {
  const products = NAV_ITEMS.find(item => item.href === '/products');
  assert.equal(canOpen(products, 'admin', { 'erp.products': false }), false);
  assert.equal(canOpen(products, 'admin', { 'erp.products': true }), true);
  assert.ok(!quickNavigation('admin', { 'erp.products': false }).includes(products));
});

test('navigation matches nested editor paths without matching similar names', () => {
  assert.equal(isActivePath('/articles/example', '/articles'), true);
  assert.equal(isActivePath('/studio', '/studio'), true);
  assert.equal(isActivePath('/studio-other', '/studio'), false);
});

test('campaign pages keep the marketing section active with administrator access only', () => {
  const campaign = activeNavigationItem('/campaigns/new');
  assert.equal(campaign.href, '/campaigns');
  assert.equal(campaign.group, 'marketing');
  assert.equal(activeNavigationItem('/campaigns-old'), undefined);
  for (const role of ['admin', 'super_admin']) assert.equal(canOpen(campaign, role, {}), true);
  for (const role of ['marketer', 'sales_manager', 'driver', 'distribution_agent']) assert.equal(canOpen(campaign, role, {}), false);
});

test('sales locations are available to sales staff and stay hidden from drivers', () => {
  const outlets = NAV_ITEMS.find(item => item.href === '/sales-outlets');
  for (const role of ['admin', 'super_admin', 'sales_manager', 'marketer', 'distribution_agent']) assert.equal(canOpen(outlets, role, {}), true);
  assert.equal(canOpen(outlets, 'driver', {}), false);
});

test('only content admins can open user histories and moderation tools', () => {
  for (const href of ['/site-users', '/comments']) {
    const item = NAV_ITEMS.find(entry => entry.href === href);
    for (const role of ['admin', 'super_admin']) assert.equal(canOpen(item, role, {}), true);
    for (const role of ['sales_manager', 'driver', 'marketer', 'distribution_agent']) assert.equal(canOpen(item, role, {}), false);
  }
});

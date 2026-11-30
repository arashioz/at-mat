import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildJourney } from './can-choreography.ts';

const layouts = [
  { hero: { x: 195, y: 360, d: 275 }, stage: { x: 195, y: 260, d: 310 }, detailTop: 844 },
  { hero: { x: 720, y: 440, d: 480 }, stage: { x: 920, y: 390, d: 520 }, detailTop: 1080 },
];

test('fast swipes keep the landed can attached to its section in both directions', () => {
  for (const layout of layouts) {
    const journey = buildJourney(layout);
    for (const scroll of [layout.detailTop + 360, layout.detailTop, layout.detailTop + 80, layout.detailTop + 12]) {
      const { pose } = journey.sample(scroll);
      assert.equal(pose.y + scroll, layout.detailTop + layout.stage.y);
      assert.equal(pose.x, layout.stage.x);
      assert.equal(pose.d, layout.stage.d);
    }
  }
});

test('the approach lands continuously without a position or size jump', () => {
  for (const layout of layouts) {
    const journey = buildJourney(layout);
    const before = journey.sample(layout.detailTop - .001).pose;
    const landed = journey.sample(layout.detailTop).pose;
    for (const key of ['x', 'y', 'd', 'yaw', 'pitch', 'roll']) assert.ok(Math.abs(before[key] - landed[key]) < .001, key);
  }
});

test('the can is culled only after its rim and shadow clear the viewport', () => {
  for (const layout of layouts) {
    const journey = buildJourney(layout);
    assert.equal(journey.sample(journey.end - 1).pose.alpha, 1);
    assert.equal(journey.sample(journey.end).pose.alpha, 0);
    assert.equal(journey.sample(1e9).pose.alpha, 0);
  }
});

test('invalid and overscroll values preserve a finite hero pose', () => {
  const journey = buildJourney(layouts[0]);
  for (const scroll of [-100, NaN, Infinity]) assert.deepEqual(journey.sample(scroll).pose, journey.hero);
});

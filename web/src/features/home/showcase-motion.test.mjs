import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coastPose, followScroll, reelPoses } from './showcase-motion.ts';

test('the can starts rolling immediately and stops upright as the introduction becomes fully visible', () => {
  const start = coastPose(0);
  assert.equal(start.arrival, 0);
  assert.equal(start.turn, 0);
  assert.equal(start.title, 1);
  assert.ok(coastPose(.002).arrival > 0);
  assert.ok(coastPose(.002).turn > 0);
  assert.equal(coastPose(.41).turn, 180);
  const settled = coastPose(.82);
  assert.equal(settled.arrival, 1);
  assert.equal(settled.stage, 1);
  assert.equal(settled.title, 0);
  assert.equal(coastPose(1).arrival, settled.arrival);
  assert.equal(settled.turn, 360);
  assert.equal(coastPose(1).turn, settled.turn);
});

test('the coast and the can travel in one direction throughout the opening', () => {
  let previous = coastPose(0);
  for (let index = 0; index <= 100; index++) {
    const pose = coastPose(index / 100);
    assert.ok(pose.lift >= previous.lift && pose.lift <= 1);
    assert.ok(pose.arrival >= previous.arrival && pose.arrival <= 1);
    assert.ok(pose.turn >= previous.turn && pose.turn <= 360);
    assert.ok(pose.stage >= previous.stage && pose.stage <= 1);
    assert.ok(pose.title <= previous.title && pose.title >= 0);
    previous = pose;
  }
  assert.equal(previous.lift, 1);
});

test('the opening is reversible at identical scroll positions', () => {
  for (const progress of [0, .1, .3, .75, 1, .75, .3, .1, 0]) {
    const a = coastPose(progress);
    coastPose(1 - progress);
    assert.deepEqual(coastPose(progress), a);
  }
});

test('scroll follows the same curve at different refresh rates and settles on the target', () => {
  const target = 140;
  const oneFrame = followScroll(0, target, 16);
  const twoFrames = followScroll(followScroll(0, target, 8), target, 8);
  assert.ok(oneFrame > 0 && oneFrame < target);
  assert.ok(Math.abs(oneFrame - twoFrames) < 1e-9);
  const reversed = followScroll(oneFrame, 0, 16);
  assert.ok(reversed > 0 && reversed < oneFrame);
  assert.equal(followScroll(139, target, 32), target);
});

test('each incoming can matches the next chapter without a size or rotation jump', () => {
  for (const width of [320, 486, 1440]) {
    for (let chapter = 0; chapter < 5; chapter++) {
      const layout = { count: 6, width, diameter: width < 760 ? 260 : 432, leaving: 0, entry: 1 };
      const end = reelPoses({ ...layout, chapter, exchange: 1 }).get(chapter + 1);
      const start = reelPoses({ ...layout, chapter: chapter + 1, exchange: 0 }).get(chapter + 1);
      for (const key of ['x', 'turn', 'size', 'opacity']) assert.ok(Math.abs(end[key] - start[key]) < 1e-9, key);
    }
  }
});

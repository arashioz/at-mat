import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coordinate, fitPoints, project, screenPosition, unproject, validPoint } from './map-geometry.ts';

test('map clicks and persisted GPS coordinates agree at street and city zooms', () => {
  for (const point of [{ latitude: 35.7577, longitude: 51.4099 }, { latitude: -33.86, longitude: 151.2 }, { latitude: 0, longitude: 0 }]) {
    for (const zoom of [2, 11, 18]) {
      const pixel = project(point, zoom), restored = unproject(pixel.x, pixel.y, zoom);
      assert.ok(Math.abs(restored.latitude - point.latitude) < 1e-8);
      assert.ok(Math.abs(restored.longitude - point.longitude) < 1e-8);
    }
  }
});

test('all Tehran samples fit on narrow and wide viewports with room for their pins', () => {
  const points = [{ latitude: 35.7577, longitude: 51.4099 }, { latitude: 35.8045, longitude: 51.4303 }, { latitude: 35.7012, longitude: 51.3912 }];
  for (const [width, height] of [[300, 300], [486, 380], [900, 450]]) {
    const view = fitPoints(points, width, height);
    for (const point of points) {
      const pixel = screenPosition(point, view, view.zoom, width, height);
      assert.ok(pixel.x > 25 && pixel.x < width - 25);
      assert.ok(pixel.y > 40 && pixel.y < height - 25);
    }
  }
});

test('empty, Persian, invalid, polar and world-boundary coordinates are handled', () => {
  assert.equal(coordinate('۳۵٫۷۵۷۷'), 35.7577);
  assert.equal(coordinate('٥١.٤٠٩٩'), 51.4099);
  assert.equal(validPoint(coordinate(''), 51), false);
  assert.equal(validPoint(91, 51), false);
  assert.equal(validPoint(35, 181), false);
  assert.equal(validPoint(NaN, 51), false);
  const pole = project({ latitude: 90, longitude: 180 }, 18);
  assert.ok(Number.isFinite(pole.x) && Number.isFinite(pole.y));
  const wrapped = unproject(-1, 100, 2);
  assert.ok(wrapped.longitude > 179 && wrapped.longitude < 180);
  assert.ok(Number.isFinite(fitPoints([], 300, 300).zoom));
});

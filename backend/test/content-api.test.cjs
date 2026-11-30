const assert = require('node:assert/strict');
const test = require('node:test');
const { contentImage } = require('../dist/storage/content-image');

const fixtures = [
  {
    name: 'JPEG', mime: 'image/jpeg', ext: '.jpg',
    bytes: '/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAADAAQDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AIwAD//Z',
  },
  {
    name: 'lossy WebP', mime: 'image/webp', ext: '.webp',
    bytes: 'UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoEAAMAAUAmJaQAA3AA/vjnIAA=',
  },
  {
    name: 'lossless WebP', mime: 'image/webp', ext: '.webp',
    bytes: 'UklGRh4AAABXRUJQVlA4TBEAAAAvA4AAAAfQmc50pv+BiOh/AAA=',
  },
];

for (const fixture of fixtures) {
  test(`reads ${fixture.name} dimensions and canonicalizes the extension`, () => {
    const bytes = Buffer.from(fixture.bytes, 'base64');
    const result = contentImage(bytes, '../../cover.untrusted', fixture.mime);
    assert.deepEqual([result.width, result.height], [4, 3]);
    assert.equal(result.file.originalname, `cover${fixture.ext}`);
    assert.equal(result.file.mimetype, fixture.mime);
    assert.equal(result.file.size, bytes.length);
    assert.throws(() => contentImage(bytes, 'cover.png', 'image/png'), { status: 400 });
    assert.throws(() => contentImage(bytes.subarray(0, 24), 'cover', fixture.mime), { status: 400 });
  });
}

test('rejects invalid and out-of-range PNG dimensions', () => {
  const bytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jxZkAAAAASUVORK5CYII=', 'base64');
  assert.equal(contentImage(bytes, 'cover.png', 'image/png').width, 1);
  for (const width of [0, 20_001]) {
    bytes.writeUInt32BE(width, 16);
    assert.throws(() => contentImage(bytes, 'cover.png', 'image/png'), { status: 400 });
  }
});

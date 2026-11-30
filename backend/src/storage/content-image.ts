import { BadRequestException } from '@nestjs/common';

export const MAX_CONTENT_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_DIMENSION = 20_000;

function jpegSize(buffer: Buffer) {
  let offset = 2;
  while (offset + 4 <= buffer.length && buffer[offset] === 0xff) {
    while (buffer[offset] === 0xff) offset++;
    const marker = buffer[offset++];
    if (marker === 0xda || marker === 0xd9 || offset + 2 > buffer.length) return;
    const length = buffer.readUInt16BE(offset);
    if (length < 2 || offset + length > buffer.length) return;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker) && length >= 8) {
      return { height: buffer.readUInt16BE(offset + 3), width: buffer.readUInt16BE(offset + 5) };
    }
    offset += length;
  }
}

function webpSize(buffer: Buffer) {
  const chunk = buffer.toString('ascii', 12, 16);
  const chunkSize = buffer.readUInt32LE(16);
  if (chunkSize + 20 > buffer.length || buffer.readUInt32LE(4) + 8 !== buffer.length) return;
  if (chunk === 'VP8X' && chunkSize === 10) {
    return { width: buffer.readUIntLE(24, 3) + 1, height: buffer.readUIntLE(27, 3) + 1 };
  }
  if (chunk === 'VP8L' && chunkSize >= 5 && buffer[20] === 0x2f) {
    const dimensions = buffer.readUInt32LE(21);
    return { width: (dimensions & 0x3fff) + 1, height: ((dimensions >>> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8 ' && chunkSize >= 10 && buffer.subarray(23, 26).equals(Buffer.from([0x9d, 1, 0x2a]))) {
    return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
  }
}

export function contentImage(buffer: Buffer, name: string, declaredType: string) {
  let mimeType: string | undefined;
  let extension: string | undefined;
  let dimensions: { width: number; height: number } | undefined;
  if (buffer.length >= 33 && buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
    && buffer.readUInt32BE(8) === 13 && buffer.toString('ascii', 12, 16) === 'IHDR') {
    mimeType = 'image/png';
    extension = '.png';
    dimensions = { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  } else if (buffer.length >= 4 && buffer.readUInt16BE(0) === 0xffd8 && buffer.readUInt16BE(buffer.length - 2) === 0xffd9) {
    mimeType = 'image/jpeg';
    extension = '.jpg';
    dimensions = jpegSize(buffer);
  } else if (buffer.length >= 25 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    mimeType = 'image/webp';
    extension = '.webp';
    dimensions = webpSize(buffer);
  }
  if (!mimeType || mimeType !== declaredType || !extension || !dimensions
    || [dimensions.width, dimensions.height].some(value => value < 1 || value > MAX_DIMENSION)) {
    throw new BadRequestException('Upload a JPEG, PNG or WebP image with a matching MIME type and valid dimensions.');
  }
  const basename = name.split(/[\\/]/).pop()?.replace(/\.[^.]*$/, '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 160);
  return {
    file: { buffer, originalname: `${basename || 'image'}${extension}`, mimetype: mimeType, size: buffer.length },
    ...dimensions,
  };
}

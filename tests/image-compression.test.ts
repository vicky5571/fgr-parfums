import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_RAW_IMAGE_BYTES,
  MAX_UPLOAD_IMAGE_BYTES,
  MAX_IMAGE_EDGE_PX,
  DEFAULT_WEBP_QUALITY,
  ImageCompressionError,
  classifyAcceptedImageFile,
  computeTargetDimensions,
  buildCompressedUploadMeta,
  compressImageForUpload,
} from '../src/lib/image-compression.ts';
import { resolveImageUploadError } from '../src/lib/admin-image-upload.ts';

test('image-compression constants: enforce 15MB raw cap, 5MB upload cap, 1600px edge, and 0.82 WebP quality', () => {
  assert.equal(MAX_RAW_IMAGE_BYTES, 15 * 1024 * 1024);
  assert.equal(MAX_UPLOAD_IMAGE_BYTES, 5 * 1024 * 1024);
  assert.equal(MAX_IMAGE_EDGE_PX, 1600);
  assert.equal(DEFAULT_WEBP_QUALITY, 0.82);
});

test('classifyAcceptedImageFile: accepts jpg, jpeg, png, webp, svg and rejects unsupported formats', () => {
  assert.equal(classifyAcceptedImageFile({ name: 'bottle.jpg', type: 'image/jpeg' }), 'jpeg');
  assert.equal(classifyAcceptedImageFile({ name: 'bottle.jpeg', type: 'image/jpg' }), 'jpeg');
  assert.equal(classifyAcceptedImageFile({ name: 'PHOTO.JPG', type: '' }), 'jpeg');
  assert.equal(classifyAcceptedImageFile({ name: 'photo.JPEG', type: '' }), 'jpeg');
  assert.equal(classifyAcceptedImageFile({ name: 'seal.png', type: 'image/png' }), 'png');
  assert.equal(classifyAcceptedImageFile({ name: 'seal.PNG', type: '' }), 'png');
  assert.equal(classifyAcceptedImageFile({ name: 'asset.webp', type: 'image/webp' }), 'webp');
  assert.equal(classifyAcceptedImageFile({ name: 'asset.WEBP', type: '' }), 'webp');
  assert.equal(classifyAcceptedImageFile({ name: 'icon.svg', type: 'image/svg+xml' }), 'svg');
  assert.equal(classifyAcceptedImageFile({ name: 'icon.SVG', type: '' }), 'svg');

  assert.equal(classifyAcceptedImageFile({ name: 'photo.heic', type: 'image/heic' }), null);
  assert.equal(classifyAcceptedImageFile({ name: 'spoof.jpg', type: 'image/heic' }), null);
  assert.equal(classifyAcceptedImageFile({ name: 'hero.mp4', type: 'video/mp4' }), null);
  assert.equal(classifyAcceptedImageFile({ name: 'doc.pdf', type: 'application/pdf' }), null);
  assert.equal(classifyAcceptedImageFile({ name: 'noext', type: '' }), null);
});

test('computeTargetDimensions: scales longest edge to 1600px proportionally without upscaling', () => {
  assert.deepEqual(computeTargetDimensions(2268, 4032), { width: 900, height: 1600 });
  assert.deepEqual(computeTargetDimensions(4032, 2268), { width: 1600, height: 900 });
  assert.deepEqual(computeTargetDimensions(800, 1200), { width: 800, height: 1200 });
  assert.deepEqual(computeTargetDimensions(1600, 1600), { width: 1600, height: 1600 });
  assert.deepEqual(computeTargetDimensions(4000, 1), { width: 1600, height: 1 });
});

test('buildCompressedUploadMeta: produces clean WebP, SVG, and sanitized fallback upload metadata', () => {
  assert.deepEqual(buildCompressedUploadMeta('bottle.JPG', 'image/webp', 'jpg'), {
    extension: 'webp',
    contentType: 'image/webp',
  });
  assert.deepEqual(buildCompressedUploadMeta('seal.svg', 'image/svg+xml', 'svg'), {
    extension: 'svg',
    contentType: 'image/svg+xml',
  });
  assert.deepEqual(buildCompressedUploadMeta('camera.JPEG', 'image/jpeg', 'jpg'), {
    extension: 'jpeg',
    contentType: 'image/jpeg',
  });
  assert.deepEqual(buildCompressedUploadMeta('file.weird.exe', '', 'png'), {
    extension: 'png',
    contentType: 'image/png',
  });
});

test('compressImageForUpload: rejects invalid format, >15MB raw files, and >5MB SVGs; passes valid SVG through', async () => {
  const invalidFile = new File(['abc'], 'clip.mp4', { type: 'video/mp4' });
  await assert.rejects(
    () => compressImageForUpload(invalidFile),
    (err: unknown) => err instanceof ImageCompressionError && err.code === 'INVALID_FORMAT'
  );

  const oversizedRaw = new File([new Uint8Array(MAX_RAW_IMAGE_BYTES + 1)], 'huge.jpg', {
    type: 'image/jpeg',
  });
  await assert.rejects(
    () => compressImageForUpload(oversizedRaw),
    (err: unknown) => err instanceof ImageCompressionError && err.code === 'RAW_TOO_LARGE'
  );

  const oversizedSvg = new File([new Uint8Array(MAX_UPLOAD_IMAGE_BYTES + 1)], 'large.svg', {
    type: 'image/svg+xml',
  });
  await assert.rejects(
    () => compressImageForUpload(oversizedSvg),
    (err: unknown) => err instanceof ImageCompressionError && err.code === 'UPLOAD_TOO_LARGE'
  );

  const validSvg = new File(['<svg></svg>'], 'logo.svg', { type: 'image/svg+xml' });
  const result = await compressImageForUpload(validSvg);
  assert.equal(result.file, validSvg);
  assert.equal(result.contentType, 'image/svg+xml');
  assert.equal(result.extension, 'svg');
  assert.equal(result.wasCompressed, false);

  const nonBrowserJpg = new File([new Uint8Array([0xff, 0xd8, 0xff])], 'photo.jpg', {
    type: 'image/jpeg',
  });
  await assert.rejects(
    () => compressImageForUpload(nonBrowserJpg),
    (err: unknown) => err instanceof ImageCompressionError && err.code === 'DECODE_FAILED'
  );
});

test('resolveImageUploadError: maps compression errors and generic fallbacks cleanly', () => {
  const msgs = {
    tooLarge: 'Too large',
    invalidFormat: 'Invalid format',
    formatFallback: (m: string) => (m ? `Failed: ${m}` : 'Fallback'),
  };

  assert.equal(resolveImageUploadError(new ImageCompressionError('RAW_TOO_LARGE'), msgs), 'Too large');
  assert.equal(resolveImageUploadError(new ImageCompressionError('UPLOAD_TOO_LARGE'), msgs), 'Too large');
  assert.equal(resolveImageUploadError(new ImageCompressionError('INVALID_FORMAT'), msgs), 'Invalid format');
  assert.equal(resolveImageUploadError(new ImageCompressionError('DECODE_FAILED'), msgs), 'Invalid format');
  assert.equal(resolveImageUploadError(new Error('Bucket offline'), msgs), 'Failed: Bucket offline');
  assert.equal(resolveImageUploadError('unknown', msgs), 'Fallback');
});

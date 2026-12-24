import { test } from "node:test";
import assert from "node:assert/strict";
import { boundedImageSize, isStaticPng, optimizeChannelUpload } from "./optimize-channel-upload";

const large = (type: string, name = "image.jpg") => new File([new Uint8Array(200 * 1024)], name, {type, lastModified: 123});
const smallerWebp = new Blob([new Uint8Array(30 * 1024)], {type: "image/webp"});
const png = (animated: boolean) => {
  // Synthetic chunk headers only: tests parsing, not PNG decoding.
  const bytes = new Uint8Array(200 * 1024);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, 0x89504e47);
  view.setUint32(4, 0x0d0a1a0a);
  view.setUint32(12, animated ? 0x6163544c : 0x49444154);
  return bytes.buffer;
};

test("image bounds preserve aspect ratio, do not upscale, and reject excessive dimensions", () => {
  assert.deepEqual(boundedImageSize(1254, 783), {width: 960, height: 599});
  assert.deepEqual(boundedImageSize(400, 300), {width: 400, height: 300});
  assert.deepEqual(boundedImageSize(500, 1000), {width: 480, height: 960});
  assert.equal(boundedImageSize(8000, 8000), null);
  assert.equal(boundedImageSize(0, 100), null);
});

test("large JPEG adopts smaller WebP with matching filename and MIME type", async () => {
  const original = large("image/jpeg");
  const result = await optimizeChannelUpload(original, async () => smallerWebp);
  assert.equal(result.name, "image.webp");
  assert.equal(result.type, "image/webp");
  assert.equal(result.size, smallerWebp.size);
  assert.equal(result.lastModified, original.lastModified);
});

test("static PNG can be optimized but animated PNG, GIF and WebP are preserved", async () => {
  assert.equal(isStaticPng(png(false)), true);
  assert.equal(isStaticPng(png(true)), false);
  const staticPng = new File([png(false)], "still.png", {type: "image/png"});
  assert.equal((await optimizeChannelUpload(staticPng, async () => smallerWebp)).type, "image/webp");
  for (const file of [
    new File([png(true)], "animated.png", {type: "image/png"}),
    large("image/gif", "moving.gif"),
    large("image/webp", "moving.webp"),
    large("image/png", "malformed.png"),
    new File([new Uint8Array(100)], "small.jpg", {type: "image/jpeg"}),
  ]) {
    let called = false;
    const result = await optimizeChannelUpload(file, async () => {called = true; return smallerWebp;});
    assert.equal(result, file);
    assert.equal(called, false);
  }
});

test("encoding failure, unsupported WebP, empty or larger result keeps the original", async () => {
  const file = large("image/jpeg");
  for (const encode of [
    async () => {throw new Error("decode failed");},
    async () => null,
    async () => new Blob([new Uint8Array(5)], {type: "image/png"}),
    async () => new Blob([], {type: "image/webp"}),
    async () => new Blob([new Uint8Array(300 * 1024)], {type: "image/webp"}),
  ]) assert.equal(await optimizeChannelUpload(file, encode), file);
});

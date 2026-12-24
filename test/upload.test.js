const test = require("node:test");
const assert = require("node:assert");
const { detectImageType } = require("../src/middleware/upload");

test("detects real image signatures", () => {
  assert.equal(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(detectImageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png");
  assert.equal(detectImageType(Buffer.from("RIFF\0\0\0\0WEBP")), "image/webp");
  assert.equal(detectImageType(Buffer.from("<script>alert(1)")), null);
});

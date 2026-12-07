import { ensure } from "./errors.js";

export function parseAccountPhoto(value) {
  if (value == null) return value;
  const photo = Buffer.from(value, "base64");
  ensure(photo.length <= 2 * 1024 * 1024, 400, "La foto no puede superar 2 MB.");
  ensure(photo[0] === 0xff && photo[1] === 0xd8 && photo.readUInt16BE(photo.length - 2) === 0xffd9,
    400, "La foto debe ser una imagen válida.");
  for (let offset = 2; offset + 8 < photo.length && photo[offset] === 0xff;) {
    const marker = photo[offset + 1];
    if (marker === 0xda || marker === 0xd9) break;
    const length = photo.readUInt16BE(offset + 2);
    if (length < 2 || offset + 2 + length > photo.length) break;
    if (marker === 0xc0 || marker === 0xc2) {
      if (length < 8) break;
      const height = photo.readUInt16BE(offset + 5);
      const width = photo.readUInt16BE(offset + 7);
      ensure(Math.min(width, height) >= 128 && Math.max(width, height) <= 512,
        400, "La foto debe medir entre 128 y 512 px por lado después de procesarla.");
      return photo;
    }
    offset += length + 2;
  }
  ensure(false, 400, "La foto debe ser una imagen válida.");
}

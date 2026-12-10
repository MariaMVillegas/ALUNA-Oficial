import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { ensure } from "../domain/errors.js";

export const storyAudioDirectory =
  process.env.STORY_AUDIO_DIRECTORY ||
  fileURLToPath(new URL("../../uploads/story-audio/", import.meta.url));

export async function saveStoryAudio(data) {
  ensure(Buffer.isBuffer(data) && data.length >= 4, 400, "Selecciona un archivo MP3 válido.");
  ensure(data.length <= 30 * 1024 * 1024, 413, "El audio supera los 30 MB.");

  const hasId3Header = data.subarray(0, 3).toString("ascii") === "ID3";
  const hasMpegFrame =
    data[0] === 0xff && (data[1] & 0xe0) === 0xe0 && (data[1] & 0x06) !== 0;
  ensure(
    hasId3Header || hasMpegFrame,
    400,
    "El archivo no parece ser un audio MP3 válido.",
  );

  await mkdir(storyAudioDirectory, { recursive: true });
  const filename = `${randomUUID()}.mp3`;
  await writeFile(join(storyAudioDirectory, filename), data, { flag: "wx" });
  return filename;
}

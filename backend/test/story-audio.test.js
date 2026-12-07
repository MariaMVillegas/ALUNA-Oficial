import test from "node:test";
import assert from "node:assert/strict";
import { readFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import {
  saveStoryAudio,
  storyAudioDirectory,
} from "../src/infrastructure/story-audio.js";

test("guarda MP3 con un nombre aleatorio y conserva sus bytes", async () => {
  const audio = Buffer.from([0x49, 0x44, 0x33, 0x04]);
  const filename = await saveStoryAudio(audio);

  try {
    assert.match(filename, /^[0-9a-f-]+\.mp3$/i);
    assert.deepEqual(
      await readFile(join(storyAudioDirectory, filename)),
      audio,
    );
  } finally {
    await unlink(join(storyAudioDirectory, filename));
  }
});

test("rechaza datos que no parecen MP3", async () => {
  await assert.rejects(
    saveStoryAudio(Buffer.from("not an mp3")),
    /El archivo no parece ser un audio MP3 válido/,
  );
});

test("rechaza audios mayores de 30 MB", async () => {
  const audio = Buffer.alloc(30 * 1024 * 1024 + 1);
  audio.write("ID3");

  await assert.rejects(saveStoryAudio(audio), /El audio supera los 30 MB/);
});

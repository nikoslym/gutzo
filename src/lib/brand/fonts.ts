import { readFile } from "node:fs/promises";
import { join } from "node:path";

export async function loadFraunces(): Promise<Buffer> {
  return readFile(join(process.cwd(), "assets/fonts/Fraunces-SemiBold.ttf"));
}

export async function loadGeist(): Promise<Buffer> {
  return readFile(join(process.cwd(), "assets/fonts/Geist-Medium.ttf"));
}

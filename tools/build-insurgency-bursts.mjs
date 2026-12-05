import {spawnSync} from "node:child_process";
import {mkdir} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {insurgencyBursts} from "../scripts/insurgency-sounds.mjs";

const root = new URL("../assets/sfx/insurgency/", import.meta.url);
for (const [family, source, interval] of insurgencyBursts) {
  const input = fileURLToPath(new URL(`${family}/${source}.ogg`, root));
  const folder = new URL(`${family}/better-combat/`, root);
  await mkdir(folder, {recursive: true});
  for (const [event, count] of [["rof-2", 2], ["rof-3", 3], ["rof-4", 4], ["suppressive-fire", 8]]) {
    const copies = Array.from({length: count}, (_, index) => `[s${index}]`);
    const delayed = copies.map((_, index) => `[d${index}]`);
    const graph = [
      `[0:a]asplit=${count}${copies.join("")}`,
      ...copies.map((label, index) => `${label}adelay=${index * interval}:all=1${delayed[index]}`),
      `${delayed.join("")}amix=inputs=${count}:normalize=0[out]`
    ].join(";");
    const output = fileURLToPath(new URL(`${source}-${event}.ogg`, folder));
    const result = spawnSync("ffmpeg", ["-nostdin", "-hide_banner", "-loglevel", "error", "-y", "-i", input,
      "-filter_complex", graph, "-map", "[out]", "-c:a", "libvorbis", "-q:a", "5", output], {stdio: "inherit"});
    if (result.error || result.status !== 0) throw result.error ?? new Error(`FFmpeg could not create ${output}.`);
  }
}

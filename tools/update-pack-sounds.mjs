
import {applyBookSounds, pistolSuppressorDescription, pistolSuppressorName, soundUpdates} from "../scripts/book-sounds.mjs";
import {insurgencySoundUpdates} from "../scripts/insurgency-sounds.mjs";
import {access, glob, readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {fileURLToPath, pathToFileURL} from "node:url";
import {applyPackArtwork} from "./gear/artwork.mjs";

const [dependency = "classic-level", packRoot, write, scope] = process.argv.slice(2);
const insurgencyOnly = scope === "--insurgency-only";
const {ClassicLevel} = createRequire(import.meta.url)(dependency);
const manifest = JSON.parse(await readFile(new URL("../module.json", import.meta.url), "utf8"));
const root = packRoot ? pathToFileURL(packRoot + "/") : new URL("../packs/", import.meta.url);
const changes = [];
const referenced = new Set();
const combat = "swade-better-combat";

function pistolSuppressor(pack, source) {
  if (!source) throw new Error("The Modern Ops suppressor is missing.");
  const _id = createHash("sha256").update(pack + ":attachment:" + pistolSuppressorName).digest("hex").slice(0, 16);
  const item = structuredClone(source);
  Object.assign(item, {_id, name: pistolSuppressorName, effects: []});
  Object.assign(item.system, {description: pistolSuppressorDescription, weight: 0.5});
  delete item._stats;
  delete item.flags[combat].bookGear.page;
  delete item.flags[combat].attachment.toggleSounds;
  delete item.flags[combat].attachment.weaponSounds;
  applyPackArtwork([item]);
  return {type: "put", key: "!items!" + _id, value: applyBookSounds(item)};
}

try {
  for (const pack of manifest.packs.filter(pack => pack.type === "Item" && (!insurgencyOnly || pack.name === "modern-arms"))) {
    const db = new ClassicLevel(fileURLToPath(new URL(pack.name, root)), {createIfMissing: false, valueEncoding: "json"});
    await db.open();
    const edits = [];
    changes.push({db, pack: pack.name, edits});
    let sourceSuppressor;
    let hasPistolSuppressor = false;
    for await (const [key, value] of db.iterator()) {
      if (!key.startsWith("!items!")) continue;
      if (value.type === combat + ".attachment") {
        if (value.name === "Suppressor") sourceSuppressor = value;
        if (value.name === pistolSuppressorName) hasPistolSuppressor = true;
      }
      const update = insurgencyOnly ? insurgencySoundUpdates(value) : soundUpdates(value);
      if (!Object.keys(update).length) continue;
      edits.push({type: "put", key, value: applyBookSounds(value, update)});
    }
    if (!insurgencyOnly && pack.name === "modern-ops" && !hasPistolSuppressor) edits.push(pistolSuppressor(pack.name, sourceSuppressor));
    const base = insurgencyOnly ? "assets/sfx/insurgency/" : "assets/sfx/";
    for (const {value} of edits) for (const [path] of JSON.stringify(value.flags).matchAll(/assets\/sfx\/[^"]+\.ogg/g)) {
      if (path.startsWith(base)) referenced.add(path);
    }
  }
  for (const path of referenced) {
    if (!path.includes("*")) await access(new URL("../" + path, import.meta.url));
    else {
      const matches = glob(path, {cwd: fileURLToPath(new URL("../", import.meta.url))});
      if ((await matches.next()).done) throw new Error("Missing audio for " + path);
      await matches.return();
    }
  }
  if (write === "--write") for (const {db, edits} of changes) await db.batch(edits);
  console.log(JSON.stringify({packUpdates: Object.fromEntries(changes.map(({pack, edits}) => [pack, edits.length])), audioFiles: referenced.size}));
} finally {
  for (const {db} of changes.reverse()) await db.close();
}


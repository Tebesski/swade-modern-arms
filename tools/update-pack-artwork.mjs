import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {applyPackArtwork, applyPersonalArtwork, applyReviewedArtwork} from "./gear/artwork.mjs";
import {applyVerifiedWeaponModel} from "./gear/verified-media.mjs";

const {ClassicLevel} = createRequire(import.meta.url)(process.argv[2] ?? "classic-level");
const manifest = JSON.parse(await readFile(new URL("../module.json", import.meta.url), "utf8"));
const verified = process.argv.includes("--verified");
const personal = process.argv.includes("--personal");
const dryRun = process.argv.includes("--dry-run");
for (const pack of manifest.packs) {
  if ((verified || personal) && pack.type !== "Item") continue;
  const db = new ClassicLevel(fileURLToPath(new URL(`../${pack.path}/`, import.meta.url)),
    {valueEncoding: "json", createIfMissing: false});
  try {
    await db.open();
    const records = new Map();
    const documents = [];
    for await (const [key, value] of db.iterator()) {
      if (/^!(?:items|macros)!/.test(key)) {
        records.set(key, {key, value, previous:value.img, serialized:JSON.stringify(value)});
        documents.push(value);
      }
    }
    if (personal) {
      for (const item of documents) applyPersonalArtwork(item);
    } else if (verified) {
      for (const item of documents) {
        applyReviewedArtwork(item);
        applyVerifiedWeaponModel(item);
      }
    } else applyPackArtwork(documents);
    const updates = [...records.values()]
      .filter(({value,serialized}) => JSON.stringify(value) !== serialized)
      .map(({key,value}) => ({type:"put",key,value}));
    for await (const [key,value] of db.iterator()) {
      const prefix = "!items.effects!";
      if (!key.startsWith(prefix)) continue;
      const host = records.get("!items!" + key.slice(prefix.length).split(".")[0]);
      const previousImage = value.img;
      const previous = JSON.stringify(value);
      applyPersonalArtwork(value);
      if (host && previousImage === host.previous) value.img = host.value.img;
      if (JSON.stringify(value) !== previous) updates.push({type:"put",key,value});
    }
    if (updates.length && !dryRun) await db.batch(updates);
    console.log(pack.name, `${updates.length} updates`);
  } finally { await db.close(); }
}

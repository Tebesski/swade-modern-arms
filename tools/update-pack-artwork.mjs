import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {applyPackArtwork} from "./gear/artwork.mjs";

const {ClassicLevel} = createRequire(import.meta.url)(process.argv[2] ?? "classic-level");
const manifest = JSON.parse(await readFile(new URL("../module.json", import.meta.url), "utf8"));
for (const pack of manifest.packs) {
  const db = new ClassicLevel(fileURLToPath(new URL(`../${pack.path}/`, import.meta.url)), {valueEncoding:"json"});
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
    applyPackArtwork(documents);
    const updates = [...records.values()]
      .filter(({value,serialized}) => JSON.stringify(value) !== serialized)
      .map(({key,value}) => ({type:"put",key,value}));
    for await (const [key,value] of db.iterator()) {
      const prefix = "!items.effects!";
      if (!key.startsWith(prefix)) continue;
      const host = records.get("!items!" + key.slice(prefix.length).split(".")[0]);
      if (host && value.img === host.previous && value.img !== host.value.img) {
        updates.push({type:"put",key,value:{...value,img:host.value.img}});
      }
    }
    if (updates.length) await db.batch(updates);
    console.log(pack.name, `${updates.length} updates`);
  } finally { await db.close(); }
}

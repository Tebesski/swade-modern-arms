import {readFileSync} from "node:fs";

const artwork = JSON.parse(readFileSync(new URL("./artwork.json", import.meta.url), "utf8"));
const inventory = "swade-grid-inventory";
const combat = "swade-better-combat";
const modulePath = "modules/swade-modern-arms/";

function applyItemArtwork(document, style) {
  document.img = modulePath + style.image;
  if (document.type === "script" || document.type === "swade-better-effects.effect") return;
  const settings = ((document.flags ??= {})[inventory] ??= {}).item ??= {};
  Object.assign(settings, {width: style.width, height: style.height, fillImage: true});
}

export function applyPackArtwork(documents) {
  const byName = new Map(documents.map(item => [item.type + ":" + item.name, artwork[item._id]]));
  for (const doc of documents) {
    const style = artwork[doc._id];
    if (!style) continue;
    const previous = doc.img;
    applyItemArtwork(doc, style);
    for (const effect of doc.effects ?? []) if (typeof effect === "object" && effect.img === previous) effect.img = doc.img;
    const charge = doc.flags?.[combat]?.equipment?.pack?.itemData;
    const chargeStyle = charge && byName.get(charge.type + ":" + charge.name);
    if (chargeStyle) applyItemArtwork(charge, chargeStyle);
  }
}

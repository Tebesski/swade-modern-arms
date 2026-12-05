import {readFileSync} from "node:fs";
import {reviewedArtwork} from "./verified-media.mjs";

const artwork = JSON.parse(readFileSync(new URL("./artwork.json", import.meta.url), "utf8"));
const personal = JSON.parse(readFileSync(new URL("./personal-artwork.json", import.meta.url), "utf8"));
const inventory = "swade-grid-inventory";
const combat = "swade-better-combat";
const modulePath = "modules/swade-modern-arms/";
const documentStyle = doc => {
  const style = artwork[doc._id];
  const reviewed = reviewedArtwork(doc);
  return style && reviewed ? {...style, ...reviewed} : style;
};

function applyItemArtwork(document, style) {
  document.img = modulePath + style.image;
  if (document.type === "script" || document.type === "swade-better-effects.effect") return;
  const settings = ((document.flags ??= {})[inventory] ??= {}).item ??= {};
  Object.assign(settings, {width: style.width, height: style.height, fillImage: true});
}

export function applyPackArtwork(documents) {
  const byName = new Map(documents.map(item => [item.type + ":" + item.name, documentStyle(item)]));
  for (const doc of documents) {
    const style = documentStyle(doc);
    if (!style) continue;
    const previous = doc.img;
    applyItemArtwork(doc, style);
    for (const effect of doc.effects ?? []) if (typeof effect === "object" && effect.img === previous) effect.img = doc.img;
    const charge = doc.flags?.[combat]?.equipment?.pack?.itemData;
    const chargeStyle = charge && byName.get(charge.type + ":" + charge.name);
    if (chargeStyle) applyItemArtwork(charge, chargeStyle);
  }
  for (const doc of documents) applyPersonalArtwork(doc);
}

export function applyReviewedArtwork(document) {
  const reviewed = reviewedArtwork(document);
  if (reviewed && document.img === modulePath + artwork[document._id]?.image) {
    document.img = modulePath + reviewed.image;
  }
  applyPersonalArtwork(document);
}

export function applyPersonalArtwork(document) {
  const previous = document.img;
  function convert(node) {
    if (!node || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node)) {
      if (typeof value === "string" && Object.hasOwn(personal.conversions, value)) {
        node[key] = personal.conversions[value];
      } else convert(value);
    }
  }
  convert(document);
  const image = personal.items[document._id];
  if (image) document.img = modulePath + image;
  for (const effect of document.effects ?? []) {
    if (typeof effect === "object" && effect.img === (personal.conversions[previous] ?? previous)) effect.img = document.img;
  }
}

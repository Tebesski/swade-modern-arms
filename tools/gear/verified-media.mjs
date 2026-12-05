import {readFileSync} from "node:fs";

const combat = "swade-better-combat";
const modulePath = "modules/swade-modern-arms/";
const media = JSON.parse(readFileSync(new URL("./verified-media.json", import.meta.url), "utf8"));
const oldWeaponModel = /^modules\/swade-modern-arms\/assets\/models\/(?:q-guns50-|k-(?:weapon|blaster)-|compound-bow\.glb$|energy-sword\.glb$|entrenching-tool\.glb$)/;

export function applyVerifiedWeaponModel(item) {
  if (item.type !== "weapon") return item;
  const flags = item.flags?.[combat];
  if (!flags) return item;
  const current = flags.attachmentCinematic;
  if (current?.path && !oldWeaponModel.test(current.path)) return item;
  const path = media.weapons[item.name.toLowerCase()];
  if (path) flags.attachmentCinematic = {
    enabled: current?.enabled ?? true,
    path: path.startsWith("modules/") ? path : modulePath + path,
    autoPins: true,
    alignWeapon: true
  };
  else if (current?.path) delete flags.attachmentCinematic;
  return item;
}

export function reviewedArtwork(document) {
  return media.icons[document._id];
}

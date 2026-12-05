import {ammoAliases, itemRedirects, mergedPacks} from "./consolidation.mjs";

Hooks.once("init", () => {
  const module = game.modules.get("swade-modern-arms");
  module.api = Object.freeze({...module.api, canonicalAmmoCode: code => Object.hasOwn(ammoAliases, code) ? ammoAliases[code] : code});
  for (const {name} of game.modules.get("swade-modern-arms").packs) {
    CONFIG.compendium.uuidRedirects["Compendium.swade-better-combat." + name] = "Compendium.swade-modern-arms." + name;
  }
  for (const name of mergedPacks) {
    for (const moduleId of ["swade-modern-arms", "swade-better-combat"])
      CONFIG.compendium.uuidRedirects[`Compendium.${moduleId}.${name}`] = "Compendium.swade-modern-arms.modern-arms";
  }
  Object.assign(CONFIG.compendium.uuidRedirects, itemRedirects);
});

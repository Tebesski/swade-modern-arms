import {insurgencySoundUpdates} from "./insurgency-sounds.mjs";
const combat = "swade-better-combat";
const grid = "swade-grid-inventory";
const usable = "swade-better-usables";
const templates = "swade-better-templates";
const root = "modules/swade-modern-arms/assets/sfx/";
const sfx = name => root + name + ".ogg";
const inventorySound = name => sfx("inventory/" + name);
const numbered = (prefix, count) => Array.from({length: count}, (_, index) => prefix + (index + 1));
const inventoryVariants = (pattern, names) => ({path: inventorySound(pattern), files: names.map(inventorySound)});
const pickupGun = inventoryVariants("gun/*", numbered("gun/TIsnd_WeaponBis_", 12));
const pickupMelee = inventoryVariants("melee/*", numbered("melee/TIsnd_WeaponMeleeBis_", 10));
const pickupAttachment = inventoryVariants("weapon-part/*", numbered("weapon-part/TIsnd_WeaponPartBis_", 10));
const pickupWater = inventoryVariants("bottle/TIsnd_SmashedBottleBis_*", numbered("bottle/TIsnd_SmashedBottleBis_", 5));
const placeWeapon = inventoryVariants("sounds/inventory_place_*", numbered("sounds/inventory_place_", 3));
const pickupClothing = inventoryVariants("cs/gear_draw_*", ["cs/gear_draw_25", "cs/gear_draw_27"]);
const placeGear = inventoryVariants("cs/gear_throw_*",
  numbered("", 10).map(n => "cs/gear_throw_" + n.padStart(2, "0")));
const placeRound = inventorySound("Item_drop");
const installAttachment = inventoryVariants("inv_attach_addon*", ["inv_attach_addon", ...[2, 3, 4].map(n => "inv_attach_addon.ogg" + n)]);
const useInjection = inventoryVariants("injection*", numbered("injection", 2));
const usePills = inventoryVariants("pills*", numbered("pills", 2));
const pickupGasMask = inventoryVariants("gasmask/GasMaskPickUp_BW.*", [55044, 55045].map(n => "gasmask/GasMaskPickUp_BW." + n));
const placeGasMask = inventoryVariants("gasmask/GasMaskSetDown_BW.*",
  [55047, 55048, 55049, 55050].map(n => "gasmask/GasMaskSetDown_BW." + n));

const weaponProfiles = [
  ["grenade", /grenades & explosives|frag.*grenade|flashbang|(^|\s)(c-4|demo(?:lition)? charge|breaching charge|satchel charge|micro explosive)\b/],
  ["crossbow", /crossbow/], ["bow", /compound bow|longbow|shortbow/],
  ["throwing-blade", /throwing blades|khukri/], ["blunt", /baton|kubotan|sledge|hammer/],
  ["large-blade", /sword|molecular blade|vibro blade/],
  ["suppressed", /maxim 9|silent pistol|disguised pistol|nrs-2/],
  ["suppressed-long", /mp5sd|vintorez|as val\b|g3-sd1/],
  ["launcher", /launcher|m203|gp-25|m79\b|m32gl|recoilless cannon|flak gun/],
  ["disintegrator", /disintegrator|antimatter/], ["plasma", /plasma/],
  ["stun", /stun gun/], ["flamer", /flame weapon|flamer/],
  ["gyrojet", /gyrojet|rocket pistol/], ["dart", /flechette|tranquilizer|tranquillizer/],
  ["blaster", /blaster|particle accelerator/], ["laser-pistol", /laser pistol/], ["laser-rifle", /laser|energy weapon/],
  ["shotgun-auto", /auto assault-12|full.auto shotgun/], ["shotgun", /shotgun|benelli|1301|870|spas|fp6/],
  ["anti-materiel", /barrett (m(?:82|107)|xm109)|\bm82a1?\b|\baw50\b|\bpgm ii\b|anti.mat[ée]riel/],
  ["heavy-mg", /minigun|caseless heavy mg|m60|m240|mg3\b|rpd|pkm/],
  ["light-mg", /machine\s?guns|mk 48|m249|lmg|rpk|caseless light mg/],
  ["ak", /\baks?[- ]?\d{2,3}|\bak74|\bak12|xiuhcoatl/], ["g36", /\bg36|\bmg36|\bg11/],
  ["mp5", /\bmp.?5/], ["pdw", /p.?90|mp.?7|tmp\b|kriss|vector|uzi|mpx|sub ?machine ?guns|\bsmgs\b/],
  ["pistol-heavy", /desert eagle|\.44\b|caseless heavy pistol/],
  ["pistol-light", /\bppk\b|ruger mk|\.22\b|fn ?57|five.seve/],
  ["pistol-45", /1911|\.45\b|mk23|glock 30|usp.*45|kimber|m445/],
  ["pistol-9", /pistol|handguns|sidearms|glock|m9\b|ppq|92fs|mp443|p226|usp|browning hi power/],
  ["marksman", /dragunov|\bsvd\b|sr25|m110|m21\b|m14\b|psg ?1|msg ?90|sg50|dsr/],
  ["sniper", /sniper rifle|barrett mrad|sniper|rm 700|m24\b|blaser|t-wolf|timberwolf|accuracy international|ssg 69|l96a1/],
  ["battle-rifle", /battle rifles|hk ?417|sig 716|\bmk17\b|scar.h|caseless hunting/]
];
const swords = /blade|knife|dagger|khukri/;
const bags = /pack|carrier|belt|pouch|holster|webbing|harness|sling|duffel|seabag|quiver|satchel/;
const fabrics = /suit|cloth|ghillie|cold weather|poncho|blanket|parachute|rope|para.chord|tarp|tent|disguise|grapple/;
const electronics = /goggle|scope|vision|infrared|envg|optic|laser|thermal|sensor|scanner|detector|finder|radio|comml?ink|comms|headset|phone|watch|beacon|locator|tracker|speaker|recorder|camera|printer|deck|computer|laptop|chip|software|flashlight|sight|translator|\bbug\b|generator|control system/;
const medical = /aid kit|medical|medkit|ifak|medbot|tourniquet|bandage|dressing|antidote|injection|stim(?:ulant|pack)|patch|medi.gel/;
const suppressor = /^(?:pistol )?(suppressor|silencer)\b/;
export const pistolSuppressorName = "Pistol Suppressor";
export const pistolSuppressorDescription = "A compact muzzle attachment for a sidearm. While active, it reduces the report and muzzle flash and replaces the pistol’s firing sounds with quieter ones.";

function weaponProfile(item, category, name) {
  if (item.system.rangeType === 0) {
    if (/sword|molecular blade|vibro blade/.test(name)) return "large-blade";
    return swords.test(name) ? "blade" : "blunt";
  }
  return weaponProfiles.find(([, pattern]) => pattern.test(name + " " + category))?.[0] ?? "ar";
}

function inventoryProfile(item, profile, name) {
  if (profile) {
    if (profile === "grenade") return "grenade";
    if (/crossbow|^bow$/.test(profile)) return "bow";
    if (/blade/.test(profile)) return "bladed";
    if (profile === "blunt") return "heavy-metal";
    if (/heavy-mg|anti-materiel|launcher|disintegrator|flamer/.test(profile)) return "heavy-gun";
    if (/pistol|tranquilizer pen|usp|mk23|glock|fn ?57|maxim 9/.test(profile + " " + name) || profile === "suppressed") return "sidearm";
    return "long-gun";
  }
  if (item.type === combat + ".ammunition") {
    if (item.system.subtype === "charge" || /fuel pod|energy pack|disintegrator pack/.test(name)) return "charge";
    if (item.system.subtype === "magazine") return "magazine";
    if (/arrows?|bolts?/.test(name)) return "arrows";
    return "rounds";
  }
  if (suppressor.test(name) && item.type === combat + ".attachment") return "suppressor";
  if (/helmet|\bech\b|\bmich\b/.test(name) && !/optic/.test(name)) return "helmet";
  if (/gloves|gauntlet/.test(name)) return "gloves";
  if (/boots|shoe/.test(name)) return "boots";
  if (/gas mask|rebreather|scuba/.test(name)) return "mask";
  if (/sapi|armor plate|armour plate|deltoid|axillary/.test(name)) return "plate";
  if (item.type === "armor" || item.type === "shield") return "armor";
  if (medical.test(name)) return /medi.gel|antidote|injection|stimpack|injector/.test(name) ? "vial" : "medical";
  if (/nutri.bar|\bmre\b|rations?/.test(name)) return "food";
  if (/canteen|camalbak|water purif|rocket fuel/.test(name)) return "liquid";
  if (/blood chit|forgery|paper|notebook/.test(name)) return "paper";
  if (bags.test(name)) return "pack";
  if (fabrics.test(name)) return "fabric";
  if (electronics.test(name)) return "electronic";
  if (item.type === combat + ".attachment") return /magazine/.test(name) ? "magazine" : "attachment";
  return "tool";
}

function activationProfile(name) {
  if (name === "pistol suppressor") return "pistol-suppressor";
  if (suppressor.test(name)) return "suppressor";
  if (/flashlight/.test(name)) return "flashlight";
  if (/laser[\s-]*(sight|pointer)/.test(name)) return "laser";
  if (/night.?vision|thermal|envg|ir sight|infrared|multivision|ultrasonics/.test(name)) return "optics";
  if (/bipod/.test(name)) return "bipod";
  if (/chem.stick|glowstick/.test(name)) return "chemlight";
  if (/shield|force wall/.test(name)) return "shield";
  return "electronics";
}

function consumptionProfile(name) {
  if (/injection|injector|stimpack/.test(name)) return /super.soldier/.test(name) ? "inject-heavy" : "inject";
  if (/drink|fuel|vial|tonic/.test(name)) return "drink";
  if (/nutri.bar|\bmre\b|rations?|snack/.test(name)) return "food";
  if (/inhale|inhaler/.test(name)) return "inhale";
  if (/pill|tablet|capsule/.test(name)) return "pills";
  if (/powder|snuff/.test(name)) return "sniff";
  if (/tourniquet|bandage|dressing/.test(name)) return "wrap";
  if (/adhesive patch/.test(name)) return "patch";
  if (/aid|ifak|kit/.test(name)) return "medkit";
  if (/medi.gel/.test(name)) return "tape";
  if (/zip ties/.test(name)) return "ratchet";
  if (/spray/.test(name)) return "spray";
  return "device";
}

function templateProfile(name) {
  if (/smoke|gas/.test(name)) return "smoke";
  if (/flashbang/.test(name)) return "flash";
  if (/\bemp\b/.test(name)) return "emp";
  if (/incendiary|thermal|flamer/.test(name)) return "fire";
  if (/demo|breaching|satchel|c-4|micro explosive/.test(name)) return "demo";
  return "frag";
}

const attackOnly = new Set(["blade", "blunt", "large-blade", "throwing-blade", "grenade"]);
const noBursts = new Set([...attackOnly, "launcher", "crossbow", "bow", "laser-pistol", "stun", "disintegrator", "flamer"]);
const inventoryEvents = ["drag", "equip", "place"];

const firearmModels = [
  [/\b(?:m4(?:a1)?|m16|m27|hk\s?416|hk\s?417|ar-?15|c7|c8)\b/, "m4a1_draw", "lr300_reload"],
  [/\b(?:ak-?47|akm)\b/, "ak47_draw", "ak_reload"],
  [/\baks-?74u\b/, "aks74u_draw", "aks74u_reload"],
  [/\bak-?74\b/, "ak74_draw", "ak_reload"],
  [/\b(?:m249|minimi)\b/, "m249_draw", "sig550_reload"],
  [/\b(?:awm|awp|aw50|l96)\b/, "awp_draw", "svd_reload"],
  [/\b(?:m9|m92|92fs|beretta)\b/, "beretta_draw", "beretta_reload"],
  [/\b(?:usp|mk23)\b/, "usp_draw2", "usp_reload2"],
  [/\b(?:aug|tavor)\b/, "aug_draw", "fn2000_reload"],
  [/\bfamas\b/, "famas_draw", "sig550_reload"],
  [/\bp-?90\b/, "p90_draw", "fn2000_reload"],
  [/\b(?:m1911|1911)\b/, "colt_draw", "colt_reload"],
  [/\b(?:l85|sa80)\b/, "l85_draw", "l85_reload"],
  [/\b(?:mac-?10|uzi)\b/, "mac10_draw", "mp5_reload2"],
  [/\brpg-?7\b/, "rpg7_draw", "rpg7_reload"],
  [/\b(?:vintorez|vss)\b/, "vintorez_draw", "vintorez_reload"],
  [/\bas val\b/, "val_draw", "val_reload"]
];
const firearmProfiles = {
  ak: ["ak_draw", "ak_reload"], ar: ["lr300_draw", "lr300_reload"], g36: ["g36_draw", "g36_reload"],
  mp5: ["mp5_draw", "mp5_reload"], pdw: ["mp5_draw2", "mp5_reload2"],
  shotgun: ["nova_draw", "toz34_reload"], "shotgun-auto": ["mag7_draw", "sig550_reload"],
  "battle-rifle": ["sig550_draw", "sig550_reload"], marksman: ["svd_draw", "svd_reload"],
  sniper: ["awp_draw", "svd_reload"], "anti-materiel": ["svu_draw", "svu_reload"],
  "heavy-mg": ["m249_draw", "sig550_reload"], "light-mg": ["m249_draw", "sig550_reload"],
  "pistol-9": ["beretta_draw", "beretta_reload"], "pistol-45": ["colt_draw", "colt_reload"],
  "pistol-heavy": ["de_draw", "de_reload"], "pistol-light": ["walther_draw", "walther_reload"],
  suppressed: ["usp_draw2", "usp_reload2"], "suppressed-long": ["mp5_draw", "mp5_reload"],
  launcher: ["launcher_equipitem_1", "rg6_reload"], "laser-pistol": ["fort_draw", "fort_reload"],
  "laser-rifle": ["gauss_draw", "gauss_reload"], dart: ["fort_draw", "fort_reload"],
  crossbow: ["bm16_draw", "bm16_reload_l"], bow: ["gear_draw_25", "bm16_reload_l"],
  grenade: ["gear_draw_27"], blade: ["gear_draw_25"], "large-blade": ["gear_draw_25"], blunt: ["gear_draw_27"]
};

function weaponHandling(profile, name) {
  const model = profile !== "shotgun" && profile !== "shotgun-auto" && firearmModels.find(([test]) => test.test(name));
  const [equip, reload] = model ? model.slice(1) : firearmProfiles[profile] ?? ["generic_draw", "gauss_reload"];
  return {equip: inventorySound("cs/" + equip), reload: reload && inventorySound("cs/" + reload)};
}

function inventoryOverrides(item, profile, name, handling) {
  if (item.type === "weapon") return {
    drag: item.system.rangeType === 0 || profile === "throwing-blade" ? pickupMelee : pickupGun,
    equip: handling.equip, place: placeWeapon
  };
  if (item.type === combat + ".ammunition") {
    if (item.system.subtype === "magazine") return {drag: pickupAttachment, place: placeGear};
    if (item.system.subtype === "charge" || /\b(?:arrow|bolt|fuel pod|energy pack)s?\b/.test(name))
      return {place: placeGear};
    if (/shotgun|buckshot|birdshot|\bslugs?\b|\bshells?\b|\bgauge\b/.test(name))
      return {drag: inventorySound("s_ui_inv_place_rgnt_jaw"), place: placeRound};
    if (/\b(?:m203|gp-25|m79|flak ball|grenade|rocket)\b/.test(name))
      return {drag: inventorySound("rounds-drag"), place: placeGear};
    return {drag: inventorySound("s_ui_inv_place_gold_sm"), place: placeRound};
  }
  if (item.type === combat + ".attachment")
    return {drag: pickupAttachment, equip: installAttachment, place: inventorySound("cs/gear_throw_01")};
  const container = item.type === grid + ".container" || item.type === "container";
  if (!container && !["gear", "armor", "shield", "consumable"].includes(item.type)) return {};
  if (/\bgas[\s-]*mask\b/.test(name)) return {
    drag: pickupGasMask, equip: inventorySound("gasmask/GasMaskPutOn_BW.55046"), place: placeGasMask
  };
  const water = /\b(?:canteen|camalbak|camelbak|water bottle|bottled water|drinking water)\b/.test(name);
  const bottle = water || /\b(?:bottle|vial)s?\b/.test(name) || item.type === "consumable" && consumptionProfile(name) === "drink";
  const clothing = item.type === "armor" || /\b(?:clothes|clothing|suit|coat|jacket|pants|boots|gloves|poncho|cold weather gear|scuba gear)\b/.test(name);
  return {...(!bottle && {place: placeGear}), ...(water && {drag: pickupWater}),
    ...(clothing && {drag: pickupClothing, equip: inventorySound("sounds/tr_kevlar")}),
    ...((container || /^(tactical backpack|seabag)$/.test(name)) && {open: inventorySound("inv_open"), close: inventorySound("inv_close")})};
}

export function soundUpdates(item) {
  const type = item.type;
  const isWeapon = type === "weapon";
  const name = item.name.toLowerCase();
  const category = item.system?.category?.toLowerCase() ?? "";
  const profile = isWeapon ? weaponProfile(item, category, name) : null;
  const flags = item.flags ?? {};
  const options = flags[combat] ?? {};
  const updates = {};
  const set = (scope, key, value) => {
    const current = key.split(".").reduce((parent, field) => parent?.[field], flags[scope]);
    if (JSON.stringify(current) !== JSON.stringify(value)) updates["flags." + scope + "." + key] = value;
  };
  const assign = (scope, key, value) => {
    if (!key.split(".").reduce((parent, field) => parent?.[field], flags[scope])) updates["flags." + scope + "." + key] = value;
  };
  const inventory = inventoryProfile(item, profile, name);
  const handling = isWeapon ? weaponHandling(profile, name) : null;
  const overrides = inventoryOverrides(item, profile, name, handling);
  for (const [event, value] of Object.entries(overrides)) {
    set(grid, "item.sounds." + event, value.path ?? value);
    if (value.files) set(grid, "item.soundMatches." + event, value);
    else if (flags[grid]?.item?.soundMatches?.[event]) set(grid, "item.soundMatches." + event, null);
  }
  for (const event of inventoryEvents) {
    if (overrides[event]) continue;
    const path = sfx("inventory/" + inventory + "-" + event);
    if (profile === "throwing-blade" && flags[grid]?.item?.sounds?.[event] === sfx("inventory/long-gun-" + event))
      updates["flags." + grid + ".item.sounds." + event] = path;
    else assign(grid, "item.sounds." + event, path);
  }

  if (isWeapon) {
    const clip = key => sfx("weapons/" + profile + "/" + key);
    const add = (key, path) => assign(combat, "weaponSounds." + key, path);
    add("attack", clip("attack"));
    if (profile === "throwing-blade" && options.weaponSounds?.attack === sfx("weapons/ar/attack"))
      updates["flags." + combat + ".weaponSounds.attack"] = clip("attack");
    if (item.system.rangeType === 2 && swords.test(name)) add("melee", sfx("weapons/blade/attack"));
    const max = Number(item.system.rof) || 1;
    const canReload = item.system.shots > 0 && item.system.reloadType !== "self";
    if (canReload && !attackOnly.has(profile)) {
      if (handling.reload) set(combat, "weaponSounds.reload", handling.reload);
      else add("reload", clip("reload"));
      add("dry", clip("dry"));
    }
    const burstProfile = noBursts.has(profile) ? "ar" : profile;
    const burst = (id, count) => add("rof." + id, sfx("weapons/" + burstProfile + "/rof-" + Math.min(4, Math.max(2, count))));
    if (max > 1) burst("formula", max);
    const existing = item.system.actions?.additional ?? {};
    for (const [id, action] of Object.entries(existing)) {
      if (action.type !== "trait" || !(action.resourcesUsed > 1 || action.dice > 1)) continue;
      burst(id, action.dice > 1 ? action.dice : action.resourcesUsed);
    }
    if (item.system.rangeType !== 0 && canReload) for (let rate = 2; rate <= max; rate++) {
      if (Object.values(existing).some(action => action.type === "trait" && Number(action.dice) === rate)) continue;
      const id = "modernRof" + rate;
      if (Object.hasOwn(existing, id)) continue;
      const rounds = 5 * 2 ** (rate - 2);
      if (rounds > item.system.shots) break;
      updates["system.actions.additional." + id] = {name: "RoF " + rate, type: "trait", dice: rate, resourcesUsed: rounds,
        override: "Shooting", modifier: "", macroActor: "default"};
      burst(id, rate);
    }
    const eligible = item.system.rangeType !== 0 && item.system.shots > 0 && (options.equipment?.suppressiveFire
      ?? (max > 1 && item.system.reloadType !== "single"));
    if (eligible) add("suppressiveFire", sfx("weapons/" + burstProfile + "/suppressive-fire"));
  }
  if (type === "consumable") {
    const style = consumptionProfile(name);
    const sound = style.startsWith("inject") || /\bsyringes?\b/.test(name) ? useInjection : style === "pills" ? usePills : null;
    if (sound) {
      set(usable, "sound", sound.path);
      set(usable, "soundMatches", sound.files);
    } else assign(usable, "sound", sfx("usables/" + style));
  }
  const toggle = kind => {
    const profile = activationProfile(name);
    for (const state of ["on", "off"]) {
      const key = kind + "." + state;
      if (profile === "flashlight" || profile === "laser") set(combat, key, inventorySound("flashlight"));
      else if (profile === "optics") set(combat, key, inventorySound(state === "on" ? "inv_nv_start" : "inv_nv_off"));
      else if (profile === "electronics") assign(combat, key, sfx("toggles/charge-" + (state === "on" ? "on" : "off")));
      else assign(combat, key, sfx("toggles/" + profile + "-" + state));
    }
  };
  if (options.gearToggle?.enabled) toggle("gearToggle.sounds");
  if (type === combat + ".attachment" && suppressor.test(name)) {
    assign(combat, "attachment.toggleable", true);
    toggle("attachment.toggleSounds");
    for (const [event, clip] of Object.entries({attack: "attack", rof2: "rof-2", rof3: "rof-3",
      rof4: "rof-4", suppressiveFire: "suppressive-fire"})) {
      const profile = name === "pistol suppressor" ? "suppressed" : "suppressed-long";
      assign(combat, "attachment.weaponSounds." + event, sfx("weapons/" + profile + "/" + clip));
    }
  } else if (options.attachment?.toggleable) toggle("attachment.toggleSounds");

  const rules = options.equipment?.poweredActions;
  if (rules?.length) {
    let changed = false;
    const powered = rules.map(rule => {
      const next = {...rule};
      for (const [key, clip] of Object.entries({soundCharge: "charge-on", soundUncharge: "charge-off", soundUse: "charge-use"})) {
        if (rule[key] || (key === "soundUse" && !rule.cost && !rule.behaviors?.length)) continue;
        next[key] = sfx("toggles/" + clip);
        changed = true;
      }
      return next;
    });
    if (changed) updates["flags." + combat + ".equipment.poweredActions"] = powered;
  }
  const stock = options.equipment?.pack?.itemData;
  if (stock) {
    const stockSettings = "equipment.pack.itemData.flags." + grid + ".item.";
    set(combat, stockSettings + "sounds.place", placeGear.path);
    set(combat, stockSettings + "soundMatches.place", placeGear);
    for (const event of ["drag", "equip"]) {
      if (stock.flags?.[grid]?.item?.sounds?.[event]) continue;
      set(combat, stockSettings + "sounds." + event, inventorySound("charge-" + event));
    }
  }
  const automation = flags[templates]?.automation;
  if (automation?.enabled && !automation.behaviors.some(behavior => behavior.type === "playSound" && behavior.triggers?.includes("onPlace"))) {
    updates["flags." + templates + ".automation.behaviors"] = [...automation.behaviors, {
      id: "modernArmsSfx001", type: "playSound", triggers: ["onPlace"], enabled: true, target: "all",
      system: {path: sfx("templates/" + templateProfile(name)), volume: 0.8, loop: false}
    }];
  }
  return {...updates, ...insurgencySoundUpdates(item, updates)};
}

export function applyBookSounds(item, updates = soundUpdates(item)) {
  for (const [path, value] of Object.entries(updates)) {
    const keys = path.split(".");
    const field = keys.pop();
    const parent = keys.reduce((data, key) => data[key] ??= {}, item);
    parent[field] = value;
  }
  return item;
}


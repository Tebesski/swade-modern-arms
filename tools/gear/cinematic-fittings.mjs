import {applyVerifiedWeaponModel} from "./verified-media.mjs";

const combat = "swade-better-combat";
const modelPath = model => `modules/swade-modern-arms/assets/models/${model}.glb`;
const rifle = ["scope", "muzzle", "underbarrel", "magazine", "stock"];
const hunting = ["scope", "muzzle", "stock"];
const shotgun = ["scope", "muzzle", "stock"];
const pistol = ["muzzle", "magazine"];
const poweredPistol = ["scope", "accessory"];
const heavy = ["scope", "underbarrel"];
const vest = ["plating", "lining", "harness"];
const suit = ["lining", "accessory"];

function weaponKit({name, system: {category = "", rangeType}}) {
  const type = name.toLowerCase();
  const group = category.toLowerCase();
  const terms = `${type} ${group}`;
  if (/^(m4|m4a1)$/.test(type)) return [rifle, true];
  if (/grenade launcher|m203|m32gl|recoilless cannon|barrett xm109|flak gun/.test(type)) return [heavy, true];
  if (/grenade|charge|explosive|tranquilizer pen/.test(type)) return [[]];
  if (/^(uzi|u zi)$/.test(type)) return [["muzzle", "magazine", "stock"], true];
  if (/heavy flamer/.test(type)) return [heavy, true];
  if (/hand flamer|foam gun/.test(type)) return [["accessory"], type === "foam gun"];
  if (/minigun|gatling|cannon|\bmg\b|\bmachine ?guns\b|\blmgs\b/.test(terms) || /^(m240|pkm)$/.test(type)) return [heavy, true];
  if (/compound bow/.test(type)) return [["scope", "accessory"], true];
  if (/hand crossbow/.test(type)) return [["scope"]];
  if (/knife|karambit|throwing blades|baton|kubotan/.test(type)) return [[]];
  if (/sword/.test(type)) return [[], /chain|vibro/.test(type)];
  if (/entrenching/.test(type)) return [[], true];
  if (/shotgun|benelli|m870|r870|spas|beretta 1301|auto assault/.test(terms) || /^(m1|m3|fp6)$/.test(type))
    return [/m870|r870|fp6/.test(type) ? ["muzzle", "stock"] : shotgun, true];
  if (/sniper|hunting|barrett|awm|psg|dragunov|^svd$/.test(terms)) return [hunting, true];
  if (/blaster|laser\b|plasma|antimatter|disintegrator|gyrojet|flechette|stun gun|rocket pistol|tranquilizer gun/.test(type)) {
    const sidearm = /pistol|stun gun|tranquilizer/.test(type);
    return [sidearm ? poweredPistol : ["scope", "underbarrel", "accessory"], !sidearm];
  }
  if (/ak-?s?-?\d|\bas val\b|\bvss\b/.test(type)) return [rifle, true];
  if (/tavor|steyr|stg 77|famas|sa80|\bg11\b|\bp90\b/.test(type))
    return [["scope", "muzzle", "underbarrel", "magazine"], true];
  if (/sub.?machine|^smgs$/.test(group) || /submachine|^(mp-?7|tmp|g18)$/.test(type) || /mp5|mpx|vector/.test(type))
    return [["scope", "muzzle", "magazine"], type !== "g18"];
  if (/pistol|handgun|sidearm/.test(terms)) return [/silent|disguised|maxim/.test(type) ? ["magazine"] : pistol];
  if (/rifle|carbine/.test(terms)) return [rifle, true];
  return [rangeType === 1 ? ["scope"] : []];
}

function armorKit(item, config) {
  const name = item.name.toLowerCase();
  if (config.chassis) return ["power-armour", []];
  if (item.type === "shield") return [/polymer|energy/.test(name) ? "riot-shield" : "ballistic-shield", ["lining", "accessory"]];
  if (/helmet|^(ech|mich)$/.test(name)) return ["combat-helmet", ["lining", "accessory"]];
  if (/spacesuit|boarding armour/.test(name)) return ["spacesuit", suit];
  if (/gloves/.test(name)) return ["tactical-gloves", ["lining"]];
  if (/knee pads|elbow pads/.test(name)) return ["tactical-knee-pads", ["lining"]];
  if (/boots|protector/.test(name)) return [null, ["lining"]];
  if (/plate carrier|harness|body armo|vest|iotv|imtv|combat armor$|infantry armor/.test(name)) return ["tactical-vest", vest];
  return [null, suit];
}

export function applyCinematicFittings(item) {
  if (!["weapon", "armor", "shield"].includes(item.type)) return item;
  const config = ((item.flags ??= {})[combat] ??= {});
  if (item.type === "weapon") {
    const [slots, twoHanded] = weaponKit(item);
    config.attachmentSlots = slots.map(slot => ({slot, limit: 1}));
    if (config.bookGear) delete config.bookGear.installed;
    if (twoHanded) config.requiresTwoHands = true;
    return applyVerifiedWeaponModel(item);
  }
  const [model, slots] = armorKit(item, config);
  if (!config.chassis) config.attachmentSlots = slots.map(slot => ({slot, limit: 1}));
  if (model) config.attachmentCinematic = {enabled: true, path: modelPath(model), autoPins: true};
  return item;
}

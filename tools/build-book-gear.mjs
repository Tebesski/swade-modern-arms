import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {mkdir, readFile} from "node:fs/promises";
import {fileURLToPath, pathToFileURL} from "node:url";
import {supplyProfile} from "../../swade-better-combat/scripts/equipment.mjs";
import {describeBookItem, itemText} from "./gear/descriptions.mjs";
import {applyPackArtwork} from "./gear/artwork.mjs";
import {applyBookSounds} from "../scripts/book-sounds.mjs";
import {powerArmourMacros, powerArmourRows} from "./gear/power-armour.mjs";
import {applyCinematicFittings} from "./gear/cinematic-fittings.mjs";

const require = createRequire(import.meta.url);
const {ClassicLevel} = require(process.argv[2] ?? "classic-level");
const combat = "swade-better-combat";
const effects = "swade-better-effects";
const templates = "swade-better-templates";
const usables = "swade-better-usables";
const inventory = "swade-grid-inventory";
const money = "swade-better-money";
const books = {
  "Modern Ops": "modern-ops", "SciFi Companion": "scifi-companion", "Sci-Fi Gear Toolkit": "scifi-toolkit",
  "Savage Ghost Ops": "ghost-ops", "Savage Ghost Ops Second Strike": "ghost-ops-second-strike",
  "Titan Effect": "titan-effect", "Agents of Oblivion": "agents-of-oblivion"
};
const raw = await readFile(new URL("./gear/book-weapons.json", import.meta.url), "utf8");
const weapons = JSON.parse(raw);
const {extraGear} = await import("./gear/extra-gear.mjs");
const slug = text => text.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const id = text => createHash("sha256").update(text).digest("hex").slice(0,16);
const formula = value => String(value ?? "").toLowerCase().replace(/\bstr\b/g, "@str")
  .replace(/\b(\d*)d(\d+)(?![0-9x])/g, (_, n, faces) => (n || "1") + "d" + faces + "x");
const sights = /scope|optic|binocular|goggle|sight/i;
const icons = {
  ammo: "icons/weapons/ammunition/arrows-war-white.webp", magazine: "icons/weapons/ammunition/ammo-clip-piercing.webp",
  charge: "icons/weapons/ammunition/ammunition-energy-charge.webp",
  knife: "icons/weapons/daggers/dagger-black.webp", pistol: "icons/weapons/guns/gun-pistol-flintlock.webp",
  rifle: "icons/weapons/guns/gun-double-barrel.webp", energy: "icons/weapons/guns/gun-heavy-energy-blue.webp",
  armor: "icons/equipment/chest/breastplate-banded-steel-studded.webp", helmet: "icons/equipment/head/helm-barbute-steel.webp",
  shield: "icons/equipment/shield/heater-steel-crystal-red.webp", grenade: "icons/weapons/thrown/grenade-frag-green.webp",
  tool: "icons/tools/tech/badge-communicator.webp", light: "icons/sundries/lights/lantern-bullseye-signal-copper.webp",
  optic: "icons/svg/eye.svg", medicine: "icons/svg/pill.svg", effect: "icons/svg/aura.svg", gear: "icons/svg/item-bag.svg"
};
function image(row) {
  if (row.icon) return row.icon;
  if (row.kind === "grenade") return /smoke|gas/i.test(row.name) ? "icons/weapons/thrown/grenade-chemical-gas.webp"
    : /emp|thermal/i.test(row.name) ? "icons/weapons/thrown/grenade-energy.webp" : icons.grenade;
  if (row.kind === "weapon") {
    if (row.melee || /Knife|Baton|Khukri|Kubotan/.test(row.name)) return icons.knife;
    if (/laser|blaster|plasma|antimatter|disintegrator/i.test(row.name)) return icons.energy;
    return /pistol|sidearms|handguns/i.test(row.name + row.category) ? icons.pistol : icons.rifle;
  }
  if (row.kind === "armor" && /helmet/i.test(row.name)) return icons.helmet;
  if (sights.test(row.name)) return icons.optic;
  if (/flashlight|chem.?stick/i.test(row.name)) return icons.light;
  if (row.kind === "usable") return icons.medicine;
  if (row.kind === "attachment") return icons.tool;
  if (row.kind === "ammo" && row.capacity) return icons.magazine;
  return icons[row.kind] || icons.gear;
}
function tier(cost) {
  return cost <= 25 ? "pocket" : cost <= 100 ? "everyday" : cost <= 500 ? "costly"
    : cost <= 2000 ? "significant" : cost <= 8000 ? "major" : "luxury";
}
function fallbackPrice(row) {
  if (row.kind !== "weapon") return 75;
  if (/sniper|machine gun|lmg/i.test(row.category)) return 1600;
  return /handgun|sidearm|pistol/i.test(row.category) ? 450 : 900;
}
const roundCode = (pack, key) => `${pack}-${slug(key)}`;
function makeItem(book, pack, row, itemId) {
  const weight = row.weight ?? 0.25;
  const cost = row.cost == null ? fallbackPrice(row) : book === "Titan Effect" ? row.cost * 0.4 : row.cost;
  const estimate = [...new Set([...(row.estimated ?? []), ...(!Object.hasOwn(row,"weight") ? ["weight"] : []),
    ...(!Object.hasOwn(row,"cost") ? ["cost"] : [])])];
  const desc = describeBookItem(row);
  return {_id:itemId, name:row.name, type:row.kind, img:image(row), system:{description:desc, weight, price:cost, quantity:1, source:book},
    effects:[], flags:{[combat]:{bookGear:{pack, page:row.page, estimated:estimate, ...(row.railPoints ? {rails:row.railPoints} : {})}},
      [inventory]:{item:{bulk:{value:String(row.sourceBulk ?? (weight < 0.1 ? 0 : weight < 5 ? "L" : Math.ceil(weight/10)))}}},
      [money]:{purchaseTier:tier(cost)}}, ownership:{default:0}, folder:null, sort:0};
}
function change(key, value, type = "add") {
  return {key,value,type,phase:"initial",priority:null};
}
function effect(doc, row, definition, suffix) {
  return {_id:id(doc._id + suffix), type:"base", name:definition.name || row.name, img:doc.img,
    transfer:!!definition.transfer, disabled:false, showIcon:2,
    duration:definition.duration ?? {}, statuses:definition.statuses ?? [],
    system:{changes:definition.changes ?? []}, flags:{...definition.flags,
      ...(row.kind === "attachment" && {[combat]:{attachmentEffectSource:{}, ...definition.flags?.[combat]}})}};
}
function action(name, resourcesUsed, extra = {}) {
  return {name,type:"trait",dice:1,resourcesUsed,override:"",modifier:"",macroActor:"default",...extra};
}
function weapon(doc, row, references) {
  const isGrenade = row.kind === "grenade";
  const thrown = isGrenade || row.thrown;
  const rof = row.rof ?? 1;
  const range = /^\d+\/\d+\/\d+$/.test(row.range ?? "") ? row.range : "";
  const shots = thrown && !row.shots ? 1 : row.shots ?? 0;
  const ammoNames = references.map(({code,name}) => ({code,name}));
  const trait = row.melee ? "Fighting" : thrown ? "Athletics" : "Shooting";
  const additional = {};
  if (row.burst) additional.burst = action("Three-Round Burst",3,{modifier:"+1"});
  if (rof > 1 && !row.melee && !thrown) additional.single = action("Single Shot",1);
  if (row.extraActions) Object.assign(additional,row.extraActions);
  const damage = formula(row.shotgun ? "3d6" : row.damage);
  Object.assign(doc.system, {category:row.category ?? (isGrenade ? "Grenades & Explosives" : "Weapons"),
    range, damage, rof, shots, currentShots:thrown ? shots : 0, ap:row.ap ?? 0, isHeavyWeapon:!!row.heavy,
    minStr:/^d\d+$/.test(row.minStr ?? "") ? row.minStr : "",
    reloadType:thrown ? "self" : row.singleReload ? "single" : shots ? "magazine" : "none", ammo:ammoNames[0]?.name ?? "",
    rangeType:row.mixed ? 2 : row.melee ? 0 : 1, notes:itemText(row.notes),
    actions:{trait,traitMod:row.shotgun ? "+2" : "",additional}});
  doc.type = "weapon";
  const options = doc.flags[combat].equipment = {};
  if (ammoNames.length) options.ammunition = ammoNames;
  if (thrown) options.disableAmmo = true;
  if (row.shotgun) options.shotgun = true;
  if (row.snapfire) (doc.flags[effects] ??= {}).tags = [...(doc.flags[effects]?.tags ?? []),"snapfire"];
  if (row.suppression === false) options.suppressiveFire = false;
  const damageTag = /laser/i.test(row.name) ? "laser" : !thrown && !row.melee &&
    !/flam|plasma|disintegrator|antimatter|blaster|stun|gyrojet/i.test(row.name) ? "ballistic" : "";
  if (damageTag) (doc.flags[effects] ??= {}).tags = [...new Set([...(doc.flags[effects]?.tags ?? []), damageTag])];
  if (row.shape) addTemplate(doc,row,damage);
}
function addTemplate(doc,row,damage) {
  doc.system.templates = {[row.shape]:true};
  const behaviors = [];
  const add = (type,triggers,system,extras={}) => behaviors.push({type,triggers,system,id:id(doc._id+type),enabled:true,target:"all",...extras});
  if (damage && !row.smoke) add("rollDamage",["onPlace"],{formula:damage,ap:row.ap ?? 0,isHeavyWeapon:!!row.heavy,
    flags:row.damageFlags ?? [],flavor:doc.name,rollMode:"publicroll"}, row.templateTarget ?? {});
  if (row.smoke) add("adjustDarkness",["whileWithin"],{mode:0,modifier:1});
  if (row.templateRequest) add("requestRoll",["onPlace"],{request:row.templateRequest},row.templateTarget ?? {});
  if (row.templateEffect) add("addEffect",["onPlace"],{effectUuid:row.templateEffect,removeOnExit:false});
  doc.flags[templates] = {automation:{version:1,enabled:true,shapes:[row.shape],
    expiration:{enabled:true,amount:row.duration ?? 1,unit:"rounds"},behaviors}};
}
function foamTemplate(doc, append, pack) {
  const tag = "sbe.restrict";
  const guard = change(tag, {traits:["agility","strength"], linkedAttributes:["agility","strength"]}, "override");
  const restriction = {signature:JSON.stringify([tag, guard.type, String(guard.value), guard.phase, guard.priority]),
    predicate:{op:"not", child:{op:"flag", source:"roll", flag:"foam-escape"}}};
  const penalty = ["agility", "strength"].map(trait => change(`system.stats.globalMods.${trait}`, -2));
  const ordinary = append({kind:"effect",name:"Foam · Snared",page:50,weight:0,cost:0,
    notes:"Pace and Agility- or Strength-linked checks suffer −2. On subsequent turns, try Agility or Strength at −2. An ally can attempt Strength at −2. Tag the escape roll foam-escape and enter its penalty. After three rounds the foam hardens and prevents further attempts.",
    effects:[{changes:[change("system.pace.ground",-2),...penalty],flags:{[effects]:{conditions:[
      null,...penalty.map(entry => ({signature:JSON.stringify([entry.key, entry.type, String(entry.value), entry.phase, entry.priority]),
        predicate:{op:"not",child:{op:"flag",source:"roll",flag:"foam-escape"}}}))
    ]}}}]} );
  const held = append({kind:"effect",name:"Foam · Immobilised",page:50,weight:0,cost:0,
    notes:"The victim cannot move or use Agility- or Strength-linked skills. On subsequent turns, try Agility or Strength at −4. An ally can attempt Strength at −2. Tag the escape roll foam-escape and enter its penalty. After three rounds the foam hardens and prevents further attempts.",
    effects:[{changes:[guard], flags:{[effects]:{conditions:[restriction]}, "swade-modern-arms":{foamImmobilised:true}}}]} );
  const apply = source => ({id:id(doc._id+source._id),type:"addEffect",triggers:["onPlace"],enabled:true,target:"all",
    system:{effectUuid:`Compendium.swade-modern-arms.${pack}.Item.${source._id}`, removeOnExit:false}});
  const automation = doc.flags[templates].automation;
  automation.expiration = {enabled:true,removeOnPlacement:true};
  automation.behaviors.push(apply(ordinary));
  automation.raises = [{id:"foam-raise",level:1,mode:"replace",changes:[apply(held)]}];
}
function ammo(doc, row, pack) {
  const code = roundCode(pack,row.calibre ?? row.name);
  const count = row.capacity ?? 1;
  const subtype = row.kind === "charge" ? "charge" : row.capacity ? "magazine" : "loose";
  doc.type = combat + ".ammunition";
  Object.assign(doc.system,{ammoCode:code,subtype,quantity:row.quantity ?? 1,destroyWhenEmpty:row.destroyWhenEmpty ?? true});
  if (subtype !== "loose") doc.system.charges = {hasCharges:true,charges:[{id:"book0001",name:row.chargeLabel ?? "Rounds",value:count,max:count,
    rechargeType:"finite"}]};
  if (row.bulkPer) doc.flags[inventory].item.bulk.per = row.bulkPer;
  const supply = {kind:subtype === "charge" ? "pack" : "ammo",code,...row.supply};
  if (row.damageOverride) supply.damageOverride = formula(row.damageOverride);
  doc.flags[combat].supply = supply;
  return {code,name:doc.name};
}
function automaticAmmo(book,row) {
  // Source books with exposure-based ranges or no listed package weight use
  // game-balanced ammunition estimates. No physical firearm data is inferred.
  const count = row.shots ?? 0;
  if (!count || row.thrown || row.kind !== "weapon") return [];
  const shotgun = row.shotgun || /Shotguns/i.test(row.category);
  const key = row.calibre ?? (shotgun ? "Shotgun" : row.ammo ?? row.name);
  const capacity = row.singleReload ? null : count;
  const weight = shotgun ? 0.1 : count >= 100 ? 2 : count >= 20 ? 1 : 0.5;
  const standard = {kind:"ammo",name:capacity ? `${key} Magazine (${count})` : key,capacity,
    calibre:key,weight,cost:Math.max(5,count),estimated:["weight","cost"],page:row.page};
  if (standard.name === "Shotgun") {
    Object.assign(standard, {key:"ammo:Shotgun", name:"12-Gauge Buckshot"});
  }
  if (book === "SciFi Companion") {
    const observed = {
      "Disintegrators":[1,20,"Disintegrator Pack"], "Flak Guns":[1,40,"Flak Ball",true],
      "Flechette Weapons":[0.5,30,"Flechette Pack"], "Lasers":[count === 800 ? 4 : count === 50 ? 0.25 : 0.5,
        count === 800 ? 50 : 20, `Laser Energy Pack (${count})`]
    }[row.category];
    if (observed) {
      const [weight,cost,name,loose] = observed;
      return [{...standard,name,calibre:name,weight,cost,capacity:loose ? null : count,estimated:[]}];
    }
    if (row.category === "Flame Weapons") {
      const name = row.name === "Hand Flamer" ? "Hand Flamer Fuel Pod" : "Heavy Flamer Fuel Pod";
      return [{...standard,name,calibre:name,weight:count === 10 ? 1 : 3,cost:count === 10 ? 40 : 60,
        estimated:[],supply:{flags:["fire","incendiary"]}}];
    }
    if (row.category === "Gyrojet Weapons") return [
      ["Rocket","3d6",0],["Armor Piercing","2d6",10],["Heat Seeker","3d6",0],
      ...(count > 10 ? [["Boomer","5d6",0]] : [])
    ].map(([variant,damageOverride,ap]) => ({...standard,name:`Gyrojet ${variant} (${count})`,
      damageOverride,weight:count > 10 ? 3 : 0.5,cost:(count > 10 ? 180 : 40)*(variant === "Boomer" ? 2 : 1),
      supply:{ap,heavy:variant !== "Heat Seeker",flags:["gyrojet",slug(variant)],
        ...(variant === "Boomer" && {damageNote:"Resolve with a Large Blast Template. Minimum arming range is 20."})},estimated:[]}));
  }
  if (book === "Savage Ghost Ops Second Strike") {
    const stats = {"4.46":[4,5],"9mm":[3,4],".40":[4,5],".45":[4,5],"5.45":[5,6],"5.56":[5,6],
      "7.62":[6,7],".300":[7,8],"6.8":[6,7],".338":[8,9],".50":[10,12],"12g":[7,5]};
    return key.split("/").flatMap(calibre => {
      const [base,ap] = stats[calibre];
      const name = `${calibre} (${count})`;
      return [{...standard,name:`Standard Magazine · ${name}`,calibre,damageOverride:`2d6${base>4 ? "+"+(base-4) : ""}`,
        points:`Printed damage ${base}`,estimated:[...standard.estimated,"SWADE damage formula"]},
        {...standard,name:`AP Magazine · ${name}`,calibre,damageOverride:`2d6${ap>4 ? "+"+(ap-4) : ""}`,
          supply:{ap:2,flags:["armor-piercing"]},points:`Printed AP damage ${ap}`,estimated:[...standard.estimated,"SWADE damage formula and AP"]}];
    });
  }
  if (book === "Titan Effect" && shotgun) return [standard,{...standard,name:`Shotgun Slugs (${count})`,
    damageOverride:"2d10",supply:{attack:-2,flags:["slug"]}}];
  if (book === "Titan Effect" && !row.singleReload && !row.noAP) return [standard,{...standard,name:`${key} AP Magazine (${count})`,
    supply:{ap:2,flags:["armor-piercing"],damageNote:"Against an unarmored target, subtract 1 damage."}}];
  return [standard];
}

function buildBook(book, pack, rows = [...(weapons[book] ?? []), ...(extraGear[book] ?? [])]) {
  const byKey = new Map();
  const records = new Map();
  const append = row => {
    const key = row.key ?? `${row.kind}:${row.name}`;
    if (byKey.has(key)) return byKey.get(key);
    const doc = makeItem(book,pack,row,id(pack+":"+key));
    if (row.dimensions) {
      const [width, height] = row.dimensions;
      Object.assign(doc.flags[inventory].item, {width, height, fillImage:true});
    }
    byKey.set(key,doc);
    records.set(doc._id,doc);
    if (row.kind === "ammo" || row.kind === "charge") doc.ammoRef = ammo(doc,row,pack);
    if (row.kind === "armor" || row.kind === "shield") Object.assign(doc.system,{
      armor:row.armor ?? 0, isHeavyArmor:!!row.heavy, minStr:row.minStr ?? "",
      ...(row.coverage && {locations:{head:row.coverage.includes("h"),torso:row.coverage.includes("t"),
        arms:row.coverage.includes("a"),legs:row.coverage.includes("l")}}),
      ...(row.kind === "shield" && {parry:row.parry ?? 0,cover:row.cover ?? 0})
    });
    if (row.kind === "attachment") {
      doc.type = combat + ".attachment";
      doc.flags[combat].attachment = {slot:row.slot,...row.attachment};
      if (row.chassisMod) doc.flags[combat].chassisMod = row.chassisMod;
      if (row.startOff) doc.flags[combat].attachmentOff = true;
    }
    if (row.kind === "effect") doc.type = effects + ".effect";
    for (const [i,def] of (row.effects ?? []).entries()) doc.effects.push(effect(doc,row,def,i));
    if (row.flags?.length) doc.flags[effects] = {...doc.flags[effects],tags:row.flags};
    if (row.toggle && doc.effects[0]) doc.flags[combat].gearToggle = {enabled:true,behaviors:[
      {id:"booktoggle",type:"effect",uuid:".ActiveEffect."+doc.effects[0]._id,recipient:"source"}]};
    if (row.kind === "usable") {
      doc.type = "consumable";
      const capacity = row.capacity ?? 1;
      Object.assign(doc.system,{subtype:"regular",destroyOnEmpty:true,messageOnUse:true,
        charges:{hasCharges:true,charges:[{id:"bookuse1",name:"Use",value:capacity,max:capacity,rechargeType:"finite"}]}});
      if (row.use || row.notes) {
        let behavior = row.use ?? {type:"note",note:itemText(row.notes)};
        if (behavior.effectSource?.length) {
          const name = behavior.effectSource[0].name;
          const linked = append({kind:"effect",name:name+" Effect",page:row.page,weight:0,cost:0,notes:row.notes,effects:behavior.effectSource});
          const {effectSource,...config} = behavior;
          behavior = {...config,effectUuid:`Compendium.swade-modern-arms.${pack}.Item.${linked._id}`};
        }
        doc.flags[usables] = {uses:{bookuse1:{bookeffect:behavior}}};
      }
    }
    return doc;
  };
  for (const row of rows) append(row);
  for (const row of rows) {
    const doc = append(row);
    if (row.chassis) {
      const battery = byKey.get("charge:" + row.charge);
      const {_id, ammoRef, ownership, ...itemData} = structuredClone(battery);
      const profile = supplyProfile({...battery, getFlag: (scope, key) => battery.flags[scope]?.[key]});
      doc.flags[combat].chassis = row.chassis;
      doc.flags[combat].equipment = {powered:true, poweredActions:[], packs:[ammoRef], pack:{
        id:id(doc._id + ":battery"), profile, charge:profile.capacity, itemData:applyBookSounds(itemData), burned:false,
        expiresAt:null, remainingDuration:null
      }};
      doc.flags[inventory].equippedWeight = 0;
      doc.flags[inventory].item.bulk.equipped = 0;
      doc.flags[inventory].item.weightlessMounted = true;
      if (row.example) {
        const fitted = row.installed.reduce((weight, key) => weight + byKey.get(key).system.weight, 0);
        doc.system.weight = row.weight - fitted;
        doc.flags[inventory].item.bulk.value = String(Math.ceil(doc.system.weight / 10));
        Object.assign(doc.flags[combat].bookGear, {example:true, fittedWeight:row.weight});
      }
    }
    if (row.kind === "weapon" || row.kind === "grenade") {
      const refs = row.ammoKeys ? row.ammoKeys.map(key => {
        const source = byKey.get(key);
        if (!source?.ammoRef) throw new Error(`${book} · ${row.name} · missing ammunition ${key}`);
        return source.ammoRef;
      }) : automaticAmmo(book,row).map(supply => append(supply).ammoRef);
      weapon(doc,row,refs);
      if (row.foam) foamTemplate(doc, append, pack);
      if (refs.length && !row.thrown && !row.ammoKeys && /pistol|sidearm|handgun|rifle|machine|carbine|smg/i.test(row.category ?? "")
        && ["modern-ops","ghost-ops","ghost-ops-second-strike","titan-effect"].includes(pack)
        && !/tranquilizer/i.test(row.name)) {
        doc.flags[combat].equipment.ammunition.push({name:"Modified Rounds",code:roundCode("agents-of-oblivion","Modified Rounds")});
      }
      if (row.power) {
        const source = byKey.get("charge:Kinetic Power Pack");
        const {code,name} = source.ammoRef;
        const {_id,ammoRef,ownership,...itemData} = structuredClone(source);
        const profile = supplyProfile({...source,getFlag: (scope,key) => source.flags[scope]?.[key]});
        const rule = (trigger, behaviors) => ({id: id(doc._id+trigger), name: row.name, trigger,
          automatic:true, mode:"spend", cost:0, pack:code, burnout:trigger === "attack",
          behaviors:behaviors.map((behavior,index) => ({id:id(doc._id+trigger+index),...behavior}))});
        Object.assign(doc.flags[combat].equipment,{powered:true,requiresPower:!!row.power.required,
          packs:[{code,name}], poweredActions:[rule("attack",[]),rule("damage",row.power.behaviors)],
          pack:{id:id(doc._id+"starter-pack"),profile,charge:profile.capacity,itemData,burned:false,
            expiresAt:null,remainingDuration:null,hitSpends:[],chargeEvents:[]}});
      }
    }
    let initial = row.installed ?? [];
    if (!row.installed && row.kind === "weapon") {
      initial = [/\bscope\b/i.test(row.notes ?? "") && "attachment:Scope", /\bBipod\b/i.test(row.notes ?? "") && "attachment:Bipod",
        /\bSuppressed\b/i.test(row.notes ?? "") && pack === "modern-ops" && "attachment:Suppressor"]
        .filter(key => key && byKey.has(key));
      if (row.recoil) initial.push("attachment:Integral Laser Stabilizer");
      if (row.extended) {
        const name = `${row.name} Extended Magazine`;
        append({kind:"attachment",name,slot:"magazine",weight:0.5,cost:250,points:"1 EP",
          page:row.page,attachment:{stats:{shots:row.extended}}});
      }
    }
    if (initial.length) {
      doc.flags[combat].bookGear.installed = initial.map(key => {
        const source = byKey.get(key);
        if (!source) throw new Error(`${book} · missing installed attachment ${key}`);
        return `Compendium.swade-modern-arms.${pack}.Item.${source._id}`;
      });
    }
  }
  return [...records.values()].map(({ammoRef,...doc}) => doc);
}

const categories = ["Equipment", "Armour", "Weapons", "Ammunition", "Attachments", "Consumables", "Various"];
const categoryOf = type => ({gear:"Equipment", armor:"Armour", shield:"Armour", weapon:"Weapons", consumable:"Consumables",
  [combat + ".ammunition"]:"Ammunition", [combat + ".attachment"]:"Attachments"})[type] ?? "Various";

async function writePack(pack, docs, macro = false, append = false) {
  applyPackArtwork(docs);
  if (!macro) docs.forEach(doc => applyBookSounds(applyCinematicFittings(doc)));
  const root = process.argv[3] ? pathToFileURL(process.argv[3] + "/") : new URL("../packs/", import.meta.url);
  const path = fileURLToPath(new URL(`${pack}/`, root));
  const category = doc => doc.flags?.[combat]?.bookGear?.example ? "Example Suits" : categoryOf(doc.type);
  const usedCategories = pack === "power-armour" ? [...new Set(docs.map(category))] : categories;
  const folders = new Map(usedCategories.map(name => [name, {_id:id(`${pack}:folder:${name}`), name, type:"Item", sorting:"a"}]));
  await mkdir(path,{recursive:true});
  const db = new ClassicLevel(path,{valueEncoding:"json"});
  try {
    await db.open();
    if (!append) await db.clear();
    const operations = macro ? docs.map(doc => ({type:"put",key:"!macros!"+doc._id,value:doc})) : docs.flatMap(doc => [
      {type:"put",key:"!items!"+doc._id,value:{...doc,folder:folders.get(category(doc))._id,effects:doc.effects.map(entry=>entry._id)}},
      ...doc.effects.map(entry=>({type:"put",key:`!items.effects!${doc._id}.${entry._id}`,value:entry}))
    ]);
    if (!macro) operations.push(...[...folders.values()].map(folder => ({type:"put",key:"!folders!"+folder._id,value:folder})));
    await db.batch(operations);
    await db.compactRange("!","~");
    console.log(pack,docs.length);
  } finally {await db.close();}
}

const [, , , , requestedPack] = process.argv;
if (requestedPack && requestedPack !== "power-armour") throw new Error("Unknown standalone build target " + requestedPack);
if (!requestedPack && !process.argv[3]) {
  const manifest = JSON.parse(await readFile(new URL("../module.json", import.meta.url), "utf8"));
  if (manifest.packs.some(pack => pack.name === "modern-arms"))
    throw new Error("Pass a separate output directory to rebuild the source-book packs.");
}
await writePack("power-armour", buildBook("Sci-Fi Gear Toolkit", "power-armour", powerArmourRows));
if (!requestedPack) {
  for (const [book,pack] of Object.entries(books)) await writePack(pack,buildBook(book,pack));
  await writePack("book-gear-macros", [{
  _id:"bcGearStimpack01", name:"Stimpack Recovery", type:"script", scope:"global", img:icons.medicine, ownership:{default:1},
  command:`const patient = scope.targetActor ?? actor;
if (!patient?.isOwner || !patient.system.wounds) return;
const wounds = Number(patient.system.wounds.value);
if (Number.isFinite(wounds) && wounds > 0) await patient.update({"system.wounds.value": wounds - 1});`
  }], true);
}
await writePack("book-gear-macros", powerArmourMacros, true, true);

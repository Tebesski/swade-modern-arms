import {MOD_SLOT} from "../../../swade-better-combat/scripts/chassis.mjs";

const hour = 3600;
const tech = "icons/commodities/tech/";
const device = "icons/tools/tech/badge-communicator.webp";
const batteryName = "Power Armour Battery";
const standardBattery = {duration: 72 * hour, recharge: 6 * hour};
const combatId = "swade-better-combat";
const change = (key, value, type = "add") => ({key, value, type, phase: "initial", priority: null});
const tagged = (...flags) => ({attachment: {flags}});
const attachment = name => "attachment:" + name;
const weapon = name => "weapon:" + name;
const effectsId = "swade-better-effects";
const flag = (source, value) => ({op: "flag", source, flag: value});
const any = (...children) => ({op: "any", children});
const all = (...children) => ({op: "all", children});
const not = child => ({op: "not", child});
const sensors = any(flag("target", "electronic-sensor"), flag("roll", "electronic-sensor"), flag("opposed", "electronic-sensor"));
const people = any(flag("target", "visual-observer"), flag("roll", "visual-observer"), flag("opposed", "visual-observer"));
const conditions = (entry, predicate) => ({changes: [entry], flags: {[effectsId]: {conditions: [{
  signature: JSON.stringify([entry.key, entry.type, String(entry.value), entry.phase, entry.priority]), predicate
}]}}});
const macroPack = "Compendium.swade-modern-arms.book-gear-macros.Macro.";
const actionIds = {horizontal: "powerArmourJumpH", vertical: "powerArmourJumpV", flechette: "powerArmourBlast", autodoc: "powerArmourMedic"};
const macroAction = (name, key) => ({name, type: "macro", uuid: macroPack + actionIds[key], resourcesUsed: 0, macroActor: "self"});

export const powerArmourMacros = Object.entries({
  horizontal: "Jump Rockets · Horizontal", vertical: "Jump Rockets · Vertical", flechette: "Fire Flechette Packs",
  autodoc: "Autodoc · Treatment"
}).map(([action, name]) => ({
  _id: actionIds[action], name, type: "script", scope: "global", img: device, ownership: {default: 1},
  command: `const {runPowerArmourAction} = await import("/modules/swade-modern-arms/scripts/power-armour.mjs");\nreturn runPowerArmourAction(${JSON.stringify(action)}, scope.item, actor);`
}));

function chassis(name, armor, weight, cost, spaces, color, dimensions) {
  return {
    kind: "armor", name: name + " Power Armour", page: 52, armor, weight, cost, coverage: "htal", dimensions,
    icon: `icons/equipment/chest/tech-${color}.webp`,
    chassis: {spaces, battery: standardBattery}, charge: batteryName,
    flags: ["power-armor", "sealed", "sealed-breathing"],
    notes: `A sealed full-body chassis with an oxygen supply, helmet audio and video, and a five-mile comm unit. It has ${spaces} modification spaces. Its rechargeable battery lasts 72 in-game hours and takes six hours to recharge at a charging station. The worn suit contributes zero carried Weight and Bulk. Its full mass still matters on weak floors, ice, and similar surfaces. When the battery expires, the shell still provides armour and powered systems stop working.`
  };
}

function modification(name, group, cost, weight, notes, options = {}) {
  const {spaces = 1, limit = 1, passive = false, changes, battery, skill, fitSeconds, sharedActions, icon = device, ...extra} = options;
  return {kind: "attachment", name, page: 52, cost, weight, icon, dimensions: [weight >= 5 ? 2 : 1, 1], slot: MOD_SLOT,
    chassisMod: {group, ...(limit !== null && {limit}), requiresPower: !passive, ...(battery && {battery}),
      ...(fitSeconds && {fitSeconds}), ...(sharedActions && {sharedActions})},
    notes: `${notes} Uses ${spaces} modification ${spaces === 1 ? "space" : "spaces"}.`,
    ...extra, attachment: {...extra.attachment, space: spaces},
    ...(changes && {effects: [{changes}]}),
    ...(skill && {effects: [{changes: [change(`@Skill{${skill.name}}[system.die.modifier]`, skill.value)],
      flags: {[combatId]: {attachmentEffectSource: {skill: {name: skill.name, swid: skill.name.toLowerCase()}}}}}]})};
}

function jets(environment, movement) {
  return modification(`Propulsion Jets (${environment})`, "propulsion-jets", 80000, 8,
    `Move at Pace 6 in ${environment.toLowerCase()} using the suit’s propulsion system. Switch the jets on in that environment and off when leaving it. A suit can fit only one version.`,
    {changes: [change(`system.pace.${movement}`, 6, "upgrade")], attachment: {toggleable: true}, startOff: true,
      icon: tech + "frame-armor-steel.webp"});
}

const chassisRows = [
  chassis("Light", 10, 100, 300000, 3, "green", [3, 3]),
  chassis("Medium", 12, 150, 500000, 5, "blue", [3, 4]),
  chassis("Heavy", 14, 220, 800000, 8, "red", [4, 4])
];

function example(name, size, weight, cost, description, mods = [], mountedWeapon, fittedArmor) {
  const base = chassisRows[size];
  const installed = mods.map(attachment);
  if (mountedWeapon) installed.push(weapon(mountedWeapon));
  const chassisNotes = mods.includes("Enhanced Power Unit")
    ? base.notes.replace("72 in-game hours and takes six hours", "144 in-game hours and takes ten hours") : base.notes;
  const notes = [description, `Fitted weight ${weight}. Fitted Armour +${fittedArmor ?? base.armor}.`,
    mods.length ? `Included: ${mods.join(", ")}${mountedWeapon ? ` with ${mountedWeapon}` : ""}.` : "",
    chassisNotes].filter(Boolean).join(" ");
  return {...base, name, weight, cost, notes, installed, example: true};
}

const examples = [
  example("Cargo Lifter", 0, 120, 820000, "A logistics exoskeleton for moving supplies and ammunition.",
    ["Improved Arm Servos", "Mule Pack"]),
  example("Nightwalker", 1, 163, 749000, "A low-signature sentry suit built for night operations.",
    ["Enhanced Comm-Unit", "Enhanced Sensors", "Ultrasonics", "Weapon Mount"], "Flechette MG"),
  example("Riot Armour", 0, 110, 395000, "A crowd-control suit with a shoulder mount for restraining targets.",
    ["Enhanced Sensors", "Weapon Mount"], "Foam Gun"),
  example("Porcupine", 1, 175, 620000, "A close-range suit built to jump into a group and discharge its perimeter packs.",
    [...Array(4).fill("Flechette Pack"), "Jump Rockets"]),
  example("Infantry Assault Suit", 2, 272, 1635000, "A shock-troop suit equipped for sustained assaults.",
    ["Arm Servos", "Armour Panels", "Armour Panels", "Autodoc", "Enhanced Power Unit", "Targeting Computer", "Weapon Mount"], "Minigun", 16),
  example("Marine Space Boarding Armour", 1, 180, 780000, "A vacuum-sealed boarding suit built for ship hulls and spaces between ships.",
    ["Magnetic Grapples", "Propulsion Jets (Space)", "Self Sealing", "Weapon Mount"], "Laser Cannon"),
  example("Scout Armour", 0, 104, 850000, "A reconnaissance suit that conceals the wearer from both visual and electronic observation.",
    ["Chameleon Circuitry", "Enhanced Sensors", "Stealth Circuits"]),
  example("Longstride", 0, 110, 600000, "An agile suit designed for medics moving quickly through a battlefield.",
    ["Jump Rockets", "Leg Servos"]),
  example("Cleanser", 1, 129, 580000, "A medium suit intended for urban operations and room clearance.")
];

function shoulderWeapon(name, weight, cost, range, damage, shots, ammo, options = {}) {
  return {kind: "weapon", name, weight, cost, page: 52, range, damage, shots, category: "Power Armour Weapons",
    notes: "Fits a Power Armour shoulder mount.", ammoKeys: ["ammo:" + ammo], dimensions: [3, 1], ...options};
}

function magazine(name, capacity, weight, cost, notes) {
  return {kind: "ammo", name, capacity, weight, cost, notes, page: 52, dimensions: [2, 1],
    estimated: ["spare ammunition weight and price"]};
}

const weapons = [
  shoulderWeapon("Flechette MG", 6, 64000, "40/80/160", "2d8+1", 300, "Flechette MG Magazine",
    {rof: 4, ap: 4, notes: "A low-signature electromagnetic launcher for shoulder-mounted use."}),
  shoulderWeapon("Foam Gun", 8, 35000, "15/30/60", "", 10, "Foam Gun Canister", {
    shape: "medium", foam: true, suppression: false, notes: "On a successful hit, place a Medium Burst Template. Foam restrains targets in the area. Choose the raised template variant if the attack scored a raise."
  }),
  shoulderWeapon("Minigun", 15, 50000, "30/60/120", "2d8", 200, "Minigun Feed Pack", {rof: 6, ap: 2}),
  shoulderWeapon("Laser Cannon", 14, 150000, "50/100/200", "3d8", 30, "Laser Cannon Cell", {ap: 6}),
  magazine("Flechette MG Magazine", 300, 3, 120, "A 300-shot magazine for the shoulder-mounted Flechette MG."),
  magazine("Foam Gun Canister", 10, 2, 100, "A pressurised canister with 10 loads of restraining foam."),
  magazine("Minigun Feed Pack", 200, 5, 180, "An ammunition pack holding 200 rounds."),
  magazine("Laser Cannon Cell", 30, 2, 120, "A 30-shot cell for the shoulder-mounted Laser Cannon.")
];

export const powerArmourRows = [
  ...chassisRows, ...examples, ...weapons,
  {kind: "charge", name: batteryName, page: 49, capacity: 1, chargeLabel: "Runtime", weight: 0, sourceBulk: 0, cost: 0, dimensions: [1, 1],
    destroyWhenEmpty: false, supply: {durationHours: 72, expendable: false}, estimated: ["separate battery price and weight included with the chassis"],
    notes: "A reusable battery supplied with the suit. Install it through Manage charges. Its stock runtime is 72 in-game hours. The Enhanced Power Unit extends the runtime to 144 hours."},
  modification("Arm Servos", "arm-servos", 250000, 5, "Increases the wearer’s Strength by one die step. Shares a fitting with Improved Arm Servos.",
    {changes: [change("system.attributes.strength.die.sides", 2)], icon: tech + "plating-metal-armor-piston.webp"}),
  modification("Improved Arm Servos", "arm-servos", 500000, 10,
    "Increases the wearer’s Strength by two die steps. Shares a fitting with Arm Servos.",
    {spaces: 2, changes: [change("system.attributes.strength.die.sides", 4)], icon: tech + "plating-metal-armor-piston-tech-red.webp"}),
  modification("Armour Panels", "armor-panel", 25000, 10, "Each fitted panel adds +1 Armour across the suit. Fit as many as the chassis can hold.",
    {limit: null, passive: true, icon: tech + "plating-metal-armor-tech-steel-blue.webp"}),
  modification("Autodoc", "autodoc", 125000, 4,
    "Adds +2 to rolls to recover from Shaken. Taking a Wound starts a 10-minute treatment. The Autodoc rolls its d8 Healing automatically when in-game time reaches the deadline. Use Autodoc · Treatment to finish a due treatment manually.",
    {changes: [change("system.attributes.spirit.unShakeBonus", 2)], attachment: {flags: ["autodoc"],
      actions: {treat: macroAction("Autodoc · Treatment", "autodoc")}},
      icon: "icons/tools/medical/medkit-white-red.webp"}),
  modification("Chameleon Circuitry", "chameleon", 200000, 1,
    "Adds +4 to Stealth against people. Better Effects recognises a visual-observer flag on the observer or roll.",
    {...tagged("chameleon", "visual-camouflage"), effects: [
      conditions(change("@Skill{Stealth}[system.die.modifier]", 4),
        all(people, not(any(flag("target", "electronic-sensor"), flag("roll", "electronic-sensor"))),
          any(not(flag("roll", "opposed-roll")), not(flag("opposed", "electronic-sensor")))))
    ]}),
  modification("Enhanced Comm-Unit", "comm-unit", 50000, 3,
    "Extends the suit’s comm range to 500 miles and adds six private channels and a scrambler.", tagged("enhanced-comms")),
  modification("Enhanced Sensors", "sensors", 50000, 1, "Adds +2 to Notice and provides 10× visual magnification.",
    {skill: {name: "Notice", value: 2}, ...tagged("enhanced-sensors")}),
  modification("Enhanced Power Unit", "power-unit", 150000, 5,
    "Extends the suited battery’s runtime to 144 in-game hours and increases recharge time to 10 hours.",
    {passive: true, battery: {duration: 144 * hour, recharge: 10 * hour}, icon: "icons/weapons/ammunition/ammunition-energy-charge.webp"}),
  modification("Flechette Pack", "flechette", 5000, 5,
    "Use Fire Flechette Packs to discharge one or more packs in one action. Each pack rolls 2d6 for everyone in a Medium Burst centred on the suit, including the wearer. Fitting replacements takes 30 in-game minutes.",
    {limit: null, fitSeconds: 30 * 60, sharedActions: true, attachment: {flags: ["flechette-pack"],
      actions: {fire: macroAction("Fire Flechette Packs", "flechette")}}, icon: "icons/weapons/thrown/grenade-tech-energy.webp"}),
  modification("Jump Rockets", "jump-rockets", 100000, 5,
    "Roll 2d6 for horizontal distance or 1d6 for vertical distance, in tabletop inches. The selected Action rolls the distance in chat.",
    {attachment: {flags: ["jump-rockets"], actions: {horizontal: macroAction("Jump Rockets · Horizontal", "horizontal"),
      vertical: macroAction("Jump Rockets · Vertical", "vertical")}}}),
  modification("Leg Servos", "leg-servos", 200000, 5,
    "Adds +2 to ground Pace and increases the running die by one step.",
    {changes: [change("system.pace.ground", 2), change("system.pace.running.die", 2)], icon: tech + "plating-metal-armor-piston.webp"}),
  modification("Magnetic Grapples", "magnetic-grapples", 10000, 2,
    "Magnetic soles let the wearer traverse metal surfaces, including ship hulls and metal walls.", tagged("magnetic-grapples")),
  modification("Mule Pack", "mule-pack", 20000, 10,
    "Reinforces the chassis to increase its carrying capacity. In SWADE and Grid Inventory, worn and powered armour increases the current Strength-based limit by 60%, including Strength gained from servos.",
    {icon: "icons/containers/boxes/crate-tech-silver.webp", ...tagged("mule-pack")}),
  jets("Space", "fly"), jets("Underwater", "swim"),
  modification("Self Sealing", "self-sealing", 30000, 5,
    "A fast-setting sealant closes suit punctures. Better Effects grants immunity when the incoming roll carries a depressurisation or decompression flag.",
    {...tagged("self-sealing"), effects: [
      conditions(change("sbe.immunity", true, "override"),
        any(flag("roll", "depressurisation"), flag("roll", "depressurization"), flag("roll", "decompression")))
    ]}),
  modification("Stealth Circuits", "stealth-circuits", 300000, 2,
    "Adds +4 to Stealth against electronic surveillance. Better Effects recognises an electronic-sensor flag on the detector or roll.",
    {...tagged("sensor-stealth"), effects: [conditions(change("@Skill{Stealth}[system.die.modifier]", 4), sensors)]}),
  modification("Targeting Computer", "targeting-computer", 200000, 2,
    "Adds +1 to Shooting. Shares a fitting with the Improved Targeting Computer.", {skill: {name: "Shooting", value: 1}}),
  modification("Improved Targeting Computer", "targeting-computer", 350000, 4,
    "Adds +2 to Shooting. Shares a fitting with the standard Targeting Computer.", {spaces: 2, skill: {name: "Shooting", value: 2}}),
  modification("Ultrasonics", "ultrasonics", 75000, 2,
    "Uses ultrasound to build a view of nearby surroundings. When switched on, the wearer ignores illumination penalties.",
    {attachment: {toggleable: true, flags: ["ultrasonics"]}, changes: [
      change("token.flags.swade-better-effects.senseRule",
        {enabled: true, visionMode: "darkvision", detectionModes: {basicSight: {enabled: true}}}, "override")
    ], icon: tech + "antenna-powered-purple.webp"}),
  modification("Weapon Mount", "weapon-mount", 10000, 1,
    "Adds one shoulder weapon slot. Fit a maximum of two mounts per suit. The mounted weapon is readied while the armour is worn and powered.",
    {spaces: 2, limit: 2, icon: tech + "frame-armor-steel.webp"})
];

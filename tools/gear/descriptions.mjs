const gearUses = [
  [/binocular/, "Observe distant people, objects, and terrain."],
  [/audio\/video bug|video bug/, "Record activity at a location from a concealed device."],
  [/audio bug|laser microphone|micro recorder/, "Monitor or record conversations during surveillance."],
  [/camera/, "Capture still images for reconnaissance or evidence."],
  [/map chip|map in a box|qb sleeve/, "Carry reference maps for planning and navigation."],
  [/radio|commlink|comlink|comms|communicator/, "Communicate with other team members in the field."],
  [/compass|gps nav/, "Determine direction and navigate during field operations."],
  [/tracker|beacon|locator|tac-flag/, "Locate or mark a person, object, or position in the field."],
  [/watch/, "Keep time and coordinate scheduled operations."],
  [/phone|hardtab|laptop|cyber deck/, "A portable computer or communications device for field work."],
  [/detector|scanner|detection upgrade/, "Inspect the surroundings for the material, signal, or evidence the device is designed to detect."],
  [/range finder/, "Estimate distance to a position or target."],
  [/scuba/, "A mask, regulator, and air cylinder for breathing underwater."],
  [/hazmat|e-suit/, "A sealed suit that isolates the wearer from airborne contaminants."],
  [/gas mask|rebreather/, "Filters or recirculates air so the wearer can breathe in a contaminated atmosphere."],
  [/water purification/, "Filters unsafe water for drinking in the field."],
  [/canteen|camalbak/, "Carry drinking water on an operation."],
  [/poncho|cold weather/, "Wear over field clothing for weather protection."],
  [/camouflage|ghillie/, "Break up the wearer’s silhouette when hiding in suitable terrain."],
  [/restraint|handcuff/, "Secure a detained character."],
  [/snake cam/, "Look around a corner or into an enclosed space through a flexible camera."],
  [/climbing|carabiner|grapple|para-chord|wall walker/, "Anchor, rig, or assist a climb as appropriate to the item."],
  [/webbing|seabag|backpack|holster|sling/, "Carry equipment where it is accessible during an operation."],
  [/lock pick|infiltration kit/, "Tools for opening locks and bypassing physical security."],
  [/hacking|key logger|tech kit/, "A field tool for accessing and inspecting electronic systems."],
  [/multi-tool|repair kit|tool kit/, "Use to perform routine field repairs and adjustments."],
  [/demolition kit|breaching kit/, "A portable set of tools for a demolitions task or a forced entry."],
  [/disguise kit/, "Makeup, prosthetics, and other materials for changing an operative’s appearance."],
  [/forgery kit/, "Tools for making false documents and identity papers. Forged papers require corresponding electronic records to pass computer checks."],
  [/sse kit/, "Collect and preserve evidence at an operational site."],
  [/survival kit/, "Carry basic tools and supplies for surviving in the field."],
  [/energy tent|energy sheet/, "Deploy for portable field shelter or cover from the elements."],
  [/credit stick|blood chit/, "Carry a payment credential or guarantee of assistance."],
  [/language (?:chip|translator)/, "Assist communication by translating supported languages."],
  [/psionic shield/, "A wearable device that protects against psionic intrusion."],
  [/grease pencil/, "Mark equipment, maps, or other surfaces in the field."],
  [/laser pointer/, "Point out an object or position to observers."],
];
const specificGear = {
  "Force Wall Generator": "Deploys a temporary barrier of solid energy.",
  "Illusionary Field Device": "Projects a false image into the surrounding area.",
  "Exoskeleton": "A wearable powered frame for moving heavy loads.",
  "3D Printer": "Fabricate replacement parts and small equipment from raw materials when a suitable design is available.",
  "Tactical Sling": "A sling that retains a long gun when the wearer switches weapons as a free action.",
  "Tactical Webbing": "A modular load-bearing rig with adjustable straps and space for up to 30 pounds of equipment.",
  "Wing Suit": "Shape-memory membranes deploy as a free action, allowing the wearer to glide.",
  "Stealth Suit": "A close-fitting combat suit with fabrics that dampen noise and reduce the wearer’s visual profile.",
  "Armored Stealth Suit": "A reinforced stealth suit with ballistic plates that protect the torso, arms, and legs.",
  "Cloaking Suit": "A suit with thermoptic camouflage that helps its wearer blend into the surroundings.",
  "Glide Suit": "A suit with deployable surfaces for controlled descents and gliding.",
  "Energy Skin": "A thin protective garment engineered to resist laser fire.",
  "Smart Suit": "A climate-controlled suit that adapts to its surroundings.",
  "Portable Energy Shield": "A portable emitter that projects an energy barrier around its bearer.",
  "The Suit": "A tailored field suit with concealed ballistic protection.",
  "Detection Upgrade": "A sensor module for the issued encrypted smartphone.",
  "Zip Ties": "A disposable restraint for securing a detainee’s wrists.",
  "Geiger Counter": "A handheld instrument that detects radiation within 15 feet.",
  "Flash Hider": "A muzzle attachment that reduces the visible flash from firing the weapon.",
  "Fast Draw Holster": "A retention holster designed to keep a sidearm accessible for a quick draw.",
  "Breakdown Upgrade": "A modification that lets the firearm be taken apart and carried in separate pieces.",
  "Weapon Gimbal": "A stabilizing mount for a weapon that helps keep it level as its operator moves.",
  "Arrow": "A quiver of twelve arrows for the compound bow.",
  "Bolt": "A quiver of twelve short bolts for the hand crossbow.",
  "12-Gauge Buckshot": "Loose 12-gauge buckshot shells. Each shell is loaded individually.",
};

const signed = n => Number(n) > 0 ? "+" + n : String(n);
const format = formula => String(formula).replace(/@str/gi, "Strength");
const shapeNames = {small:"Small Blast Template",medium:"Medium Blast Template",large:"Large Blast Template",cone:"Cone Template"};

function describeEffect(definition) {
  return (definition.changes ?? definition.system?.changes ?? []).flatMap(({key,value,type},index) => {
    if (key.endsWith(".senseRule")) {
      if (value.visionMode === "darkvision") return ["Grants darkvision while active."];
      if (value.detectionModes?.seeHeat?.enabled) return ["Grants heat detection while active."];
    }
    if (key === "token.light") return [`Projects ${value.bright ?? 0} units of bright light and ${value.dim ?? 0} units of dim light in a ${value.angle ?? 360}° arc.`];
    const skill = key.match(/^@Skill\{(.+)\}/)?.[1];
    if (skill) return [`${signed(value)} to ${skill[0].toUpperCase() + skill.slice(1)} rolls while the effect is active.`];
    const condition = definition.flags?.["swade-better-effects"]?.conditions?.[index]?.predicate;
    const against = condition?.source === "roll" ? ` against ${condition.flag} attacks` : "";
    if (key === "system.stats.toughness.armor") return [`Grants ${signed(value)} Armor${against}.`];
    if (key === "sbe.targetRoll.ap" && type === "subtract") return [`Negates up to ${value} points of AP${against}.`];
    if (key === "system.pace.ground") return [`Grants ${signed(value)} Pace.`];
    return [];
  });
}

export function itemText(text) {
  return String(text ?? "").replace(/<[^>]+>/g, " ")
    .replace(/\b(?:Modern )?SWADE conversion(?:\.|:[^.]*\.)/gi, "")
    .replace(/\b(?:Apply stance and movement restrictions at the table|Set the rating for your setting|Use the Better Combat’s Stun Charge rule|Use Better Combat’s Stun Charge rule)\./gi, "")
    .replace(/\s+/g, " ").trim()
    .replace(/^(?:[-–—]+|n\/?a|none)\.?$/i, "");
}

export function describeBookItem(row) {
  const lines = [specificGear[row.name], itemText(row.notes)].filter(Boolean);
  const say = value => { if (value) lines.push(value); };
  const {kind, attachment, supply} = row;
  if (kind === "attachment") {
    for (const [key,value] of Object.entries(attachment?.stats ?? {})) {
      const label = {armor:"Armor rating",shots:"capacity",ap:"Armor Piercing",parry:"Parry",damage:"damage",minStr:"minimum Strength"}[key] ?? key;
      say(`Sets the host’s ${label} to ${format(value)}${key === "shots" ? " rounds" : ""}.`);
    }
    if (attachment?.recoil) say(`Reduces the host’s Recoil penalty by up to ${attachment.recoil}.`);
    const bands = Object.entries(attachment?.penalties ?? {});
    if (bands.length) say(`Attack adjustments by range: ${bands.map(([band,value]) => band + " " + signed(value)).join(", ")}.`);
    if (attachment?.laser?.enabled) say("Projects a laser aiming line while switched on.");
  } else if (kind === "armor" || kind === "shield") {
    const areas = [["h","head"],["t","torso"],["a","arms"],["l","legs"]].filter(([key]) => row.coverage?.includes(key));
    if (kind === "armor") say(`Protects ${areas.length ? "the " + areas.map(([,name]) => name).join(", ") : "its configured locations"} with an Armor rating of ${row.armor ?? 0}.`);
    if (kind === "shield") say(`While equipped, this shield grants ${signed(row.parry ?? 0)} Parry and ${row.cover ?? 0} points of Cover.`);
    if (row.minStr) say(`Minimum Strength ${row.minStr}.`);
  } else if (kind === "weapon" || kind === "grenade") {
    if (row.shotgun) say("Buckshot deals 3d6, 2d6, or 1d6 damage at Short, Medium, or Long Range, with +2 to the attack.");
    else if (row.damage) say(`Base damage ${format(row.damage)}${row.ap ? `, AP ${row.ap}` : ""}${row.heavy ? ", Heavy Weapon" : ""}.`);
    else if (kind === "weapon" && row.shots) say("Load compatible ammunition to set the weapon’s damage formula.");
    if (row.range?.includes("/")) say(`Short, Medium, and Long Range ${row.range}.`);
    if (kind === "weapon" && row.shots) say(`Capacity ${row.shots}. Rate of Fire ${row.rof ?? 1}.`);
    if (row.shape) say(`Affects the area of a ${shapeNames[row.shape] ?? row.shape}.`);
    if (row.smoke) say("The smoke obscures the area while the template lasts.");
    if (row.power) {
      for (const behavior of row.power.behaviors) {
        if (behavior.type === "ap") say(`Adds ${behavior.value} AP while powered.`);
        if (behavior.type === "heavy") say("Counts as a Heavy Weapon while powered.");
        if (behavior.type === "damage" && behavior.mode === "add") say(`Adds ${format(behavior.value)} damage while powered.`);
        if (behavior.type === "damage" && behavior.mode === "step") say(`Raises the base damage die by ${behavior.value} step while powered.`);
        if (behavior.type === "damage" && behavior.mode === "raise") say(`Uses a d${behavior.value} bonus damage die on a raise while powered.`);
      }
      say("A natural 1 on the Fighting die burns out the installed power pack.");
    }
  } else if (kind === "ammo" || kind === "charge") {
    if (kind === "charge" && row.capacity) say(`Stores ${row.capacity} ${row.capacity === 1 ? "charge" : "charges"}.`);
    else if (row.capacity) say(`Holds ${row.capacity} ${row.capacity === 1 ? "round" : "rounds"}.`);
    else if (!lines.length && !row.damageOverride) say("Loose ammunition.");
    if (row.damageOverride) say(`Replaces the weapon’s damage formula with ${format(row.damageOverride)}.`);
    if (supply?.attack) say(`${signed(supply.attack)} to the attack roll.`);
    if (supply?.damage) say(`${signed(supply.damage)} to damage.`);
    if (supply?.ap) say(`${signed(supply.ap)} AP.`);
    if (supply?.rangeScale) say(`Multiplies the weapon’s range bands by ${supply.rangeScale}.`);
    if (supply?.damageDieSteps) say(`Steps the base damage die ${supply.damageDieSteps < 0 ? "down" : "up"} by ${Math.abs(supply.damageDieSteps)}.`);
    if (supply?.heavy) say("Counts as a Heavy Weapon attack.");
    for (const note of [supply?.attackNote, supply?.damageNote]) {
      if (note && !lines.some(line => line.includes(note))) say(itemText(note));
    }
  } else if (kind === "usable") {
    if (row.capacity > 1) say(`Contains ${row.capacity} doses.`);
    if (row.use?.duration) say(`The applied effect lasts ${row.use.duration} ${row.use.units}.`);
  } else if (kind === "gear") {
    if (!lines.length) say(gearUses.find(([pattern]) => pattern.test(row.name.toLowerCase()))?.[1]);
  }
  for (const definition of [...(row.effects ?? []), ...(row.use?.effectSource ?? [])]) {
    for (const line of describeEffect(definition)) say(line);
  }
  return [...new Set(lines)].join(" ");
}

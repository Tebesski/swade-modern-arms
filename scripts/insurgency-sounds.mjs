const combat = "swade-better-combat";
const templates = "swade-better-templates";
const root = "modules/swade-modern-arms/assets/sfx/insurgency/";
const sample = (family, name) => `${root}${family}/${name}.ogg`;

const families = [
  [/^(?:ak[- ]?47(?:su|m)?\b|ak[- ]?15\b)/i, "ak47"],
  [/^(?:m4(?:a1)?|c8a3|c8sfw|cqb mk18|lwrc m6a2|lmt mars-l|colt canada l119a1)$/i, "m4a1"],
  [/^m16(?:a[1-4])?$/i, "m16a4"],
  [/^(?:m249\b|fn minimi\b)/i, "m249"],
  [/^(?:m?1911(?:a1)?\b|kimber custom\b)/i, "m1911"],
  [/^(?:beretta )?(?:m9(?:a[1-4])?|92fs)\b/i, "m9"],
  [/^(?:mossberg )?m(?:590|870)(?:a1)?\b/i, "m590", false]
];

export const insurgencyBursts = [
  ["ak47", "ak47_tp", 100],
  ["m4a1", "m4a1_tp", 80],
  ["m16a4", "m16a4_tp", 80],
  ["m249", "m249_tp", 75],
  ["m1911", "m1911_tp", 175],
  ["m9", "m9_tp", 140],
  ["m4a1", "m4a1_suppressed_tp", 80],
  ["m1911", "m1911_suppressed_tp", 175]
];

const burstName = rate => `rof-${Math.min(4, Math.max(2, rate))}`;
const volley = (family, source, event) => sample(family, `better-combat/${source}-${event}`);

export function insurgencySoundUpdates(item, pending = {}) {
  const updates = {};
  const sourcePack = item.flags?.[combat]?.bookGear?.pack;
  if (sourcePack?.startsWith("scifi-") || sourcePack === "power-armour") return updates;
  const set = (scope, field, value) => {
    const current = field.split(".").reduce((data, key) => data?.[key], item.flags?.[scope]);
    if (JSON.stringify(current) !== JSON.stringify(value)) updates[`flags.${scope}.${field}`] = value;
  };
  if (item.type === `${combat}.attachment` && /^(?:pistol )?(?:suppressor|silencer)\b/i.test(item.name)) {
    const family = /^pistol\b/i.test(item.name) ? "m1911" : "m4a1";
    const source = family + "_suppressed_tp";
    set(combat, "attachment.weaponSounds.attack", sample(family, source));
    for (const rate of [2, 3, 4]) set(combat, `attachment.weaponSounds.rof${rate}`, volley(family, source, burstName(rate)));
    set(combat, "attachment.weaponSounds.suppressiveFire", volley(family, source, "suppressive-fire"));
    return updates;
  }
  if (item.type !== "weapon") return updates;
  if (/^(?:combat knife|folding knife|karambit)$/i.test(item.name) && item.system.rangeType === 0) {
    set(combat, "weaponSounds.attack", sample("knife", "knife_slash_01"));
    return updates;
  }
  if (/^(?:he grenade|m67(?: frag(?:mentation)? grenade)?|fragmentation grenade|frag grenade)$/i.test(item.name)) {
    const automation = item.flags?.[templates]?.automation;
    const behaviors = pending[`flags.${templates}.automation.behaviors`] ?? automation?.behaviors;
    if (!automation?.enabled || !Array.isArray(behaviors)) return updates;
    const replaced = behaviors.map(behavior => behavior.id === "modernArmsSfx001"
      ? {...behavior, system: {...behavior.system, path: sample("m67", "m67_detonate"), volume: 1}} : behavior);
    set(templates, "automation.behaviors", replaced);
    return updates;
  }
  const matched = families.find(([pattern]) => pattern.test(item.name));
  if (!matched || item.system.rangeType !== 1) return updates;
  const [, family, hasBursts = true] = matched;
  const source = family + "_tp";
  set(combat, "weaponSounds.attack", sample(family, source));
  if (!hasBursts) return updates;
  const max = Number(item.system.rof) || 1;
  const existing = item.system.actions?.additional ?? {};
  const actions = {...existing};
  for (const [key, value] of Object.entries(pending)) {
    if (key.startsWith("system.actions.additional.")) actions[key.split(".").at(-1)] = value;
  }
  if (max > 1) set(combat, "weaponSounds.rof.formula", volley(family, source, burstName(max)));
  for (const [key, action] of Object.entries(actions)) {
    const rate = Number(action.dice) > 1 ? Number(action.dice) : Number(action.resourcesUsed);
    if (action.type === "trait" && rate > 1) set(combat, `weaponSounds.rof.${key}`, volley(family, source, burstName(rate)));
  }
  const eligible = item.system.shots > 0 && (item.flags?.[combat]?.equipment?.suppressiveFire
    ?? (max > 1 && item.system.reloadType !== "single"));
  if (eligible) set(combat, "weaponSounds.suppressiveFire", volley(family, source, "suppressive-fire"));
  return updates;
}

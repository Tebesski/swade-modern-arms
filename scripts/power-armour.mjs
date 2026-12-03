import {attachedItems, attachmentEnabled} from "../../swade-better-combat/scripts/attachments.mjs";
import {chassisConfig, chassisMod, chassisOperating} from "../../swade-better-combat/scripts/chassis.mjs";
import {withInventory} from "../../swade-better-combat/scripts/equipment.mjs";
import {MODULE_ID as combat, combatActionTaken, wrapMethod} from "../../swade-better-combat/scripts/shared.mjs";

const moduleId = "swade-modern-arms";
const query = moduleId + ".powerArmourAction";
const treatmentsFlag = "autodocTreatments";
const medicine = new Set();
const now = () => game.time.worldTime;
const esc = text => foundry.utils.escapeHTML(String(text));
const error = failure => ui.notifications.error(failure.message, {console: true});
const pending = item => item.getFlag(moduleId, treatmentsFlag) ?? [];
const activeGM = () => game.users.activeGM?.id === game.user.id;
const group = (children, name) => children.filter(item => chassisMod(item)?.group === name && attachmentEnabled(item));
const stoppedByFoam = actor => actor?.effects?.some(effect => effect.flags[moduleId]?.foamImmobilised && effect.active);

function workingMods(item, name) {
  if (!chassisConfig(item)) return [];
  const children = attachedItems(item);
  return chassisOperating(item, children) ? group(children, name) : [];
}

function readyPacks(item) {
  return workingMods(item, "flechette").filter(pack => (pack.getFlag(combat, "mountReadyAt") ?? 0) <= now());
}

function sourceFor(item) {
  const tokens = canvas.tokens?.controlled ?? [];
  return tokens.find(token => token.actor?.uuid === item.actor.uuid)?.document
    ?? item.actor.getActiveTokens(false, true).find(token => token.parent === canvas.scene);
}

async function jump(item, vertical) {
  if (!workingMods(item, "jump-rockets").length) return ui.notifications.warn("Wear and power a suit with Jump Rockets fitted.");
  const direction = vertical ? "vertical" : "horizontal";
  const roll = await new Roll(vertical ? "1d6" : "2d6").evaluate();
  await roll.toMessage({speaker: ChatMessage.getSpeaker({actor: item.actor}), flavor: `Jump Rockets · ${direction} distance in tabletop inches`});
  combatActionTaken(item.actor);
}

async function firePacks(item, source, quantity) {
  return withInventory(item.actor, async () => {
    const packs = readyPacks(item);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > packs.length) throw new Error("The fitted Flechette Packs changed.");
    const scene = source.parent;
    const level = source.level;
    const preset = CONFIG.SWADE.regionPresets.find(entry => entry.button.name === "mbt");
    if (!level || !preset) throw new Error("A token level and the SWADE Medium Burst Template are required.");
    const point = source.getCenterPoint();
    const blast = new CONFIG.Region.documentClass({name: "Flechette Burst", levels: [level], shapes: [
      {type: "circle", x: point.x, y: point.y, radius: preset.shape.radius * scene.grid.size / scene.grid.distance}
    ]}, {parent: scene});
    const targets = scene.tokens.filter(token => token.actor && token.testInsideRegion(blast));
    const deleted = await item.actor.deleteEmbeddedDocuments("Item", packs.slice(0, quantity).map(pack => pack.id));
    if (!deleted.length) throw new Error("No Flechette Packs were expended.");
    const speaker = ChatMessage.getSpeaker({actor:item.actor, token:source});
    const effects = game.modules.get("swade-better-effects")?.api;
    for (let index = 0; index < deleted.length; index++) {
      const roll = new CONFIG.Dice.DamageRoll("2d6x", item.actor.getRollData(), {rerollable:false, ap:0});
      effects?.tagRoll(roll, ["flechette", "area-effect"], {actor:item.actor, item, token:source, targetUuids:targets.map(token => token.uuid)});
      await roll.evaluate();
      await roll.toMessage({speaker, flavor: `${esc(item.name)} · Flechette Pack ${index + 1} of ${deleted.length}`,
        ...(targets.some(token => token.hidden) && {whisper: game.users.filter(user => user.isGM).map(user => user.id)}),
        flags:{swade:{targets:targets.map(token => ({uuid:token.uuid, name:token.name}))}}});
    }
    combatActionTaken(item.actor);
    return deleted.length;
  });
}

async function choosePacks(item) {
  const packs = readyPacks(item);
  if (!packs.length) return ui.notifications.warn("No ready Flechette Packs. New packs take 30 in-game minutes to fit.");
  const source = sourceFor(item);
  if (!source) return ui.notifications.warn("Select the wearer’s token before firing Flechette Packs.");
  const quantity = await foundry.applications.api.DialogV2.prompt({window:{title:"Fire Flechette Packs"}, classes:["standard-form"],
    content:`<label class="form-group"><span>Packs to expend</span><select name="packs">${packs.map((pack, index) =>
      `<option value="${index + 1}">${index + 1}</option>`).join("")}</select></label>
      <p class="hint">Each pack rolls damage in a Medium Burst centred on the wearer.</p>`, rejectClose:false,
    ok:{label:"Fire",callback:(_event, button) => Number(button.form.elements.packs.value)}});
  if (!quantity) return;
  const spent = await askGM(item, "flechette", {sourceUuid:source.uuid, quantity});
  if (spent && !game.user.isGM) combatActionTaken(item.actor);
  return spent;
}

async function startTreatment(actor, context) {
  if (!activeGM() || !(context?.wounds?.taken > 0)) return;
  const item = actor.itemTypes?.armor?.find(suit => workingMods(suit, "autodoc").length);
  if (!item) return;
  await withInventory(actor, async () => {
    if (actor.items.get(item.id) !== item || !workingMods(item, "autodoc").length) return;
    const deadlines = [...pending(item), now() + 600];
    if (!await item.setFlag(moduleId, treatmentsFlag, deadlines)) throw new Error("The Autodoc could not start treatment.");
    await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor}), content:
      `<p>${esc(item.name)} · Autodoc treatment started. The Healing roll is due in 10 in-game minutes.</p>`});
  });
}

async function treat(item, manual = false) {
  return withInventory(item.actor, async () => {
    const deadlines = pending(item);
    const due = deadlines.filter(deadline => deadline <= now());
    if (!due.length || !workingMods(item, "autodoc").length) {
      if (!manual) return false;
      return ui.notifications.warn(deadlines.length ? "Autodoc treatment is still in progress or needs power." : "No Autodoc treatment is pending.");
    }
    if (!await item.setFlag(moduleId, treatmentsFlag, deadlines.filter(deadline => deadline > now())))
      throw new Error("The Autodoc treatment state could not be updated.");
    const actor = item.actor;
    for (const _deadline of due) {
      const before = actor.system.wounds.value;
      if (!before) break;
      const roll = await new Roll("1d8x").evaluate();
      const healed = Math.min(before, Math.min(2, Math.floor(roll.total / 4)));
      if (healed) await actor.update({"system.wounds.value": before - healed});
      const removed = Math.max(0, before - actor.system.wounds.value);
      await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}), flavor:
        `Autodoc · Healing · ${removed ? `${removed} ${removed === 1 ? "Wound" : "Wounds"} removed` : "No Wounds removed"}`});
    }
    return true;
  });
}

async function onRequest({itemUuid, action, sourceUuid, quantity}, user) {
  if (!game.user.isGM) return;
  const item = await foundry.utils.fromUuid(itemUuid);
  if (!chassisConfig(item) || !item.actor?.testUserPermission(user, "OWNER") || !item.testUserPermission(user, "OWNER")) return;
  if (action === "autodoc") return treat(item, true);
  if (action !== "flechette") return;
  const source = await foundry.utils.fromUuid(sourceUuid);
  if (source?.documentName !== "Token" || source.actor?.uuid !== item.actor.uuid || !source.testUserPermission(user, "OWNER")) return;
  return firePacks(item, source, quantity);
}

async function askGM(item, action, extra = {}) {
  const request = {itemUuid:item.uuid, action, ...extra};
  if (game.user.isGM) return onRequest(request, game.user);
  const gm = game.users.activeGM;
  if (!gm) return ui.notifications.warn("An active GM is required to resolve this Power Armour action.");
  return gm.query(query, request);
}

export async function runPowerArmourAction(action, item, actor) {
  actor = item?.actor ?? actor ?? game.user.character;
  if (!item) {
    const needed = {horizontal:"jump-rockets", vertical:"jump-rockets", flechette:"flechette", autodoc:"autodoc"}[action];
    item = actor?.itemTypes?.armor?.find(suit => workingMods(suit, needed).length);
  }
  if (!chassisConfig(item) || !item.isOwner || !item.actor?.isOwner) return ui.notifications.warn("Choose an owned Power Armour suit.");
  try {
    if (action === "flechette") return await choosePacks(item);
    if (action === "autodoc") return await askGM(item, action);
    if (action === "horizontal" || action === "vertical") return await jump(item, action === "vertical");
  } catch (failure) { error(failure); }
}

function track(item) {
  if (chassisConfig(item) && item.actor && pending(item).length) medicine.add(item);
  else medicine.delete(item);
}

Hooks.once("setup", () => {
  CONFIG.queries[query] = (data, {user}) => onRequest(data, user);
  // SWADE floors enabled movement speeds at 1. Immobilisation needs to take effect after that calculation.
  wrapMethod(CONFIG.Actor.documentClass.prototype, "prepareDerivedData", function (original, ...args) {
    const result = original(...args);
    if (this.system.pace && stoppedByFoam(this)) {
      for (const mode of ["ground", "fly", "swim", "burrow", "default"]) {
        if (this.system.pace[mode] != null) this.system.pace[mode] = 0;
      }
    }
    return result;
  });
  Hooks.on("preMoveToken", (token, movement, options) => {
    if (!["dragging", "keyboard", "ruler"].includes(movement.method) || options.isUndo
      || options.betterCombatForced === true || options.betterCombatForced?.includes?.(token.uuid) || !stoppedByFoam(token.actor)) return;
    ui.notifications.warn(`${token.name} is immobilised by foam.`);
    return false;
  });
  Hooks.on("swadeTakeDamage", (actor, context) => void startTreatment(actor, context).catch(error));
  Hooks.on("createItem", track);
  Hooks.on("updateItem", track);
  Hooks.on("deleteItem", item => medicine.delete(item));
  Hooks.on("deleteActor", actor => { for (const item of medicine) if (item.actor === actor) medicine.delete(item); });
  Hooks.once("ready", () => { for (const actor of game.actors) for (const item of actor.itemTypes.armor ?? []) track(item); });
  Hooks.on("canvasReady", current => {
    for (const token of current.scene.tokens) if (!token.actorLink) for (const item of token.actor?.itemTypes.armor ?? []) track(item);
  });
  Hooks.on("canvasTearDown", () => { for (const item of medicine) if (item.actor?.isToken) medicine.delete(item); });
  Hooks.on("updateWorldTime", time => {
    if (!activeGM()) return;
    for (const item of medicine) if (pending(item).some(deadline => deadline <= time)) void treat(item).catch(error);
  });
});

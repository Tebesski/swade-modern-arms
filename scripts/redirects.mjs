Hooks.once("init", () => {
  for (const {name} of game.modules.get("swade-modern-arms").packs) {
    CONFIG.compendium.uuidRedirects["Compendium.swade-better-combat." + name] = "Compendium.swade-modern-arms." + name;
  }
});

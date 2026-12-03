# Book equipment playtest

Use a disposable Foundry v14 scene with one player-owned character and an active GM. Enable Better Combat, Better Templates, Better Effects, Better Usables, Grid Inventory, and Better Money. Open each book's Equipment compendium from the Compendium Packs sidebar. A book name on each sheet identifies its variant.

## Before play

- Import one armor, weapon, attachment, ammunition item, and consumable from the compendia. Check the source name, icon, cost and Purchase Tier. Turn on Grid Inventory Bulk, then turn it off to check the corresponding weight. Titan Effect uses the book's $100 per Equipment Point conversion. Modern Ops army points, Agents of Oblivion Resource Points, and missing weights or prices use estimated SWADE values. Second Strike uses SWADE range bands and dice damage adapted from its categories and ammunition table.
- Drop a Laser Rifle and a Titan Effect Accuracy International AWM onto an actor. Check the laser stabilizer, scope, and bipod in **Properties → Better Combat → Attachments** and verify they remain attached after reload. Import a second copy and make sure each host has its own attachments. Test the same import on an unlinked token as its owning player.
- Load standard and AP magazines with the same caliber, then try an incompatible magazine. Fire once, use a burst, switch ammunition, unload a partly spent magazine, and verify the remaining rounds. Check the weapon card, sheet, and SWADE HUD ammo count.

## Representative rules

| Gear | Check |
| --- | --- |
| Titan Effect Benelli M4 | Fire at Short, Medium, and Long Range with shot. Load slugs, repeat, and check flat 2d10 damage and cancellation of the shotgun's +2. |
| Agents of Oblivion Modified Rounds | Load Ice into a compatible rifle and verify half range in targeting and in the native roll. Load Lasers and check +4 AP and one smaller base damage die. Reload standard rounds and verify both modifiers are gone. |
| Sci-Fi Companion Body Armor and Energy Skin | Equip them separately. Compare damage from ballistic, laser, and unflagged attacks in Better Combat's GM damage dialog. For body armor, test AP below and above 4. For Energy Skin, verify the extra armor and AP reduction only appear against laser damage. |
| Night-Vision Goggles and Thermal Goggles | Mount each on an equipped helmet or use its standalone gear version. Toggle it in a Token Vision scene with illumination penalties enabled. Check the wearer's perspective, the opponent's perspective, detection limits, and removal on toggle-off or unequip. |
| Bipod, Reflex Sight, and Laser Sight | Use a single shot and an automatic burst with the bipod off and on. Compare the Reflex Sight at Short, Medium, and Long Range. Follow the laser to the crosshair, then check clipping at a visible wall and visibility from a second client. |
| Titan Effect HE Grenade and Modern Ops Smoke Grenade | Throw with Athletics and check native consumption. Place the template from the resulting card. Verify the affected tokens, inline damage or smoke behavior, and expiration. Cancel placement and repeat; check that any later template placement does not spend a second grenade. |
| Titan Effect Flashbang and Sleeping Gas Grenade | Check that placement requests Vigor, including the gas penalty and exclusion for a protected target. Resolve the resulting condition and duration as GM. |
| Sci-Fi Companion Medi-Gel and Agents of Oblivion Stimpack | Confirm that Medi-Gel spends one of ten uses, grants its temporary Healing modifier, and expires. As the intended player, verify that Stimpack can execute the linked macro, spends its use, and restores one Wound. |
| Sci-Fi Companion powered swords and Stun Baton | Import the preconfigured weapon, then verify its attached conversion and loaded Kinetic Power Pack. Roll damage and check the listed damage, AP, Heavy Weapon, or raise die. Force a natural 1 on the Fighting die and check burnout. Test that the Energy Sword blocks attacks and damage until a replacement is loaded. Resolve charged Stun Baton damage to test the target's Vigor and subsequent recovery. |
| Tools and kits | Exercise the relevant trait request or apply the listed situational ruling. Try each kit while inventory and chat are rendered by the modules used in the campaign. |

## Rules still requiring GM resolution

- Specialized Modified Rounds use damage flags or notes for ignition, lingering acid, target-specific Heatseeker accuracy, Blackout, Electrified, Ice Fatigue, Nemesis weakness, underwater Sonic damage, and nonlethal Rubber damage.
- Advanced disintegrator injuries, location-specific flamer damage, EMP shutdown, guided or minimum-arming-range projectiles, and optical or movement prerequisites for certain attachments need table rulings or equipment-specific automation.
- The individual Sci-Fi Companion conversion attachments can also be installed on custom weapons. Use the ready-made weapons as examples when adapting a conversion to different base stats.
- The equipment compendia cover the imported entries. Cross-referenced gear, some specialized devices, and some book-specific effects remain outside the import. No vehicle compendium was added, and Agents of Oblivion contributes no weapons.

The generated packs are rebuilt with `node tools/build-book-gear.mjs <path-to-classic-level>`. It rebuilds the book packs only. Use world copies for local adjustments.

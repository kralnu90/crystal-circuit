# Crystal Circuit 1.9.0: what changed (Phase 2: gear ladder, signature weapons, endgame arc)

Branch: `ccr-ec4ce4cc-pnf32u` · Date: 8 December 2026 · Not live yet (not merged to the main branch)

## Summary
| Brief item | Status |
|---|---|
| Fix 1: Deadly too steep | Done: +5 levels, ×1.2 HP |
| Fix 2: growth leaked into Story / Cups | Done: Story, Cups and Gauntlet back on the 1.7 rates |
| Fix 3: gear score cap | Done: capped at +10 |
| Gear ladder Lv 16–28 | Done |
| Signature weapons (equip Lv 30) | Done |
| Endgame arc (foreshadow, ramp, round 25, Shadow, Crafting highlight, defeat hint) | Done |
| Follow-ups: Limit, potions, enemy speed, round scaling, Colosseum readouts | Not started (next, one at a time) |
| Version 1.9.0 | Done. Hub news post left for Kris |

---

## Phase 1 fixes
**Deadly.** Offset +6 → **+5**, HP ×1.3 → **×1.2**. 48-fight test, Lv 10, Iron/Leather, 3 potions:

| Deadly setting | Dodging bot | Bot that guards + uses skill |
|---|---|---|
| 1.7.1 board | 21/48 | 37/48 |
| 1.8.0 | 6/48 | 19/48 |
| 1.9.0 | 11/48 | 20/48 |

Phase 1's "1/12" was a small sample; 1.8.0 was 6/48 over 48 fights.

**Growth split.** Board fights and Colosseum practice keep HP 0.28 / attack 0.20 per level. Story, Cups and the Gauntlet use the 1.7 rates (0.22 / 0.17) via `GROW` / `growth()`. Lock Warden (Lv 2–5), Cup Brute and Gauntlet Monk numbers are identical to 1.7.1.

**Gear score cap.** `GSMAX` = 10. Dragonbone / Dragon Scale +5 already reaches it.

## Gear ladder
| Lv | Weapon | ATK / MAG | Sockets | Trait | Price |
|---|---|---|---|---|---|
| 16 | Rimeglass | 26 / 15 | 4 | Ice strikes | 4,420 |
| 18 | Shardsteel | 28 / 17 | 4 | Crits | 4,910 |
| 20 | Heartstone | 30 / 19 | 5 | MP on hit | 5,410 |
| 22 | Hollowmoon | 32 / 21 | 5 | Heals from hits | 5,930 |
| 24 | Prismforged | 35 / 23 | 5 | Staggers faster | 6,550 |
| 26 | Leystorm | 37 / 25 | 5 | Bolt strikes, Limit faster | 7,250 |
| 28 | Starforged | 40 / 27 | 5 | Crits, staggers faster | 7,980 |

| Lv | Armour | DEF / HP | Sockets | Trait | Price |
|---|---|---|---|---|---|
| 16 | Leyweave Mail | 20 / 120 | 4 | Resists bolt | 4,760 |
| 18 | Shardplate | 22 / 130 | 4 | Regen | 5,280 |
| 20 | Heartstone Mail | 24 / 140 | 5 | +20 MP | 5,810 |
| 22 | Moonsilk Coat | 26 / 150 | 5 | Faster dodge | 6,370 |
| 24 | Prism Plate | 28 / 160 | 5 | Stronger guard | 6,930 |
| 26 | Briar Aegis | 30 / 170 | 5 | Thorns | 7,500 |
| 28 | Starforged Plate | 32 / 180 | 5 | Regen, stronger guard | 8,250 |

Names are placeholders for Kris to rename in one pass (`WEAPONS` / `ARMOUR` in `index.html`).

Deviations from the suggested ladder:
- **MAG climbs +2 per tier (15 → 27)** instead of 11 → 17, so a Mage's best shop staff isn't a downgrade from Sage's (MAG 14).
- **Top sockets are 5, not [2,2,2] = 6**, per the brief's 4–5 rule.
- **Every tier has a trait**, per the rule, not every other tier.
- **Base prices 1,300–1,550.** The suggested bases (~1,500–3,600) would price the top tier at about 19,000 Kb through the formula. These land at 4,420–8,250, inside the 6,000–9,000 target for the top.

**Ladder test** (Normal Brute duel, Warrior, dodging bot, 24 fights each)
| Level | Gear | Time | HP lost |
|---|---|---|---|
| 10 | rust / iron / crystal +5 | 10.5–10.8s | 13–21% |
| 20 | rust / Dragonbone +5 / Heartstone +0 / +5 | 10.6–11.0s | 14–20% |
| 30 | rust / Dragonbone +5 / Heartstone +5 | 10.8–11.1s | 15–19% |
| 30 | Starforged set +0 / +5 | 8.5s / 8.2s | 10% / 9% |

No setup made fights longer. The top tier is the first real edge past the cap, as intended.

## Signature weapons
- Crafted only, same recipe as before. Equip at Lv 30 only. You can craft earlier; it waits in your weapons marked "Requires Lv 30".
- Stats: main stat 55, other stat 33 (Mages swap them), 5 sockets. Traits: crits, staggers faster, Limit faster, heals from hits. Plus the class skill change.
- Names: Oathblade (Warrior), Tiger Prayer Fists (Monk), Starfall Staff (Mage), Piercing Longbow (Ranger), Dragoon Lance (Lancer), Mirror Aegis Mace (Guardian).
- The skill change now comes from equipping the weapon. The old On/Off toggle is gone. Saves that crafted the old signature item get the weapon.
- Crafting shows Dragonbone, Starforged (best in shops) and the signature side by side, with the skill change.

## Endgame arc
1. **Foreshadow:** a new line in Felix's Journal (Linked Light chapter): shop steel carries you round the Circuit but not through its heart. A merchant line appears when buying Dragonbone or Starforged. No numbers.
2. **Ramp:** Fate fights in rounds 21–24 are +3 levels, with a 💀 "Tougher than you" tag. Round 25: **the Heartwarden** (Cinder + Warden + Cinder) at +5, drops a Boss Core. Round 30: the Tyrant at **+10 over an even fight** (your level + gear score + 10, replacing its usual +3). The Tyrant's card shows no level. Its EXP and K-Buks are capped at a level 40 fight (a win pays about 1,410 Kb on average instead of 1,700).
   - Secret: at level 30 with full gear this is code level 50. With no gear score it is level 40. It never shows in the UI.
3. **Tyrant's Shadow:** Colosseum practice, Lv 30 hero vs the round 30 Tyrant, same offset, no level shown, no rewards.
4. **Crafting lights up:** the first Boss Core or essence makes Crafting glow with a NEW badge, plus a line on the victory card or Gauntlet result. It clears when Crafting is opened.
5. **Defeat hint:** losing the round 30 fight or the Shadow shows "That foe was beyond your steel. Something forged from the Circuit might fare better…" with a Crafting button.

**Round 25 test** (Lv 25, Prismforged set +3, human-like bot, 16 fights): Warrior 16/16, Mage 12/16, Ranger 10/16. Tough, beatable.

**Tyrant test** (Shadow, Lv 30, Starforged set +5, 5 Potions + 2 Hi-Potions, human-like bot that misses 30% of telegraphs, 16 fights)
| Class | Shop gear | Signature |
|---|---|---|
| Warrior | 10 | 16 |
| Monk | 10 | 16 |
| Lancer | 12 | 16 |
| Guardian | 16 | 16 |
| Mage | 6 | 12 |
| Ranger | 4 | 9 |

For comparison, a Lv 30 Deadly group is 14–15/16 for this bot.

I also tried an extra attack/HP multiplier on the final boss. At ×1.15–1.3 attack it barely changed melee classes but dropped Ranger to 0–1/16, so it was left at ×1 (the fields stay on the boss data as tuning knobs).

## Known issues
- **Class spread on the Tyrant:** Ranger is the weakest even with its signature (9/16), and Guardian beats it either way. The brief rules out changing Ranger damage, so the fix belongs in the enemy-behaviour follow-up.
- **The signature makes melee classes very safe** (16/16, about 20–30% HP lost). Dropping the heal-on-hit trait would make it tougher, but Mage and Ranger lean on it.
- **Bots react faster than people.** Real players will find all these fights harder than the numbers suggest.

## Also changed
- Shop and forge buttons said "gil" (missed in 1.7.1); now Kb.
- The top bar's "boss on N" now includes round 25.
- Version 1.9.0 (`GAME_VERSION`, `BUILD`, `version.json`), What's New, README, NOTES.md. None of them mention the Lv 40 Tyrant.

## How it was tested
Headless Colosseum fights driving the real battle loop at 60 fps with three bots: a dodger, a guard + skill bot, and a "human-like" bot that reacts later and misses 30% of telegraphs. Screens checked by screenshot: Crafting compare panel and glow, round 22 / 25 / 30 cards, Tyrant defeat card, Tyrant's Shadow page. Smoke test: all 16 Colosseum foes and three Gauntlet heroes fought, no console errors. Equip lock, old-save migration and the reward cap were checked in code.

# Crystal Circuit 1.8.0 — what changed (Phase 1 of the fight review)

Branch: `ccr-ec4ce4cc-pnf32u` · Date: 7 December 2026 · Not live yet (not merged to the main branch)

## Summary
| # | Brief item | Status |
|---|---|---|
| 1 | Enemies scale with gear, not just level | Done |
| 2 | Wider Fate tier gap | Done |
| 3 | Cap stacked multipliers | Done |
| 4 | Every attack telegraphs the same way | Done |
| – | Level cap 30, Colosseum range 1–30 (locked decisions) | Done |
| – | Gear ladder to 30, signature weapons, Tyrant twist, Phase 2 | Not started |

---

## 1. Enemies scale with gear
**What changed**
- New **gear score** (`gearScore(p)`, also `S().gs`):
  `floor((weapon shop level + armour shop level) / 3) + floor((weapon forge + armour forge) / 4)`
  - Rust / Cloth = 0 · Iron / Leather = +1 · Crystal / Mythril +5 = +8 · Dragonbone / Dragon Scale +5 = +11
- Enemy level = your level + tier offset + gear score.
- Applies to: board Fate fights (`fate()`), boss rounds (`bossRound()`) and Colosseum practice (`arenaOff()`).
- Does **not** apply to: Story chapters, Cups and the Gauntlet. They keep their own hand-set enemy levels.
- The encounter and boss cards show it, e.g. **"Enemy Lv 18 (+8 for your gear)"**.
- Enemy growth per level (`mkEnemy`): HP **0.22 → 0.28**, attack **0.17 → 0.20**. The rival fight sim uses 0.28 too.

**Test** (Colosseum, Normal, Lv 10 Warrior vs Brute, 12 fights each, dodging bot)
| Gear | 1.7.1 | 1.8.0 |
|---|---|---|
| Rust / Cloth | 9.5s, 13% HP lost | 10.4s, 13% |
| Iron / Leather | 9.2s, 14% | 10.6s, 13% |
| Crystal / Mythril +5 | 7.5s, 5% | 10.7s, 13.5% |

Result: gear no longer flattens fights. It holds at Lv 20 and 30, within about ±6%.

**Decision (Kris):** keep the current fight length. A Brute takes about 20 hits and about 4 Brute hits kill you. The brief's 9–11 / 6–8 target is dropped.

## 2. Fate tier gap
**What changed** (`TIERS`)
| Tier | Level offset (old → new) | Extra HP |
|---|---|---|
| Easy | -2 → **-3** | — |
| Normal | 0 → **0** | — |
| Hard | +2 → **+3** | **×1.15** |
| Deadly | +4 → **+6** | **×1.3** |

- Extra HP applies to the starting group only, not to summoned minions.
- Story chapters keep the old offsets (`soff`).
- Colosseum group fights now use their tier's offset. Before, every group fought at the level you picked.

**Test** (Lv 10, Iron / Leather, dodging bot, 3 potions)
| Tier | Time | HP lost | Potions used | Wins |
|---|---|---|---|---|
| Easy | 4s | 4% | 0 | 12/12 |
| Normal | 8s | 13% | 0 | 12/12 |
| Hard | 17s | 39% | 0.3 | 11/12 |
| Deadly | 17s | 99% | 2.3 | 1/12 (was 4/12) |

Gloop HP: 163 on Easy → 393 on Deadly (2.4×, was 1.5×). Deadly may be too steep; worth a hands-on try.

## 3. Stacked multipliers capped
**What changed** (`hitEnemy`, `limitBreak`)
- Weakness × stagger together now max out at **×2.5** (`BONUSCAP`). It was up to ×4.
- Crits and the Berserk card still stack on top; the brief only capped weakness + stagger.
- Crystal Burst (Limit): **5× → 3.5×** your best stat (Strength or Magic).
- Yellow numbers and the STAGGER popup are unchanged.

**Test** (Mage Lv 10)
| Test | 1.7.1 | 1.8.0 |
|---|---|---|
| Meteor on a weak + staggered Brute* | 100% (one-shot) | 61–68% of its HP |
| Limit + Meteor on a staggered Lv 10 Tyrant | survives, 24–37% taken | survives, 12–13% taken |

\*The Brute isn't weak to fire, so its weakness was forced for this test.

## 4. Telegraphs
**What changed** (`drawBattle`, `windup`)
- Every enemy wind-up is now red:
  - **Shots / volleys:** red aim lines, one per projectile.
  - **Hex:** red circle on your feet that follows you until it locks.
  - **Flurry:** red filling circle plus a red arc and a hit counter (×3).
  - **Boss ring:** red spokes plus the aimed centre shot.
  - **Charge and slam:** unchanged (they were already red).
- The attacker's pulsing ring is now red instead of white.
- Attacks that hit more than once (shot, flurry, ring, volley) wind up for at least **0.55s**. Flurry follow-up hits: 0.32s → 0.55s.
- Lock Warden (1.35s slam) and Mire Shells are untouched.

**Test:** Hard fight with a Hexer, a Dart and a Wisp. Every wind-up was identifiable in screenshots.

## Also changed
- **Level cap 30** (`LVMAX`) for heroes and rivals. The status screen shows "Max level" and the XP bar stays full.
- **Colosseum:** level steppers go 1–30, and the Fight button shows the real enemy level, e.g. "Lv 19 Deadly group (+6 Deadly, +8 gear)".
- **How to Play:** one line saying enemies match your level and gear, and one explaining the red warnings.
- **Release:** version 1.7.1 → **1.8.0** (`GAME_VERSION`, `BUILD`, `version.json`), What's New, README changelog and `NOTES.md`.
- Nothing in the game or the docs mentions the level 40 Tyrant.

## Side effects to know about
- The faster enemy growth also reaches Cups and Story. At Lv 13, enemies have about 20% more HP and 12% more attack; the Story Lock Warden has about 8% more HP.
- Wisps and Gauntlet heroes (Monk and Warrior flurries, Ranger shots) attack a little slower because of the 0.55s minimum.

## Still to do
- Hub news post for 1.8.0.
- Hands-on check of Deadly fights.
- Locked decisions not yet built: gear ladder to Lv 30, crafted signature weapons (equip Lv 30), Tyrant twist steps (rounds 21–25 ramp, Tyrant's Shadow, crafting highlight, defeat hint).
- Phase 2 (Limit gain, potions, enemy speed, round scaling, Colosseum readouts).

## How it was tested
The bot fought real battles headlessly in the Colosseum, driving the game's own battle loop at 60 fps, 12 fights per setup, compared against 1.7.1. The bots don't guard or use spells, so a real player will do better. A smoke test ran every Colosseum foe and three Gauntlet heroes with no console errors.

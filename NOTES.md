# Crystal Circuit – handover notes

Single-file game: everything lives in `index.html` (plain JS + canvas, no build step).

## Releasing an update
1. Change `GAME_VERSION` near the top of the script **and** `BUILD` in the `kg-update` script at the bottom.
2. Put the same number in `version.json`. Players then get a "new version" notice.
3. Only if icons or the manifest change: bump `VERSION` in `sw.js`.
4. Add a changelog entry to `README.md`, and a news post on the hub (`kralnu90.github.io/news.json`).

## Where things are (sections in the script)
1. **DATA** – the tables to tune: `FATE` (D12 outcomes), `TIERS`, `BOSSR` (boss rounds), `ENEMY`, `CLASSES`, `GEMS`, `WEAPONS`, `ARMOUR`, `ITEMS`, `ACC`, `CARDS`, `RDECKS` (rival decks), `DIFF`, `BOARDS`.
2. **STATE & SAVE** – hero roster in localStorage key `crystal-circuit-heroes` (`{slots:[{p,m}],cur}`); `migrate()` upgrades old saves.
3. **BOARD & MATCH FLOW** – `newMatch`, `doRoll`, `restOfRound`, `finishMatch`.
4. **FATE, RIVALS, BOSS ROUNDS** – `fate`, `aiTurn`, `aiLand`, `simFight` (rival fights resolved behind the scenes).
4b. **CARDS ENGINE** – hands, `playCard`, `hostile` (Wary/Ward/Mirror), `chooseTarget` (grudges), traps, `passBuck`.
5. **BATTLE** – real-time arena: `startBattle`, `hitEnemy`, `hurtPlayer`, enemy AI in `upEnemies`.
6. **MENUS / SHOP / FORGE** – `renderMenu`, `rollStock`, `ACT` (all button actions), `renderTitle`.
7. **RENDER & LOOP**.
8. **STORY MODE** (just before the input wiring) – `STORY` holds the eight Prologue chapters: journal text, board path, goal, fate overrides (`fmap`), enemy groups (`comps`), scripted fights (`script`). Chapters reuse the normal match engine; `G.m.story` marks a story match, `r.out` hides unused rivals, `RND(m)` gives the chapter's round count. Chapter 8 (`hallStart`/`storyBout`) runs Colosseum-style with `G.arena='story'`. Hero progress: `p.story` (chapters done) and `p.storyR` (chapters rewarded). A circuit in progress is parked in `G.m.story.keep` and restored at the end.

## Design rules agreed so far
- Defeat: back to the Sanctuary, −25% gil, −20% distance. No auto-revive items.
- Cards: 15-card owned deck, hand of 5, refill only what you used, 2 plays + 1 discard a turn. Vendor cards are temporary for the circuit. Traps are hidden; owners are immune. Dice cards are locked in before the roll.
- Rivals target by personality (Wildcard, Opportunist, Vengeful) using grudges; Wary limits hostile cards to one per target per round.

## 26 Nov 2026 · 1.7.1
- Gil renamed to **K-Buks** (Kb), the shared Kralnu Games currency. Player-facing text only: the save still uses `p.gil`, and gems are untouched (they are socket items, not money). The `.coin` icon is now Kris's hand-drawn 16×16 K coin as a data URI.

## 7 Dec 2026 · 1.8.0 · Fight balance, Phase 1 of the fight review
- **Gear score** `gearScore(p)` (also `S().gs`): floor((weapon shop lvl + armour shop lvl) / 3) + floor((weapon forge + armour forge) / 4). Added to enemy level in `fate()`, `bossRound()` and Colosseum practice (`arenaOff`). Not in Story (chapters keep their tuned fights), Cups or the Gauntlet (they keep their own hand-set offsets). Shown on the encounter card as "(+N for your gear)".
- Enemy growth per level in `mkEnemy`: HP 0.22 → 0.28, attack 0.17 → 0.20 (`simFight` HP too).
- `TIERS`: off -3/0/+3/+6, `hpm` 1/1/1.15/1.3 (applied in `startBattle` via `spec.hpm`, starting group only, not summons). `soff` keeps the old -2/0/+2/+4 for Story chapters.
- `hitEnemy`: weakness × stagger capped at `BONUSCAP` = 2.5. Crits and Berserk still stack on top (outside the brief's cap). Limit: 5× → 3.5× max(Str, Mag).
- Telegraphs in `drawBattle`: every wind-up is red. Shots/volleys get aim lines, hex gets a red circle on the player's feet, flurry gets a red arc + hit counter, boss ring gets spokes + aim line. `windup()` enforces `MULTIMIN` 0.55s for multi-hit modes (shot, flurry, ring, volley); flurry follow-ups also 0.55s. Lock Warden (1.35s slam) and Mire Shells untouched.
- Level cap `LVMAX` = 30 (`gainExp`, `rivExp`), Colosseum level steppers 1–30. Colosseum group fights now apply their tier offset (before, every group fought at the chosen enemy level).
- **Not done yet (from the locked decisions / twist plan):** gear ladder to 30, crafted signature weapons, Tyrant +10, round 21–25 ramp, Tyrant's Shadow practice fight, crafting highlight, defeat hint. Phase 2 not started.
- **Decision (Kris, 7 Dec):** keep the current fight length. A Normal Lv 10 Brute takes ~19–25 player hits and ~3.5–4.5 Brute hits kill you, the same at every gear level. The brief's 9–11 / 6–8 target is dropped; don't retune Normal enemy HP/attack to chase it.
- Hub news post for 1.8.0 still to do (separate repo).
- **Tyrant twist secrecy (Kris, 7 Dec):** fine to mention in repo docs (NOTES, CHANGES files). It must never appear in-game: UI, How to Play, What's New, or hub news posts.

## 8 Dec 2026 · Phase 2 prep (still 1.8.0, not bumped)
- Deadly pulled back: off +6 → **+5**, HP ×1.3 → **×1.2**. 48-fight Colosseum test (Lv 10, Iron/Leather, 3 potions): dodging bot 6/48 → 11/48 wins, guard+skill bot 19/48 → 20/48. 1.7.1 board Deadly was 21/48 and 37/48.
- Enemy growth split (`GROW`, `growth()`): board fights and Colosseum practice use 0.28/0.20; Story, Cups and the Gauntlet use the 1.7 rates 0.22/0.17. Lock Warden, Cup and Gauntlet enemies are identical to 1.7.1 again.
- Gear score capped at `GSMAX` = 10. Dragonbone / Dragon Scale +5 already reaches it.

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

## 8 Dec 2026 · 1.9.0 · Phase 2: gear ladder, signature weapons, endgame arc
- **Ladder** (`WEAPONS` rime…star, `ARMOUR` leyweave…starpl): Lv 16-28, one tier per 2 levels, +2/+3 ATK, +2 DEF, a trait each, top tiers 5 sockets. Ladder MAG climbs +2/tier (15 → 27), more than the brief's 11 → 17, so a Mage's best shop staff isn't a downgrade from Sage's (MAG 14). Base prices 1,300-1,550 so the existing formula gives 4,420-8,250 Kb (the brief's suggested bases would have priced the top tier at about 19,000).
- **Gear score cap** `GSMAX` 10. Ladder test (Normal Brute duel, dodging bot): every setup from rust to Lv 20 gear stays 10.5-11s, 13-21% HP lost at Lv 10/20/30; Starforged/Starforged Plate at Lv 30 is the first real edge (8.2s, 9%).
- **Signature weapons**: `WEAPONS.sig` (lvl 30, price 0, never in shops) + per-class name in `SIGS`, stats from `SIGSTAT` via `sigW(cls)` / `wOf(id,cls)`: main 55 / other 33 (Mage swaps), crit + stag + limit + drain. `st.sig` = signature weapon equipped (skill changes now need the weapon). `equip()` refuses weapons above your level. `migrate()` gives existing crafters the weapon. The old On/Off toggle is gone.
- **Crafting**: compare panel (Dragonbone, Starforged, signature), Equip button at Lv 30. First Boss Core / essence sets `p.craftHint` (glowing NEW tile, victory-card / Gauntlet line via `craftNews`); cleared when Crafting opens.
- **Endgame arc**: `RAMP` +3 on Fate fights in rounds 21-24 (💀 tag). `BOSSR[25]` Heartwarden (cinder + warden + cinder, off 5, Boss Core). `BOSSR[30]` off 10 (relative to an even fight, i.e. on top of gear score; replaces its +3), `noLvl` hides the level on its card, `rwLvl` 40 caps EXP/K-Buks. `hpm`/`atkm` fields exist on boss data and are left at 1. `FOES.shadow` (Tyrant's Shadow) forces a Lv 30 hero and uses the same offset. Losing the round 30 fight or the Shadow shows `BEYOND` with a Crafting button. Foreshadowing: Linked Light journal entry, merchant toast on buying Dragonbone or Starforged.
- **Tyrant test** (Shadow, Lv 30, Starforged set +5, 5 Potions + 2 Hi-Potions; human-like bot that misses 30% of telegraphs; 16 fights): shop gear → signature: Warrior 10→16, Monk 10→16, Lancer 12→16, Guardian 16→16, Mage 6→12, Ranger 4→9. A ×1.15-1.3 attack multiplier was tried: it barely changed melee classes but crushed Ranger (0-1/16), so it was dropped.
- **Known issues**: Ranger is the weakest class against the final boss even with its signature (9/16), and Guardian beats it either way. The brief rules out Ranger damage nerfs or buffs; fix with enemy behaviour in the Phase 2 follow-ups. Bots react faster than people, so real players will find every fight harder than these numbers suggest.
- **Not done yet** (Phase 2 follow-ups, in order): Limit gain, potions, enemy speed + Brute dash, round scaling, Colosseum readouts. Hub news post for 1.9.0 is Kris's.
- Also: shop and forge buttons said "gil" (missed in 1.7.1), now Kb. The top bar's "boss on N" now includes round 25.

## 8 Dec 2026 · 1.10.0 · Fights reworked (released)
- Full list in `CHANGES-1.10.0.md`. Version 1.10.0 in `GAME_VERSION`, update-notice `BUILD` and `version.json`; service worker cache `cc-v5`.
- Key knobs: `GEMS` mp/cd, `spellMp()`, `p.gcd=.5`, `PACE` {skill:2, limit:.5}, `MPKILL` .15, `PRAY`, `BULW`, `ULT.perfect` .5, `TYRC` per-class Tyrant profiles, Tyrant `noWeak`. Settings `SET.btn` / `SET.lay`, `applySet()`, `applyLayout()`, `ACT.layoutEdit()`.
- Kris's play tests are the balance reference now; the bots underrate players under the no-MP rules. Warrior (2:03, ~2,500 taken) is the target feel; Mage and Monk are easiest.
- **Known issues:** Guard Charm does nothing for a Guardian (both 90%). Bulwark not yet play-tested. Tyrant summons count as kills for MP on kill (Kris: fine). Hub news post is Kris's.

## 8 Dec 2026 · 1.10.1 · Battle report
- `B.rep` collects stats during a fight (`repAdd`, `healHP` for every heal, `repTick` samples health every 0.5s, `B.rsrc` tags the damage source: skill, spell id, limit, counter, reflect; projectiles and zones carry `rs`). `repKeep` saves it to `LASTREP` at `endBattle`; `ACT.repShow` draws the `#rep` overlay.
- Button: `REPCARD` puts it on the first card after a fight (board Victory / Defeated); `renderTitle` adds it beside the back button on arena and story views and above cup / gauntlet rounds. Service worker cache `cc-v6`.
- The report names the Crystal Cataclysm only if it happened in that fight.

## 9 Dec 2026 · 1.10.2 · Gemini review fixes
- From the Three-AI fix brief: board Menu hub shows the report button while `LASTREP` exists; Guard Charm sets a Guardian's Bulwark shield to `BULW.charm` (.35), with `st.acc` carried through `S()`; `spellMp()` skips the class `mpCost` for Cure; `cast()` clears `B.rsrc` on the full-HP Cure and no-target Thunder returns; MP-on-kill floater shows the real gain; `useItem()` logs the item actually used.
- Version 1.10.2, service worker cache `cc-v7`.
- Not checked by play: Mage on the Shadow with full-price Cure (bots can't judge balance). The Colosseum has no accessory slot, so the Guard Charm change shows only on a real hero.

## 9 Dec 2026 · 1.11.0 · Achievements (Phase 1 of Kris's 9 Dec order)
- Phase order: 1 achievements (this), 2 Daily 10-round circuit, 3 Circuit+ and retiring heroes, 4 replayability (Retired Heroes Tournament, Hero Souls, main circuit duels), 5 Cleric, 6 grudge update + team-ups. One at a time.
- Code: the ACHIEVEMENTS block right after `save()`/`load()`. `ACH` (the 12, with names/titles from the brief), `ACHD` = localStorage key `cc-achievements` `{got:{id:time},cards,tiles}`; kept apart from the hero roster so the many `storeAll` paths can't wipe it. Missing/broken key = nothing unlocked.
- Titles: `p.title` on the hero = an unlocked achievement id; `titleOf(p)` / `titleTag(p)`. Set with `ACT.achTitle` (writes the roster directly). Shown on the main-menu hero card, the board Menu hero card and the Heroes list.
- Hooks: `endBattle` win → First Blood, and Rival's Bane if any foe is a hero type (`e.b.hero`: Gauntlet and Proving Hall duels; board rivals are never fought directly, their fights are `simFight`). `playerFight` win → Tyrant Slayer (`spec.final`, board only, so the Shadow practice doesn't count) and Boss Breaker (boss round on round 10/20/30 only, per the brief; round 25 Heartwarden doesn't count). `cupEnd('won')`, `gauntEnd('clear')`, `ACT.craft`, `finishMatch` (Circuit Complete; Podium if top 3 in Race or Might), `gainExp`/`save` → Maxed Out (never the Colosseum practice hero). Card Shark counts the player's `playCard` plus a Pass the Buck play. Treasure Hunter counts landing on a Merchant's Rest tile and Fate 9 (merchant) / 11 (hidden cache) — counted on landing, buying not required. Story boards count for both counters.
- Old saves: `achScan()` runs ~1s after start and checks every hero: wins → First Blood, crowns → Tyrant Slayer + Boss Breaker, any cup won, Gauntlet Seal or signature → Gauntlet Champion + Rival's Bane, 2+ essences → Rival's Bane (the prologue skip gives only 1), lvl 30, signature, golds → Podium, matches → Circuit Complete. Boss Core or signature also → Boss Breaker (a Core can come from round 25 only, so this is slightly generous). Card / tile counters start at 0; there is no history for them.
- Banner `#achT`: pointer-events none, queued, 3.2s each (several at once from the old-save scan are grouped into one). Main menu gained one tile (now 11 tiles; the menu was already over the Standard's 4–6 before this).
- Version 1.11.0, service worker cache `cc-v8`. Hub news post is Kris's.
- Tested by script in headless Chromium, not by hand: each unlock via the real code path (fights won by zeroing enemy HP, Fate rolls forced to 9/11). Real play-testing by Kris still needed.
- **Rival's Bane and board rivals (Kris, 9 Dec):** fights against board rivals come in Phase 6 (grudge update + team-ups). Until then Rival's Bane counts hero-type foes only (Gauntlet, Proving Hall). In Phase 6: make sure the new rival fight unlocks it (the `endBattle` hook already fires if the rival is built as an `h_` hero foe; otherwise add `achUnlock('rival')` at that fight's win), and drop "(Gauntlet or Proving Hall)" from its description in `ACH`.

## 9 Dec 2026 · 1.12.0 · Daily 10-round circuit (Phase 2)
- Built on top of 1.11.0 (same branch): 1.11.0 wasn't merged to main yet.
- Code: the DAILY CIRCUIT block just before section 3. `dailyInfo(date)` = board (BOARDS rotate by day number, fixed order; there are 7 boards, not 8), rivals (names, classes, decks) and the daily code; `dailyDate()` = Europe/London date. `newMatch(def,story,daily)` → `dailySetup` sets `m.daily`, `m.rounds=10`, Normal, normal rivals. Boss: the existing `BOSSR[10]` (Gatekeeper); later boss rounds can't happen, `final` stays false, so no Tyrant/Cataclysm and no round 21–25 ramp.
- Seeding: `seeded(key,fn)` swaps `Math.random` for a date-seeded mulberry32 around one synchronous call, only when `G.m.daily`. Used for the starting card shuffle, the player's and rivals' Fate rolls and the enemy group (key = round + tile), and merchant stock in `shopVisit` (round + tile). Player dice, rival dice, rival card choices and fights stay random. Gear stock still filters out gear you own, so stock can differ a little between heroes.
- Parking: a circuit in progress goes in `m.daily.keep` (+ `keepV` hp/mp/limit), like Story; `dailyLeave` brings it back on finish or "Give up this run". Save & quit saves the daily with the parked circuit inside it. Starting a new normal circuit while a daily runs abandons both (warned).
- Finish: `finishMatch` → `dailyEnd`: podium K-Buks × 10/30, no treasure, rival card, tickets, `matches` or `golds`. Podium Finish achievement counts; Circuit Complete doesn't (it's for 30 rounds). Boss Breaker counts (it's a round 10 boss).
- Ranking (`dailyBetter`): boss kill time (`m.daily.t`, from `endBattle` → `res.t`; no boss kill ranks last), then rounds, then damage. Rounds is always 10 for now, so it never decides anything.
- Leaderboard: local only (`cc-daily`, last 30 days). No Firebase in this repo, so per the brief no backend was built. A shared leaderboard needs a backend (e.g. Firebase project + rules), submitting `{date, code, t, rounds, dmg}`, and some cheat protection.
- Version 1.12.0, service worker `cc-v9`. Hub news post is Kris's.

## 10 Dec 2026 · 1.13.0 · Circuit+ and retiring heroes (Phase 3)
- Stacked on 1.11.0 + 1.12.0 on the same branch (Kris said go ahead before the 1.12.0 merge).
- Code: the CIRCUIT+, HALL OF HEROES, HERO SOULS block just before section 3; `CPMAX`=5, `CP`={lv:2,hp:.1,kb:.25}, `SOULX`=2.
- Circuit+: `m.cp` (normal circuits only; `cpOf()` returns 0 in Story/Daily). Applied in one place, the top of `playerFight` (off +2/tier, hpm ×(1+.1·tier)), so fate fights, ambushes and boss rounds all get it and the round 30 Tyrant keeps its +10 on top. Fight K-Buks ×(1+.25·tier) in `playerFight`, podium K-Buks via `k` in `finishMatch`. Lap bonus, Lucky Find etc. unchanged. EXP is not boosted (only K-Buks per the brief); higher enemy levels already give more EXP, still under the Tyrant's `rwLvl` 40 reward cap.
- `p.cpWon` = highest tier whose Tyrant the hero beat while already Lv 30 before that fight (0 = normal). `cpNext` = cpWon+1 capped at 5; `p.cpSel` = tier chosen on the circuit screen. Beating a tier ≥1 auto-equips title `'cp'` ("Circuit+N Champion", N = cpWon), selectable with the achievement titles. Old saves: `migrate()` sets cpWon=0 for a Lv 30 hero with crowns>0 (we can't know their level at the old win).
- Retire (`ACT.retire`) now moves a snapshot to `cc-hall` (localStorage) and removes the hero from the roster; any circuit in progress ends. Lv 30 → one soul `{cls, from, to}`. Hall = Colosseum tab `aTab 'hall'`, read-only build view (`heroBuild`).
- Souls: `ACT.soulGive` → pick a hero without a soul → confirm → `p.soul = cls`, soul `to` set. `S().soul` → `#bSoul` button (also in the button-layout editor, key G). `skill(true)` runs that class's skill with `sig` forced off (Kris: no signature bonus on soul skills) and its own cooldown `p.soCd` = cd × PACE × 2. Class skills cost no MP, so "MP ×2" is 0 (Kris: double cooldown only). Soul use doesn't count for the Gauntlet "use your class skill" objective. A Jump soul keeps Jump's Cataclysm escape for any class (Kris: keep). Chi Prayer doesn't carry the Monk's chi-dodge escape; that's a Monk dodge, not the skill.
- Skill names in code: WHIRL (Whirlwind in descriptions), CHI PRAYER, METEOR, VOLLEY, JUMP, BULWARK. Soul text uses the code names.
- Version 1.13.0, service worker `cc-v10`. Hub news post is Kris's.

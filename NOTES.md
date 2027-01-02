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
8. **STORY MODE** (just before the input wiring) – `STORY` holds the six Prologue chapters (eight before the first-ten-minutes update): journal text, board path, goal, fate overrides (`fmap`), enemy groups (`comps`), scripted fights (`script`, and `first` for an opening fight). Chapters reuse the normal match engine; `G.m.story` marks a story match, `r.out` hides unused rivals, `RND(m)` gives the chapter's round count. Chapter 6 (`hallStart`/`storyBout`) runs Colosseum-style with `G.arena='story'`. Hero progress: `p.story` (chapters open past), `p.storyR` (chapters rewarded) and `p.storyDid` (chapters finished by playing). A circuit in progress is parked in `G.m.story.keep` and restored at the end.

## Design rules agreed so far
- Defeat: back to the Sanctuary, −25% gil, −20% distance. No auto-revive items.
- Cards: 15 to 20 card owned deck (rivals stay at 15), hand of 5, refill only what you used, 2 plays + 1 discard a turn. Vendor cards are temporary for the circuit. Traps are hidden; owners are immune. Dice cards are locked in before the roll.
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

## 11 Dec 2026 · 1.11.0 · Achievements (Phase 1 of the 9 Dec plan)
- Module sits right after `load()`: `ACH` (list), `achGet()` (in-memory `ACHD`), `achGive(id,quiet)`, `achAdd(counter)`, `achHero(p,a)` (grants from hero state), `achSweep()` (startup, old saves), `achShow()` (queued banner `#achT`), `achTitle(p)`, `achHTML(p)`, `ACT.achTitle(id)`. View `ach` in `renderTitle`.
- Storage: account-wide in the roster save, `a.ach = {u:{id:time}, n:{cards, treas}}`. `save()` writes `ACHD` into the roster and then runs `achHero(G.p,a)`, so state-based ones (level 30, signature, cups, Gauntlet Seal, crowns, golds, matches, Prologue, every class) unlock on the next save. Retiring a hero keeps achievements. Hero title: `p.title` (achievement id).
- Event hooks: `playerFight` win (First Blood, Boss Breaker on board boss rounds incl. 25, Tyrant Slayer), `cupFought` / `gauntFought` / `storyBout` wins, `playCard('me')` (Card Shark), `fate()` on Lucky Find / Merchant / Hidden Cache (Treasure Hunter), `finishMatch` top three on either podium (Podium Finish).
- Colosseum practice (`G.arena===true`) never counts: `achOK()`, and `save()` already skips it.
- Rival's Bane: the player never fights the board rivals directly (their fights are `simFight`), so it counts wins against rival heroes: Gauntlet duels and the Story hall challengers.
- Old saves can't know past card plays or treasure finds, so those two counters start at 0. A save that has crafted its signature also gets Boss Breaker and Gauntlet Champion (the recipe needs a Boss Core and the Seal).
- Tested headless (Playwright): fresh save, practice fight (no grants), 25 cards, 10 treasure tiles, boss rounds 10 and 30, circuit finish, Bronze Cup run, full Gauntlet, Story hall, signature craft, level 30, title equip + reload, old roster save (13/15 granted). No console errors. Battle code not touched. Not play-tested by hand.


## 12 Dec 2026 · 1.12.0 · Rival & class dialogue
- Lines come from the Drive doc "Crystal Circuit – Rival & Class Dialogue Scripts" (12 Dec). All in one `LINES` object right after `PRIZE` in DATA: eight rival voices (by name), seven class bark sets (incl. **Cleric**, ready for that phase; `{skill}` fills from `CLASSES.cleric.skill.n`), three deck sets (`play` / `onPlayer` map card ids to lines), Gauntlet herald lines and boss-round lines.
- (From 1.27.0 board speech is a chat line, not a bubble.) Engine: `rivSay(k,trigger,vars,arr)` = board speech bubble over a rival's pawn (`drawSay`, drawn at the end of `drawBoard`). `quote(name,col,txt,key)` = the same line inside a card (used whenever a card is already on screen: cards played on you, traps you spring, passed fights, your defeat, boss rounds, podium). `bark(e,trigger,chance)` = fight bubbles over hero-class foes (`drawBarks`, screen space so it never runs off the edge).
- Doc rules kept: one rival line per turn on the board (`turnKey` + `SAID`; a rare line can replace a frequent one), `FREQ` chances (doubles and cardPlay 30%, takeLead and fallBehind 40%, everything else always), no speaker repeats their last line (`SAYLAST`).
- Hooks: `standCheck` (lead / last place), `grudgeCheck` (first time you're a rival's top grudge, needs grudge ≥ 3), `wipeCheck` (`r.wipeNew` set in `simFight`; boss-round wipes are cleared, they have their own lines), `trapTalk` (victim complains or a Trapper owner gloats), `HOSTRES` (Ward / Mirror blocks → countered). Gauntlet: `gauntSay(R)` picks the next opponent's intro and the herald's cash-out line, the fall line rides on `G.gauntLast.q`. Battle `spec.names` gives foes a speaker name (Gauntlet rivals, Proving Hall's Wren / Corvin / Hask).
- Settings: **Rival chatter** On/Off (`SET.chat`, on by default). Story chapters stay silent (their rivals aren't the eight).
- Heroes have no names yet, so `{player}` becomes the class name ("Oi, Warrior."). A hero-name field would fix that.
- Not voiced: the player's own avatar (the doc says optional).
- 1.12.1: rival-vs-rival cards reuse the attacker's deck `onPlayer` lines with `{player}` set to the target rival (`cardOnRival`, 50%); a rival-to-rival Pass the Buck falls back to the Speedster taunt if the receiver doesn't speak.
- Tested headless (Playwright): a full 30-round circuit with auto-play, round 30 Tyrant + podium, Gauntlet fight 1 (intro, fightStart, defeat bark, herald cash-out line). No console errors. Not play-tested by hand.

### Character portraits (planned, Kris 12 Dec; added in 1.14.1)
- Every speech spot already has a round portrait slot: board bubbles, fight barks and card quotes. Until art exists it shows the speaker's initial on their colour.
- To add art: put square images in a `portraits/` folder (pixel art, e.g. 64×64 PNG, face centred, it's cropped to a circle) and list them in `PORTRAITS`, e.g. `Brann:'portraits/brann.png'`. They appear everywhere at once. Add the files to `CORE` in `sw.js` and bump its `VERSION` so they work offline.
- Keys needed: Brann, Sera, Ilko, Maeve, Dax, Orla, Tobin, Vessa; Wren, Corvin, Hask (Proving Hall); `herald` (Gauntlet Herald). Class keys (warrior … cleric) are the fallback for any nameless class hero.
- Kralnu originals live in the private kralnu-originals repo; copy finished portraits across (or embed as data URIs if keeping the game a single file matters more).

## 12 Dec 2026 · 1.13.0 · Sound kit
- **Kris (12 Dec): free sounds only in this public repo for now.** Only the 5 CC0 files are in `audio/` and `AUD_HAVE`. The paid Humble sounds (and the two "free (check source)" ones, `boss_warning_loop` and `gem_link`) were encoded and every hook is wired, but they're held back until Kris decides on the licences. To add them: drop the .ogg/.m4a pairs in `audio/`, add the names to `AUD_HAVE`, and add the packs back to Credits.
- **Audio engine** (`AUD`, right after `applySet`): sound effects are fetched at start-up, decoded on the first tap (needed for iPhone) and played from memory with Web Audio (`SND(name,{v,r,jit,gap,max,d})`). Old synth beeps (`tone`) are only a fallback if a file is missing. Music is picked by `AUD.want()` from what's on screen, checked every 0.4s, so no screen needs its own music hook. Short loops (`buf:1` in `MUSIC`) are decoded and loop gaplessly; long tracks play through an `<audio>` element so a 4-minute track doesn't sit in memory.
- **Files**: `audio/<name>.ogg` (Chrome, Firefox, Android) and `.m4a` (Safari, iPhone); each browser fetches one format. `AUD_HAVE` lists what's in the folder. Encoded from the Drive kit with leading silence trimmed (so hits land instantly) and levels evened out: SFX mono 44.1 kHz (Vorbis q3 / AAC 64k), music stereo (Vorbis q3 / AAC 128k). 40 MB of WAVs → about 1.7 MB per format.
- **Caching**: `AUD.cacheAll()` puts the whole kit in cache `ccaud-1` in the background. It is not named `cc-...`, so game updates and Get Latest Version don't throw it away. `sw.js` serves `/audio/` from that cache and cuts byte ranges for `<audio>` (Safari needs 206 replies). SW cache `cc-v11`.
- **Hooks**: pop-up cards get a sound by title (`CARDSND`); board steps/landing in `moveTok`; cards in `playCard`, `drawUp`, `ACT.cardDisc/hand`; combat in `swingHit`, `hitEnemy`, `hurtPlayer`, dodge/guard in `upPlayer`, `skill`, `cast`, `limitBreak`, `useItem`; shop/forge/equip/sockets/crafting by wrapping `ACT` (block before the click handler); Colosseum bell/cheer/boo, Gauntlet objective/essence/cash-out/fall, cup win.
- **Settings**: `SET.mv` / `SET.sv` (0-1), sliders from `audHTML()` above the settings tiles in both settings screens. `SET.sound` is still the master switch.
- **Missing (over Drive's 10 MB download limit for the connector):** `cosmic_theme` (title loop), `board_calm`, `board_tense` (rounds 21+), `battle`, `boss_battle`, `gauntlet`, `colosseum_crowd_loop` (cup fights). The code already plays them once they're encoded into `audio/` and added to `AUD_HAVE`. Until then those moments are silent (the menu plays the `main_menu` jingle once).
- **Not used yet:** `countdown`, `dice_shake`. Ice and heal spells are stand-ins (per the kit's sound list).
- **Licences:** `boss_warning_loop` (SFX Loops) and `gem_link` (RPG Sound Pack) are marked "free (check source)" in the kit list; check before a public release.

## 12 Dec 2026 · 1.13.1 · Full sound kit
- Kris (12 Dec): licences are fine, add everything. All 61 kit files are in `audio/` (ogg + m4a) and `AUD_HAVE`; per-sound packs and licences in `CREDITS.md`, packs listed in the in-game Credits. SW cache `cc-v12` (the sound cache `ccaud-1` is unchanged; new files are added to it on the next visit).
- Still missing (over Drive's 10 MB connector limit): `cosmic_theme`, `board_calm`, `board_tense`, `battle`, `boss_battle`, `gauntlet`, `colosseum_crowd_loop`. Not in CREDITS.md until they're added (cosmic_theme, board_calm, board_tense and gauntlet are Andrey Sitkov music).

## 12 Dec 2026 · 1.13.2 · Stand-in music
- The 7 big Crystal Circuit tracks are still missing, so `MUSIC` points at stand-ins from kralnu-vault: title `main_theme` (Starter Kit), board `adventure_loop` (Starter Kit), rounds 21+ `dark_rising` (Starter Kit), fights `battle_fantasy_loop` (Starter Kit), bosses `boss_battle_loop` (30 Times to Remember's boss_battle), Gauntlet `heroic_fantasy_loop` (Starter Kit), Cup crowd `crowd_cheer_loop` (Fairway Tales). All in CREDITS.md.
- Kris will export the real tracks (cosmic_theme, board_calm, board_tense, battle, boss_battle, gauntlet, colosseum_crowd_loop) as OGG from his laptop. To swap: encode into `audio/`, add to `AUD_HAVE`, point `MUSIC` back at them, update CREDITS.md (four are Andrey Sitkov music), and remove stand-ins nobody uses.
- Long tracks are no longer pre-cached by `cacheAll()` (it skipped ~10 MB of music on the first visit); the service worker caches each one the first time it plays.

## 19 Dec 2026 · 1.14.0 · Daily Circuit, Circuit+ and retiring heroes (Phases 2 and 3)
- Merged from the 9-10 Dec branch `ccr-821f0af5-4zei1t` (its own 1.12.0 / 1.13.0, never released; don't confuse them with the live 1.12.0 dialogue and 1.13.0 sound). That branch had its own achievements module: **dropped**, the live 1.11.0 one (15 achievements, `ACH` / `achGive` / `achAdd`) is the only one. Where the branch notes below say `achUnlock` / `achTitle` pickers, it's the live module. A second Circuit+ build from 11 Dec (cap +10) never reached GitHub; cap stays +5.
- Kris, 11 Dec: retiring below Lv 30 passes 25% of EXP on. `RETIRE_EXP`, `totalExp(p)`, stored as `a.expBank` in the roster save and spent in full by the next `ACT.cls` hero (Lv 20 → about Lv 11). Lv 30 gives a soul and no EXP. The level is from Kris, the 25% was Claude's number.
- Daily sits at the top of Start a circuit, not on the main menu (Standard: modes go under Play). Rivals give their podium lines there too (`finQuotes`).
- Sounds added to soul skills and Jump. `titleOf` is an alias of `achTitle`, which knows the `'cp'` title.
- Fixed, live before this: `#tbox .tiles` CSS was taken over by the 1.13.0 volume sliders (one-column menus); `rollBtn` stayed disabled after a circuit ended until a reload (`enterMatch` now resets it); the ramp warning printed `${ramp}` literally.
- Tested headless: a save from the live 1.13.2, a full daily with a circuit parked behind it, a full 30-round Circuit+1, both kinds of retirement, the EXP bank, giving a soul, all six soul skills in a fight. Fights were won by script, so **tier difficulty, daily feel and soul balance are not play-tested**.
- Service worker `cc-v14`. Next: Phase 4 (Retired Heroes Tournament, main circuit duels), Phase 5 Cleric, Phase 6 grudge update + team-ups.

### Daily Circuit details (from the branch)
- Code: the DAILY CIRCUIT block just before section 3. `dailyInfo(date)` = board (BOARDS rotate by day number, fixed order; there are 7 boards, not 8), rivals (names, classes, decks) and the daily code; `dailyDate()` = Europe/London date. `newMatch(def,story,daily)` → `dailySetup` sets `m.daily`, `m.rounds=10`, Normal, normal rivals. Boss: the existing `BOSSR[10]` (Gatekeeper); later boss rounds can't happen, `final` stays false, so no Tyrant/Cataclysm and no round 21–25 ramp.
- Seeding: `seeded(key,fn)` swaps `Math.random` for a date-seeded mulberry32 around one synchronous call, only when `G.m.daily`. Used for the starting card shuffle, the player's and rivals' Fate rolls and the enemy group (key = round + tile), and merchant stock in `shopVisit` (round + tile). Player dice, rival dice, rival card choices and fights stay random. Gear stock still filters out gear you own, so stock can differ a little between heroes.
- Parking: a circuit in progress goes in `m.daily.keep` (+ `keepV` hp/mp/limit), like Story; `dailyLeave` brings it back on finish or "Give up this run". Save & quit saves the daily with the parked circuit inside it. Starting a new normal circuit while a daily runs abandons both (warned).
- Finish: `finishMatch` → `dailyEnd`: podium K-Buks × 10/30, no treasure, rival card, tickets, `matches` or `golds`. Podium Finish achievement counts; Circuit Complete doesn't (it's for 30 rounds). Boss Breaker counts (it's a round 10 boss).
- Ranking (`dailyBetter`): boss kill time (`m.daily.t`, from `endBattle` → `res.t`; no boss kill ranks last), then rounds, then damage. Rounds is always 10 for now, so it never decides anything.
- Leaderboard: local only (`cc-daily`, last 30 days). No Firebase in this repo, so per the brief no backend was built. A shared leaderboard needs a backend (e.g. Firebase project + rules), submitting `{date, code, t, rounds, dmg}`, and some cheat protection.

### Circuit+, Hall and Souls details (from the branch)
- Code: the CIRCUIT+, HALL OF HEROES, HERO SOULS block just before section 3; `CPMAX`=5, `CP`={lv:2,hp:.1,kb:.25}, `SOULX`=2.
- Circuit+: `m.cp` (normal circuits only; `cpOf()` returns 0 in Story/Daily). Applied in one place, the top of `playerFight` (off +2/tier, hpm ×(1+.1·tier)), so fate fights, ambushes and boss rounds all get it and the round 30 Tyrant keeps its +10 on top. Fight K-Buks ×(1+.25·tier) in `playerFight`, podium K-Buks via `k` in `finishMatch`. Lap bonus, Lucky Find etc. unchanged. EXP is not boosted (only K-Buks per the brief); higher enemy levels already give more EXP, still under the Tyrant's `rwLvl` 40 reward cap.
- `p.cpWon` = highest tier whose Tyrant the hero beat while already Lv 30 before that fight (0 = normal). `cpNext` = cpWon+1 capped at 5; `p.cpSel` = tier chosen on the circuit screen. Beating a tier ≥1 auto-equips title `'cp'` ("Circuit+N Champion", N = cpWon), selectable with the achievement titles. Old saves: `migrate()` sets cpWon=0 for a Lv 30 hero with crowns>0 (we can't know their level at the old win).
- Retire (`ACT.retire`) now moves a snapshot to `cc-hall` (localStorage) and removes the hero from the roster; any circuit in progress ends. Lv 30 → one soul `{cls, from, to}`. Hall = Colosseum tab `aTab 'hall'`, read-only build view (`heroBuild`).
- Souls: `ACT.soulGive` → pick a hero without a soul → confirm → `p.soul = cls`, soul `to` set. `S().soul` → `#bSoul` button (also in the button-layout editor, key G). `skill(true)` runs that class's skill with `sig` forced off (Kris: no signature bonus on soul skills) and its own cooldown `p.soCd` = cd × PACE × 2. Class skills cost no MP, so "MP ×2" is 0 (Kris: double cooldown only). Soul use doesn't count for the Gauntlet "use your class skill" objective. A Jump soul keeps Jump's Cataclysm escape for any class (Kris: keep). Chi Prayer doesn't carry the Monk's chi-dodge escape; that's a Monk dodge, not the skill.
- Skill names in code: WHIRL (Whirlwind in descriptions), CHI PRAYER, METEOR, VOLLEY, JUMP, BULWARK. Soul text uses the code names.

## 19 Dec 2026 · 1.14.1 · Character portraits
- 18 portraits (64×64 PNG, made with Gemini) in `portraits/`, listed in `PORTRAITS` and in `CORE` in `sw.js` (cache `cc-v15`). Loaded at start-up so the first speech bubble doesn't flash an initial.
- **No Cleric portrait on purpose**: held back until the class arrives in Phase 5. Add the `cleric` key, the file and the `CORE` entry then.
- AIs on this project, for the credits: Claude (build), Gemini (art and imagery), Muse (producer).

## 19 Dec 2026 · 1.14.2 · Key art
- Made with Gemini, resized for the game, in `art/`: `lineup.webp` (title screen, `#tartHero`), `board.webp` (behind every other menu, `#tartBoard`), one `<class>.webp` per class (class picker, `menuTile` option `art`), `lineup-pixel.webp` (What's new). All in `CORE` (cache `cc-v16`).
- `art/share.jpg` is the social preview (`og:image`) only, so it is **not** in `CORE`.
- Never caption the line-up as "all classes": it gets rebuilt when the roster grows.
- The full-size originals and the promo reel cover are not in this repo.

## 19 Dec 2026 · 1.14.3 · Matching class art
- Six class portraits and the Lancer and Ranger paintings replaced (same filenames, cache `cc-v17`). Lancer and Ranger are now women in both, matching the line-up.

## 20 Dec 2026 · 1.15.0 · Main circuit duels and the Retired Heroes Tournament (Phase 4)
Built from Muse's Phase 4 brief, with Kris's changes (20 Dec):
- **No tile ownership in this game**, so the brief's "rival's tile" rules became: Pickpocket or Pass the Buck +25, any other hostile card +20, your trap catching them +10, Ward/Mirror on their card +10 (`DUEL`, `duelAdd`).
- **"Tiles gained that turn"** is always 0 at the start of a turn, so it's the tiles from the loser's last move (`d0` on `G.m` and each rival). The normal 20% defeat loss and 25% K-Buks loss do not apply.
- **Prize fights cost a ticket**, only between circuits, and only against heroes no more than 5 levels below you (`prizeWhy`), so they can't be farmed.
- **Duels are in the Daily and Story too.** Under 200 Kb you can't decline. Retired heroes keep their deck in the snapshot, but it does nothing in fights.

How it works:
- `r.duel` (0-100) is separate from `ps.grudge`, which still only decides who rivals aim cards at. `duelCheck()` runs in `restOfRound` after the round ticks over, one challenge per turn. `G.duel` is on during the fight: Gauntlet enemy rates (`growth()`), no save, no card buffs, and HP, MP, Limit and Might damage are put back afterwards. Circuit+ bonuses don't apply.
- Hall section: `HALL`, `TEND`, `applyBuild` (Gauntlet hero foe scaled by the hero's real stats against plain shop gear for their level), `heroCast` (their spells, from their own MP), `G.hd` (duel), `G.trn` (tournament), `hallPark`/`hallBack` (the live hero is parked; saving is off, `G.arena='hall'`).
- `p.last5` records [share of foes' health dealt, share of own health lost] for the last five real fights. `tendOf`: ratio over .6 aggressive, under .25 defensive, else balanced. Heroes retired before 1.15.0 have none, so they fight balanced.
- Two retired heroes fight each other with `e.foe` set on both (`B.duo`). Skipping runs the same fight silently (`QUIET`, `simDuo`). `HALL.even` is per-class damage tuning **for those fights only**, set by simulation so no class always wins (about 43-57% each). It never touches a fight you play.
- Not carried over in hero-v-hero: thorns, dodge and Limit perks, stagger, accessories beyond their stats. Crit and life drain only count when two retired heroes fight each other.
- Player-facing numbers (gauge, 300/200/500/2,000 Kb) are from the brief. Kris has **not play-tested** this: duel difficulty (`DUEL.react`), how often duels come up, and retired-hero difficulty are the things to check.
- Rival's Bane now also counts circuit duels. Service worker `cc-v18`. Next: Phase 5 Cleric, then Phase 6 grudge update and team-ups.

## 20 Dec 2026 · 1.16.0 · Menu overhaul (brief by Kris and Muse)
- **Code:** section 6b (`deckMount`, `equipMount`, `skyMount`). `renderMenu()` still draws the header, then hands the body to these for tabs `deck`, `equip` and `gems` (titled Enhance). `#menu.fs` = full screen. They measure themselves, so the menu must be visible first.
- **Dragging:** one shared pointer drag (`DG`, `dragStart`). Nothing is rebuilt while `DG` is set. Storage uses `touch-action:pan-x`: a sideways swipe goes to the browser (pointercancel), a vertical move or a 260ms hold lifts the card.
- **Deck:** `DECKMIN` 15, `DECKMAX` 20, `deckShort(p)` is the one check (empty string = fine). While the deck on screen is short, `G.dkO` holds the last good deck and `save()` writes that instead. Rival decks unchanged at 15.
- **Equip preview:** `statsWith(slot,id)` works on a copy of the hero, including gems that would pop out.
- **Enhance:** stars have fixed homes per gem (`SKY.home`), sockets run round the piece (`SKY.so`), snap radius 62px.
- **Icons:** `gear/*.webp`, cut from the supplied PNGs (backgrounds removed). File names come from item names (`slug`), so renaming an item means renaming its file. Weapon tiers are one painting per class tinted by `TIERW`.
- **Accessories:** `pendant` hpm .12, `luck` crit .1 (adds to a weapon's `CRIT` .15), `bell` limit 1.25, `glove` kb .2. The glove covers fights on the board only: cups, the Gauntlet and the flat duel prize are untouched. Not play-tested for balance.
- `S().crit` is now a chance (0, .1, .15, .25), not a flag.

## 20 Dec 2026 · 1.16.1 · Loading splash, menu music in sync
- `#splash` is the first thing in `<body>`, so it paints before the script runs. Flow: `splStart` → `AUD.preload('main_theme')` → `splAuto` (sound already allowed?) → `splGo`, or `splAsk` ("Tap to enter") → `splGo` on tap. `splEnd` lifts it. `AUD.auto()` does nothing while `SPL.on`.
- `SPL.max` 5000ms only applies while loading. Once the track is ready the splash waits for the tap. Muted or music at 0: no wait, no tap. A small inline script removes the splash after 9s if the main script never started.
- Safari (.m4a) downloads the whole track before it counts as ready, because iPhones won't buffer an `<audio>` element before a tap. Others wait for `canplaythrough`.
- The jingle was `main_menu` (played once per visit before `main_theme`). No longer loaded or cached; the two files are still in `audio/`, unused.

## 20 Dec 2026 · 1.16.2 · Polish bucket 1 (menu audit by Muse)
- **Glare:** it was the animated crystal in `drawTitle()`, drawn on the canvas behind every title sub-menu. It now only draws on the title screen (`#title.home`).
- **Settings:** `settingsHTML()` is the only Settings screen; both menus print it. The old pop-up version (`ACT.settings`) was unused and is gone.
- **Closing:** `card(title,html,btns,x)`: give `x` (the answer to return) and the pop-up gets a ✕ and closes on Escape. Only use it where dismissing is harmless. `#card` now sits above `#menu`. Sub-screens of the in-circuit menu have a labelled ← only; the menu itself has ✕ only.
- **Sockets:** `sockTxt(layout)` returns drawn pips (HTML), not text.
- **Names:** Forge (merchant: temper, reinforce, bore) and Crafting (signature weapons) are two different things and keep their own names. How to Play explains both.
- **Not built:** a save code. The brief mentions one, but the game has never had one.
- Permanent cards can't be bought (merchant cards are temporary), so the empty storage line only says to win them.

## 20 Dec 2026 · 1.17.0 · Polish bucket 2 (brief by Muse, rule by Kris)
- **The rule:** one way to equip, one way to socket, everywhere. Never add a dropdown or list for gear or gems: call `openGear({p,tab,back,free,done})` (section 6c). `p` is a stand-in hero that owns whatever may be chosen. It becomes `G.p` until the player goes back, then `done(p)` gets it. `save()` does nothing while `G.gs` is set, so a stand-in can never overwrite a real hero.
- **Shared parts:** `dollHTML`, `statGrid` (Equip and Forge), `miniGear`, `gearPanel`, `gemList`, `bar`, `face`, `matIco`.
- **Practice:** `arenaComp()` picks the group when the screen is shown and the fight uses that same group; a new one is picked after. Foes are monsters with no paintings or gear, so `foePreview()` draws them with the battle's own `drawEnemy()` by borrowing `ctx` and `B` for a moment. A gem can only be in one socket, like on a real hero (the old dropdowns allowed copies), so the default armour gems changed.
- **Crafting:** fill = ingredients owned / needed, counted per ingredient up to its need. `SIGY` holds where each painting starts and ends in its frame. New signature art needs new numbers there.
- **Custom board:** `customCheck()` does the friendly checks; `parsePath()` is unchanged so boards already in progress still load. Being one tile from the start counts as closed.
- **How to Play** is data in `HOW()`: five tabs (the brief's four, plus Modes for Circuit+, Hall, Daily, Heroes and Achievements).
- Not touched: Shop and battle report.

## 21 Dec 2026 · 1.18.0 · Creature visual overhaul (brief by Muse, art by Kris with Gemini)
- **"Gemini paints, code animates."** `creatures/*.webp` (12 files, 244 KB, cached by the service worker). `CRE` (section 7a end) holds each painting's content box `b` (0..1 of its square), its phone size `px` (longest side on a 390px screen) and `fl` (floats above its shadow). Sizes: smalls 48, Mire Shell 50, Brute 64, Lock Warden 95, Warden 100, Gatekeeper 105, Hexarch 108, Tyrant 120.
- **Hitboxes untouched.** Paintings are feet-anchored like the hero sprites: the bottom of the painting sits on the ground shadow at `e.y+r*.9`, so the shadow still marks the true hitbox. A shot that clips a creature's head but not its shadow misses (same as on heroes).
- `drawCre()` does all the animation (idle squash, walk hop, lean toward you, wind-up pull-back, lunge for 0.22s after a wind-up, dash blur, death shrink and drift). It falls back to the old code-drawn shapes until an image loads, so nothing breaks offline or on a slow first load.
- Tints and the element rim are small copies made once per creature (`creTint`, `creRim`) and cached. Every creature gets a rim in its element colour (region creatures take the region's; fixed ones their own). Tyrant's Shadow is the Tyrant with a dark violet tint; the Heartwarden reuses the Warden as is.
- `creBox(e)` is the one place that says where a painting stands: HP bars, boss names and the wind-up ring use it. The target marker is now a ring on the ground at the hitbox.
- `drawBattle` draws shadows first, then everyone sorted by depth (the hero in among them), then all bars on top.
- `creSpread(dt)` keeps hitboxes from overlapping (gap of 14 units). Bigger foes are pushed less; nothing mid-wind-up, dashing or leaping is pushed. No damage, speed or AI numbers changed.
- `foePreview` (Practice) now lays the group out by painting size and fits it in the frame.
- Hero sprites, projectiles, zones and telegraphs are unchanged this pass.

## 21 Dec 2026 · 1.18.1 · Pack spread (note from Muse's live check)
- Muse saw two Cinders overlapping in Practice. Packs never overlap at spawn (always 130 units apart), and hitboxes never overlapped: it was the paintings, which are about twice as wide as the hitboxes.
- `CRE_GAP` (next to `creSpread`) is now the single tuning number: 14 → 24. Measured over 40 fights each (damage taken in 4 s standing still, Cinders+Wisp / 3 Brutes / Gloops+Dart+Cinder): 14 = 117/60/174, 24 = 122/47/190, 30 = 152/45/178. 30 made Cinder packs noticeably harder, so 24 it is.
- Still intended: creatures mid-wind-up, dashing or leaping are never pushed (it would move their telegraph). Cinders also run right up to you before blowing up, so one overlapping the hero is the attack, not a bug.

## 21 Dec 2026 · 1.18.2 · Tyrant redesign (brief by Muse, art by Kris with Gemini)
- `creatures/crystal-tyrant-v2.webp` replaces the pink star; `creatures/tyrants-shadow.webp` is the Shadow's own painting (`CRE.tyshadow`, chosen by `creOf(e)` from the label). The old tint is gone. Both 135px on a 390px phone, standing on the ground (no longer floating). Hitbox unchanged.
- `hx/hy` = where the heart sits in the painting; `core` = its glow colour. The glow beats faster as HP falls (3 to 8 a second, cheap: one gradient a frame).
- Rims: the Shadow always glows red (`rim`), the Tyrant's element glow is kept faint (35%). The Shadow's orbiting crystals are dark red.
- Player text stays spoiler-light: What's New only says "The final boss looks the part."
- Camera: in boss fights (not duels) the view target moves up so a boss's painting top and HP bar clear the top bar (104px), limited so the hero stays above the bottom controls (250px). View only.

## 21 Dec 2026 · 1.19.0 · Installable builds: Android APK + Linux .deb/AppImage (brief by Muse, designed by Kris)
- **Approach:** the Dev Lab route (Kralnu Standard): `apps/android` is Capacitor 8 with the whole game inside the APK; `apps/linux` is Electron 45 (AppImage + .deb, x86_64). One codebase: both copy the website in with `apps/shared/stage.mjs`. Full details and build steps in `apps/README.md`.
- **Releases:** `.github/workflows/apps.yml` builds/tests on every push touching `version.json` or `apps/`, and publishes GitHub Release `vX.Y.Z` (APK, .deb, AppImage, SHA256SUMS.txt) from main only, and only with the signing secrets `CC_KEYSTORE_BASE64`, `CC_KEYSTORE_PASSWORD`, `CC_KEY_ALIAS`. Kris makes and backs up the key: `apps/SIGNING.md`. The Dev Lab key can't be reused (it only exists as a GitHub secret).
- **Saves don't carry** between the browser and the apps (separate storage). Said on first launch in the app (`cc-app-hello`), in the Android prompt and on the download page. A save code to move progress would be a separate job.
- **Updates:** the apps check the newest GitHub Release (not `version.json`) and update themselves: Android `CcUpdater` (port of the Dev Lab UpdaterPlugin: only `github.com/kralnu90/crystal-circuit/releases/download/…apk`, SHA-256 from the asset digest, Android's installer); Linux `updater.js` (pkexec apt for the .deb, self-replace for the AppImage). The first install of each is by hand.
- **Game side** (`index.html`): `window.CCAPP` in `<head>`; no service worker or music pre-cache in the apps; Install hidden; "Get the app" chip (More) for browsers except iPhone; `cc-apps` script (release lookup, Android web prompt once, `cc-apk-prompt`; app save note); `kg-update` runs `appUpdate()` in the apps.
- **Android prompt:** website only, Android phone browser only (`/Android/` + touch), never in the installed web app, iPhone, computers or the apps; once ever (either button); only when the newest release has an APK. Install steps match Chrome's file warning, "Allow from this source" and Play Protect's unrecognised-developer / scan wording as of Dec 2026.
- **Fonts:** Cinzel and Signika (Inter until 1.28.0) trimmed to Latin + the used weights, `apps/shared/fonts` (83 KB, OFL licence files beside them, credited in CREDITS.md). The apps swap the Google Fonts link for `fonts/fonts.css`.
- **Privacy checks:** Electron's spell-check dictionary download from Google is switched off (`session-created`); with that, the Linux app's only network use is the GitHub release check. Android: only INTERNET and REQUEST_INSTALL_PACKAGES (plus androidx's private DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION), advertising permissions stripped.
- **Android full screen:** status and navigation bars hidden (swipe to peek), display cutouts kept clear by margins on the WebView; portrait like the web manifest.
- **Website offline fix:** `sw.js`'s CORE list now includes the six hero sprites (`sprites/`). Before, the website only cached them once a fight had loaded them, so a fresh offline visit could miss them.
- **Google developer verification:** planned worldwide from 2027 for apps from outside the Play Store. Until then UK installs work as now. Decided 21 Dec 2026: deferred (no need before the rollout reaches the UK); revisit then. Registering means the Android Developer Console (one-time fee, ID) with package `com.kralnugames.crystalcircuit` + the key's SHA-256: see SIGNING.md.

## 22 Dec 2026 · 1.19.1 · The real music (Kris's kit, `Game Kits/Crystal Circuit` on his laptop)
- The seven stand-ins are replaced (files removed): title `cosmic_theme` (Andrey Sitkov, Pack 49 Arpeggios), board `board_calm` (77 Synthscapes), board rounds 21+ `board_tense` (Pack 17 Synth music), fights `battle` and boss fights `boss_battle` (Fantasy Ultimate Music Collection; different tracks from the stand-ins), Gauntlet `gauntlet` (Pack 60 Battle), Cup crowd `colosseum_crowd_loop` (Sports Sound Effects Bundle). Sources from the kit's sound list.
- Encoding from the WAVs: trailing silence trimmed (0.25 s kept, so fade-outs stay but loops don't sit in silence), turned down to -18 LUFS like the stand-ins (gain only, no compression; peaks -4 to -8 dBTP), 44.1 kHz stereo, Vorbis 112k + AAC 128k, no embedded cover art.
- The apps get it automatically: version.json changed, so the workflow publishes v1.19.1 and the installed apps offer the update.

## 22 Dec 2026 · 1.20.0 · Whispers & tip bits (brief and words by Muse, from Kris's direction)
- All the text is in `LORE` (section 7a end). Spoiler-light by design: it alludes to the master, his court and the crafted weapon and never says how he fights. Keep new lines to that.
- **Letters:** `loreFind()` after a tile's fate on the main circuit (not Story, not Daily): from round 3, at most one per circuit, 5% a landing. Found count is shared by all heroes: `loadAll().lore.letters` (0-5; missing = 0, so old saves migrate). Shown at the end of Felix's journal (`loreJournal()`).
- **Whispers:** loading screen (1 in 3 visits; an inline copy of the seven lines sits by the splash), board idle (40 s without input, decided once per circuit, half the time), before a boss (30%, not the Gatekeeper, who has his own line).
- **Rivals:** Brann, Sera, Ilko, Maeve each have one line in `LORE.rivals`; `rivSay` swaps it in about 1 in 20 on start/doubles/takeLead/fallBehind/buckReceived, once per rival per circuit. The Herald's line replaces his cash-out line 8% of the time.
- **Place lines:** Crafting (signature weapon), Hall of Heroes, the Gatekeeper's round 10 card, the retire confirmation.
- **Tips:** How to Play shows one of `LORE.tips` each time it's drawn. Two are reworded from the draft to match the game: the Tyrant fights at any level (it's Circuit+ that needs level 30), and a Hero Soul comes from retiring a level 30 hero.
- **Parked for the endgame build** (used in 1.21.0: both tips are back in `LORE.tips`, the court line is in the invitation letter) (Unworthy / King's Board / Hero Soul journey / Herald invitation, Kris 22 Dec: its own build, after this one):
  - King's Board unlock line, not placed anywhere yet: "The court is assembled. The master is waiting."
  - The draft's original tips, which only become true once the endgame ships. Swap them back in for the reworded ones in `LORE.tips` then: "Reach level 30 before round 30, or the master will not deign to face you." and "A Hero Soul is earned, not given. The final journey proves it."
- **Acknowledgement ladder:** `ackCheck()` at the start of a main circuit (not Story/Daily): the highest of 25/28/30 the hero has reached that hasn't spoken yet; saved on the hero as `p.ack` (missing = 0). A hero made above a threshold hears only the highest. Existing level 30 heroes hear the level 30 line once on their next circuit. Overlay `.ack`, tap to skip; the rival's opening line waits for it.

## 22 Dec 2026 · 1.21.0 · The endgame ladder (brief by Kris and Muse, 21 Dec, plus Kris's invitation addendum, 22 Dec)
Code: the block after `LORE` headed "THE ENDGAME LADDER (1.21.0)", plus hooks in `bossRound`, `restOfRound`, `doRoll`, `lapBonus`, `newMatch`, `gainExp`, `ackCheck`, `loreFind`, `renderTitle`, `ACT.retire` and `hallHTML`. Tests: `t21.py` in the test kit.
- **Unworthy.** `bossRound` on round 30 (`final`) with the hero below Lv 30 shows "The master of the circuit deems you unworthy!" and runs `unworthy()`: the Gatekeeper at `UNW.off` = +8 levels (plus gear levels, plus Circuit+ levels through `playerFight`), twice, no heal between (HP and MP carry). Each win pays as a normal boss round (EXP, K-Buks, Boss Core). Lose either: the normal defeat card and the circuit carries on to its end as before. Win both: the hidden achievement `unworthy` (title "The Unworthy"). No `final` flag, so no Tyrant crown, no `cpWin`, no Tyrant achievement. The rivals still simulate their round 30 fight as before. Daily (boss on round 10) and Story are untouched. Level is checked when the round 30 card opens.
  - Why +8: the brief asks for round 30 strength. The Tyrant is +10 for one fight; this is two fights with no rest, against a boss with a simpler moveset, so +8 sits between the Heartwarden (+5) and the Tyrant. Kris/Muse to judge in play.
- **The King's Board.** `m.kb = {stage, journey, keep, keepV}` on a 16-tile board (`KBOARD`, R4 D4 L4 U4), always Normal, no rivals (all `out`), no Circuit+. Run it like the Daily: the circuit in progress is kept in `keep` and comes back after (`kbLeave`). Each round: your turn as usual (cards, dice, Merchant to shop and forge), but no Fate Die, no Sanctuary heal and no lap K-Buks or heal. At the end of each round `kbRound()` fights the next of `KB`:
  - Gatekeeper +6 · Lock Warden +7 (×2.6 HP, ×1.35 attack: its base stats are a Story tutorial's) · Storm Hexarch with two Darts +8 · Heartwarden (warden with two Cinders, the round 25 comp) +9 · Crystal Tyrant +10 with ×1.15 attack and `final`, exactly the round 30 fight. Gear levels are added to each, as on the circuit.
  - Heartwarden instead of the plain Warden: it's the circuit's own round 25 guardian and already named in game, where the plain Warden only exists in Practice with Gloops. That keeps the court to the circuit's own bosses plus the Lock Warden the brief asked for.
  - Between fights: Mend (+40% HP and MP, `KBHEAL`) or one of two random blessings from Barrier, Surge, Berserk and Opening (the card effects, added to `m.ps.buf` for the next fight). Potions and Ethers as usual.
  - No EXP, K-Buks, drops or Boss Cores from court fights (`kbFight` calls `battle` directly, not `playerFight`). Lose: the run ends, no K-Buks lost, back to the kept circuit; next time starts from the Gatekeeper. Clear: `p.kbWon++` (the crown: shown on the King's Board menu and as 👑 in the Hall), hidden achievement `court` (title "Crowned").
  - Tuning aim (brief): a geared Lv 30 with a Hero Soul *can* clear it, a fresh 30 probably can't. Not verified in play yet. Numbers to move if it's off: the `off` values in `KB` and `KBHEAL`.
- **Final journey.** `ACT.retire()` for a Lv 30 hero shows the journey warning (Not yet / Begin the final journey) and starts `kbStart(true)`. Clear: `retireDo(true)` (the old retire body, moved into a function) enshrines the hero with their crown and crystallises their soul; soul rules unchanged. Fall or step back: the hero stays, nothing lost, and can start the journey again. Below Lv 30, Retire is unchanged (`retireDo(false)`: no soul, `RETIRE_EXP` banked). There's no longer a way to retire a Lv 30 hero without the journey, as the brief describes. Existing Hall heroes and souls aren't touched.
- **Invitation.** `kbInvite()` runs from the main menu and the circuits list (`renderTitle`), once per hero (`p.kbInv`). It waits while the circuit the hero turned 30 in is still running (`gainExp` marks it `m.hit30`), so it comes after that circuit ends, never mid-fight. Heroes already Lv 30 get it on their next visit to the menu. The ceremony: the ladder's Lv 30 line (if the hero hasn't heard it; `ackCheck` now stops at 28 so 30 belongs to the invitation), the Herald's line with his portrait, then the sealed letter, addressed by class because heroes have no names yet ("The Warrior is invited to the King's Board"). Accepting adds the crown-sealed King's Board entry under New circuit, beside the Daily.
- **Secret achievements.** `hid:1` achievements show as "???" in Achievements until earned, under "Secrets of the circuit".
- Player-facing text keeps to the rules: no Cataclysm, no Tyrant behaviour. The court cards only name and describe the bosses. The Cataclysm hint on a defeat card shows only where the game already showed it (after a Cataclysm knockout).

## 22 Dec 2026 · 1.21.1 · Android top strip (Kris's screenshot)
- The WebView is held clear of a camera cutout by margins (`MainActivity`). The gap showed the DayNight theme's dark grey (#303030). Now the decor view, the content view, the WebView's parent and the theme's `windowBackground` are all `#0B1040` (the game's `theme-color`), and the navigation bar colour is `#05061A` (the page background). Android only; the website and Linux app are unchanged.

## 22 Dec 2026 · 1.22.0 · Polish Bucket 3: wide layouts (option B) + hero names (brief by Muse from the 20 Dec menu audit; Kris locked option B and added names, 22 Dec)
**Wide screens.** `wideCheck()` (next to `resize()`) sets `html.wide` when the window is at least 1200×600 and at least 1.2× wider than tall, and `--uz` = min(height/800, width/1366) clamped to 1-1.4. Everything wide is CSS under `html.wide` (block "1.22.0: wide screens") plus three JS spots; below the breakpoint nothing changes (checked by pixel-diffing phone screenshots against 1.21.1: only the new Name tile on the Heroes screen differs).
- Title: the home screen is a grid, key art and logo left, menu right; the art is a rounded, soft-edged rectangle (no ellipse mask); the canvas ring and big crystal behind the logo are skipped on wide (`drawTitle`), only the floating shards stay. Other title views get a wide panel (up to 1100px, zoomed by `--uz`); `.wcols`/`.wcol` wrappers (display:contents on phones) make two columns on Circuits (modes left, boards right) and Heroes (list left, this hero right). Tile grids auto-fill, achievements are two columns, class picker four across.
- Board: `drawBoard` reserves 350×uz px on the left (standings, `#info`) and 500×uz px on the right (hand `#plays` and dice `#bottom`), and the tile size cap goes from 60 to 140. HUD, toasts, cards, report and non-full-screen menus are zoomed by `--uz`; board speech bubbles scale with it.
- Menus: Equip is a grid (painting with slots either side on the left, stats and gear list on the right; the painting's mask is a soft rectangle); Enhance and the deck editor just get the width (both lay out from their container size, so the sky and the fan spread). The full-screen menus are not zoomed, on purpose: their drag code mixes clientX with element positions, so they get bigger type instead.
- Battle: the button size setting is multiplied by `--uz` (`applySet`).
- Splash: bigger, soft-rectangle art.
- Keyboard: Escape already closed pop-ups and stepped back in menus; arrow keys now move focus to the nearest button in that direction (pop-up, menu or title panel; not in fights or the drag screens), Enter/Space press it. `:focus-visible` outline in gold. Hover states on tiles and buttons only where the device has hover.
- Not wide on purpose: the Hub, Status, Cards, Rivals and Settings pop-ups over the board stay single-column, just zoomed: they're short lists that read fine that way.
- Fixed on the way: the King's Board "Present yourself" button had dark text on a dark background (its gold style was overridden). Phones too.
**Controls (Kris, 22 Dec, added to this release).** Settings › Controls (title view `controls`, menu tab `controls`; Back goes to Settings). Touch: Button size and Button layout, moved out of the Settings tiles. Keyboard (PC and Linux): `KEYACTS` lists every action with its default keys (the old fixed ones, so nothing changes until a player rebinds). `SET.keys` holds the player's map (missing = defaults). The fight `keydown`/`keyup` handlers, movement and the board's roll key all read it through `keyIs()`/`keyHeld()`. Binding: click a key box, press a key (capture-phase listener, `KEYCAP`); Backspace/Delete clears, Escape cancels; Escape, Tab, OS keys, F5/F11/F12 can't be bound. Move and Fight share the fight screen, so a key taken from another action there is swapped (that action gets the old key), Board keys are separate (Space can roll the dice and also be Limit). The key hint under fights (`#khelp`) is built from the map. Not included: game controllers (no controller support exists yet).
**Hero names.** `p.name` (optional; missing = class title, so old saves need nothing). `cleanName()`: letters of any language, numbers, spaces, dots and dashes, 14 characters (`NAME_MAX`), so a name is always safe inside the page without escaping. `nameAsk(p,isNew)` is the card with the text box (Enter saves, Escape/Skip skips). Asked after `ACT.cls` (new hero), and from the Heroes screen's Name tile (`ACT.heroName`). `heroLabel()` is "Name · Lv N Class" when named, used by the main menu card, Heroes list, Hall plaques and Hero Soul "from" lines. `heroCall()` (rival lines' {player}) uses the name. The King's Board letter ("Kris the Mage is invited…"), the final-journey warning and its end cards, and the Lv 25 and 30 acknowledgement lines (`ackName`) use it too.

## 22 Dec 2026 · 1.23.0 · Crystal board pieces (brief by Kris and Muse: "I can never tell me from anyone else")
- `drawMini` (board pawns only) now draws a faceted shard: gradient body, three facets, a glint that sweeps across, rim, shadow under a gentle float. Everything else it drew is kept: the status ring and its Slow/Reverse/Wary marks, Ward and Mirror hexes, Curse and Skip markers, buff chips, the target ring when you pick a rival, the deck glyph, the frozen look when skipped, the warp beam.
- **Symbols:** vector paths in code (`CSYM`, a 24-unit box, drawn by `drawSym` with a dark outline, white fill and a coloured glow), not a Gemini sheet: they stay sharp at every size and need no download. Warrior sword, Monk prayer beads (a fist didn't read at 20 px), Mage staff with crystal, Ranger bow and arrow, Lancer spear (tilted, so it never looks like the sword), Guardian shield with a cross.
- **Colour = identity:** you are gold/white (#FFD15A body, bright rim, gold glow, a small spark above you) and drawn at 0.82 of a tile; rivals use their colour (`RCOL`, the same colour as their standings chip) at 0.7 of a tile. Rivals show their **class symbol** rather than an initial: the colour already says who, and the symbol says what they fight with.
- **Turn state:** whoever is acting (from `m.turnKey` while the board is busy; you when it's waiting for your roll) pulses and floats higher. On your turn, while the game waits for you, your crystal also gets a soft light beam and an expanding ring.
- **Stacking:** pieces only spread out when they share a tile (`CLUSTER` layouts for 2, 3 and 4; you take the front spot and are drawn on top), and shrink to 74% while sharing. Offsets glide, so a piece arriving or leaving doesn't snap. Speech bubbles follow the pieces as before (`G.tokPos`).
- Sizes come from the tile size, so the wide desktop board scales them up with everything else. Same code on every board: main circuit, Daily, Story, King's Board, custom.

## 22 Dec 2026 · 1.24.0 · Star clusters (brief by Kris and Muse, 21 Dec; Kris's choices 22 Dec)
**Rules before this release (reported to Kris):** real runs gave at most one of each gem: every find (`giveGem`: Fate caches, Hard-fight drops, boss and podium treasure, Story rewards, the Bronze Cup) picked only gems not owned yet, and fell back to an accessory or 150 Kb once all 10 were owned; merchants stocked and sold only gems not owned. Practice had its own picker before 1.17 that allowed the same gem in two sockets (what Kris saw); since the shared sky it gave the stand-in one of each. Gems could never be sold: no sell path, price or "spare gem" text existed, so nothing was removed and K-Buks income is untouched.
**Kris's choices (22 Dec):** duplicates come from drops and finds only (merchants unchanged: they still offer only gems you don't own); no cap on copies; copies in sockets stack with diminishing returns ("2 × 40% doesn't = 80%"). Practice wasn't picked for extra copies, so the stand-in still owns one of each (plus copies of anything already socketed twice in an old Practice setup).
- **Data:** `p.gems` holds one entry per copy (old saves are already valid: one each). `gemN` owned, `gemIn` socketed, `gemFree` spare; `dimin(n)` = 2 − 0.5^(n−1) → 1, 1.5, 1.75, 1.875 times one copy's effect.
- **Finds:** `giveGem` never runs dry now: a gem you don't own is 3× as likely as another copy of one you do. The reward line says "Fire Gem (×2 in your sky)". `giveRare`'s 150 Kb fallback can't happen any more (a gem is always available).
- **Stacking:** Vigor HP +20% × dimin (2 copies +30%, 3 +35%), Focus Magic the same, Fury Limit rate +50% × dimin (2 copies +75%). Spells: one button per spell (duplicates are removed from the four slots), power and Cure healing × `gemBoost` = 1 + 0.5 × (dimin(n) − 1): +25% with two, +37.5% with three, never more than +50%. **My interpretation**: Kris's rule covers passives directly; for spells "stacking" became extra power rather than a second identical button, and supports need nothing (each Elemental/Spread copy already works in its own linked pair). Easy to change: `gemBoost`.
- **Sky:** each gem with spare copies is one star (`skyDraw`): companions from `CLUS` (up to five, so six stars), a "×N" under the name when N > 1 (N = spare copies), a nebula haze (`.nb`) above six. Sockets work as before (one copy per socket; linked pairs unchanged). `skyWink` compares with `SKY.fc` after every redraw: a companion that leaves winks out at its spot, one that arrives winks in. `p.gemSeen` (owned counts when the sky was last opened) makes copies found since then wink in the next time the sky opens. The selected star's info line says how many you have and how copies stack.
- Untouched: merchant stock and prices, drop rates, socket counts, the forge, Equip.

## 22 Dec 2026 · 1.24.1 · Play Protect wording (Kris and Muse, option 1)
- **Verified on a real phone by Kris (22 Dec):** the first install shows Play Protect's "unrecognised app/developer" prompt (with a scan offer); the self-update escalates to **"Harmful app blocked — This app can put your device or data at risk"** with only OK / More details, and More details › Install anyway goes through. Decision: keep self-update, warn honestly beforehand. No permission or behaviour changes.
- Where the words are: the update banner (`kg-update` script: the progress message when the APK is checked, just before Android's screen, and the message after), the Android install prompt in the game (`cc-apps`, step 3), and `download.html` (Android step 3 and the Updates paragraph). Every place keeps "Please keep Play Protect switched on".

## 27 Dec 2026 · 1.25.0 · The first ten minutes
From a new-player playtest of 1.24.1: mashing Attack won the guard and magic lessons, then lost almost every Hard fight on the circuit. Released with Kris's go-ahead (27 Dec). `GAME_VERSION`, `BUILD` and `version.json` 1.25.0, cache `cc-v35`. The hub news post went up on 27 Dec. Crystal Circuit stays on the hub's WIP page (Kris).

1. **Lessons need the skill.** Battle coach (`coachStart`, `coachEv`, `coachTick`, `coachDraw`, `#coach`): `spec.coach` steps move on when the player does the thing. `spec.lock` stops foes dropping below `floor` until `need` has happened `n` times. `spec.ui` hides buttons the lesson doesn't use. `spec.lesson` makes losing free, with an instant retry. The Lock Warden needs 2 guards (`LK_GUARD`), the Mire Shells need 1 spell hit (free, `castMp`). `B.tq` (timed tips) is gone. While locked, the Warden walks faster to far-off heroes and its counter winds up slower (.95 s, was .45).
2. **First circuit.** `m.first` (set in `newMatch` when no hero has finished a full circuit, never on the Daily). `firstCap()`: rounds 1-5 Hard and Deadly become Normal, rounds 6-10 Deadly becomes Hard. Also covers Curse, Ambush and Pass the Buck. Bosses unchanged. Story chapter 3 also no longer rolls a Hard fight.
3. **Six chapters.** Old chapters 1-3 are one chapter: the first landing is always a coached fight. Felix's three original pages are kept in full in the journal (`pages`). `migrateStory()` moves old saves across once (`p.storyV=2`); a half-played old chapter 1-3 starts again, and any circuit it was keeping safe comes back. "Next chapter" button on the chapter-complete card.
4. **Story or Jump in** (`startAsk`) after a player makes their first hero. Jump in = `starterStart()`: a practice fight, then a 10-round starter circuit (`m.starter`, Crown Square, Normal, Calm rivals, Gatekeeper on 10, K-Buks at the Daily's rate). Doesn't count as a circuit (`p.matches`), so it can't unlock Circuit Complete. `p.starter=1` when finished. Also offered at the top of the circuit screen until then.
5. **Spells at level 1.** `MPMIN` 24: a floor on max MP, so every class can cast one Fire. Costs are unchanged, and it only affects the lowest levels. A spell the hero can't afford yet shows the level it unlocks at (`spellLv`), e.g. Cure "Lv 5" on a Warrior.
6. **App pop-up** waits for a first win (`won()`), and never sits on another pop-up.
7. **Less waiting.** `RIVPACE` 2: rivals move at twice the pace with their result messages held a little longer. During their turns ROLL becomes SPEED UP (`RUSH`). Your own piece moves a little faster (140 ms a tile, was 180).
8. **Achievements.** Skipping the prologue no longer unlocks Journal Keeper or Rival's Bane. Players who already have them keep them.
9. **Wording.** "1 page", "12 tiles · 340 dmg", Story difficulty text, and skip rewards added up into one line each.

Tested headless on a phone-sized and a desktop screen: all six classes through the practice fight and lessons; the whole Prologue; a full starter circuit; ten kinds of 1.24.1 save; Colosseum, Daily and a normal circuit; no script errors. **Not checked by a person or on a real phone.** Things to judge by hand: how the two-guard lesson feels, the wording of the coach lines, and whether rival turns are now too quick to follow.

## 27 Dec 2026 · 1.25.1 · Save backup
Released with Kris's go-ahead. Cache `cc-v36`. Code: the "Save backup" block just before `settingsHTML`; title view `backup` (main menu Settings only, so a restore never lands mid-circuit, plus a chip on the class picker when there are no heroes).
- One code holds heroes, Hall and souls, Daily results and practice bests, not settings. `CC1.` = gzipped, `CC0.` = plain, ends `.CC`. **A new localStorage key holding player progress must be added to `BKEYS`.**
- Pasted codes are untrusted: `bkClean` strips HTML characters, `bkCheck` tries every hero before anything is written, and codes from a newer version are refused. The replaced save is kept in `cc-undo`.
- The Android app hides Save to a file (its WebView has no download handler) and shows the code instead.
- Tested headless: full round trip, wiped device, file, undo, damaged/cut/tampered codes, no storage room. **Not tested in the real Android or Linux apps.**
- The Guard Charm and board report button listed as open in HANDOVER-1.10.md were already fixed in earlier versions.
- Biggest gap left: the story stops at the Prologue, which promises an Act 1.

## 27 Dec 2026 · 1.26.0 · Windows and Mac apps (Kris: "Crystal Circuit, Mac and Windows release")
- **One desktop app.** `apps/linux` is now `apps/desktop`: the same Electron wrapper builds the Windows installer (`…-windows-x64-setup.exe`), the Mac download (`…-mac-universal.dmg`, Apple silicon and Intel in one file) and the Linux files as before. Details in `apps/README.md`.
- **Game side:** `window.CCAPP` is now `''`, `'android'`, `'windows'`, `'mac'` or `'linux'`; code meant for every desktop app should test `window.ccDesktop`. `CCApps.mine(release)` gives the file the running app would update from. Windows and Linux apps get a slim crystal-blue scrollbar instead of the system's white one.
- **Updates in the app** (`apps/desktop/updater.js`), all SHA-256 checked. Windows: runs the new installer, which reopens the game; no administrator prompt. Mac: copies the new app next to the old, checks it, swaps them (the old one goes back if that fails) and reopens; only works from a folder the player can write to, normally Applications, and says so otherwise.
- **Not signed with paid certificates**, so Windows and macOS both warn on the first open. The download page, the README and the picture in the Mac download's window say so plainly. Smart App Control PCs can't run it at all: those players are pointed to the browser. What signing would take: `apps/README.md`, "Windows and Mac warnings".
- **Mac file is published separately** (`publish-mac` in the workflow): GitHub ran out of Macs several times on the first evening and dropped the job after 15 minutes. `retry-mac.yml` runs dropped Mac jobs again by itself (six tries); if a release still has no .dmg, open the run in the Actions tab and choose Re-run failed jobs.
- **Microphone:** when a Mac's sound device has a microphone side too (USB headsets, audio interfaces), playing any sound made macOS ask for the microphone. The app is signed with the hardened runtime and no `audio-input` entitlement (`build/entitlements.mac.plist`), so macOS refuses that quietly instead of asking. Don't add that entitlement; the build checks for it.
- Mac details: the app menu exists only there (Cmd+C, Cmd+V and Cmd+Q need it); the login keychain isn't used (`use-mock-keychain`), so macOS never asks about it.
- Tested on GitHub's Windows and Mac machines: see `apps/README.md`, Tests. **Not opened by a person on a real Windows PC or Mac.** Worth checking by hand: the wording of the first-open warnings, sound, full screen, and whether macOS lets the app replace itself (App Management) on someone's own Mac.

## 31 Dec 2026 · 1.27.0 · Flick-to-roll crystal dice (brief by Kris and Muse)
Presentation only: odds, movement, tiles, Fate Die and turn order are unchanged. Code: the "CRYSTAL DICE" block after `drawMini`, plus `rollDice`, `doRoll`, `aiTurn`, `diceFrame()` in `frame()`, and `G.bArea` (set in `drawBoard`). `#dice` is only the place to press; each die is drawn on its own small canvas (`#dc0`, `#dc1`) and the sum is text (`#dsum`), all in `#dlay` above the cards.
- **Fairness rule (never break this):** `rollDice(v)` picks both numbers with `rnd()` first, then calls `diceShow(n, {v})`. `dicePlan(want, ...)` works out the whole tumble in advance from the flick, then turns it a little at every step so each die finishes with its number up. The flick (`v`) is never passed to anything that picks a number, and the tumble uses its own random numbers (`diceRng`), not `Math.random`. `tests/dice.cjs` checks all of this and runs in the release build.
- **Both dice together:** a turn is one roll, so one gesture; two separate 44 px targets would be fiddly on a phone. **Pips, not numerals:** they read the same at any angle.
- Flick speed = the last 0.1 s of the drag (`diceFlick`). Feel is set by `rub`, `damp`, the `.6` wall bounce and `top` in `dicePlan`. Full 0.4-1.4 s, tap about 0.45 s, rivals about 0.35 s each. Picked up and put back without a flick (`DDROP`): nothing is rolled.
- `SET.dice` 'full' | 'quick' | 'off'; not set = full, or off under reduced motion. Off also turns rivals' tumble off. SPEED UP skips it. `SET.flk` = the player has flicked once, which ends the "Flick the dice!" reminder on the turn message.
- **One total only (Kris, 31 Dec):** the old "5 + 3 = 8" message at the top is gone; the total shows by the dice. The top message now appears on a roll only when a card changed the move ("+3 - moving 9", slowed, reversed, warp), for you and rivals. "Doubles - roll again!" still shows once the tile has played out.
- After a rival's roll your own dice come back in gold showing your last roll (the old display kept the rival's).
- Sounds: `dice_roll_single` on bounces, `gem_link` on settling, through the existing effects slider.
- The Fate Die is untouched. Next to these it does look flat: one for Kris and Muse.
- Removed `tmp-mac.cjs`, a leftover test script that went out with 1.26.0 by mistake (harmless, nothing private).
- **The chat box (Kris, 31 Dec).** Code: "THE CHAT BOX" block before `setScene`. `chat(text,{k,w,snd,ms,nolog,quiet})` shows a line in `#chatL` and keeps it in `G.m.chat` (last 80, saved with the circuit); `chatLog()` opens the history (`#chatP`), from the button or C.
  - The rule: something that only tells you a thing is a chat line. A choice, a fight or a results table is still a `card()` box. Now chat lines: cards played on you, traps, missed turns, the Sanctuary, Fate Die finds, passed fights that aren't yours, how rivals did at the round 10, 20 and 25 bosses, and every old top message on the board.
  - Fate Die: rolls in its box as before. A find shows its number for about a second, closes by itself, and the chat says what you got. Fights and the merchant still ask.
  - Rival speech on the board is a chat line with the portrait; the bubbles over the pawns (`drawSay`) are gone, so nothing is said twice. Fight barks and quotes inside boxes are unchanged.
  - Lines last 2.2-4 s by length (0.6 s more for red ones) and wait while a menu or box is open. At most 4 at once (3 on short phones, 8 on desktop); red ones are dropped last. They clear when you roll on a phone. Rivals' dice and totals keep clear of them.
  - `toast()` still handles menus, shops and fights, and hands over to `chat()` on the open board. The old Card log in the menu is still there.
  - Text is only ever drawn as text (`textContent`), because a hero's name or a restored save could hold anything. Tests: `tests/chat.cjs` (63 checks), in the release build.
- Tested headless: `tests/dice.cjs` (42 checks, including real mouse and touch input); a bot through a full circuit in each dice setting, the Long Coil on a desktop screen, Daily, Circuit+2, starter, King's Board and a story chapter, no script errors. **Not yet flicked on a real phone:** flick weight, settle time and readability are Kris's call.

## 2 Jan 2027 · 1.38.1 · Sky polish (brief by Kris, via Muse)
Tests: `tests/sky.cjs`, `tests/fusion.cjs`.
- **The sky shows what you hold** (`gemHeld`, in sockets or not). This replaces the 1.34.0 rule that fused gems keep their place. `p.fusedOf` is still saved: Star takes its colours from it (`gemEver`) and `migrate` reads it. A kind you don't hold has no star, name or nebula. Making a Star uses fifty gems, so it dims the sky a lot; the Forge says so first.
- **Going out:** `p.skyBorn` holds the kinds lit at the last visit. One that has gone since flares and dies at the next visit, once.
- **Supply:** clouds run from 42% to full strength and stars from 72% to 105% size, between one copy and eight. Sockets keep their size: they are what you tap, and a gem in one is in use, not in supply.
- **Counts** show on tap, hover or keyboard focus only ("3 spare, 1 in use").
- **The dull oval:** the dark patch behind each name was painted into the sky, so it stayed when the gem went into a socket. It belongs to the star now and goes with it.
- **Calm Sky** (`SET.calmSky`, off by default): clouds at 45% colour and under half the light, small stars untouched, no twinkle, sparks or bending light, and a plain fade for new gems.
- **Void** (`skVoid`): a wide orbit, 42 s a lap, behind the names and sockets. The bending redraws a small patch of the still layers as 32 nested discs, about 6 ms a frame with no graphics card. It is dropped by Calm Sky, reduced motion and the first step of `SKQ` (slow devices). The stars you tap are not bent, so they stay where you aim.

## 2 Jan 2027 · 1.38.0 · The brightening sky (Luminosity Update, ticket 8 of 8; brief by Kris, via Muse)
Released together with 1.37.0. Tests: `tests/sky.cjs`.
- **Brightness** (`skLum`, `SKFULL`): 36% with the three gems a hero starts with, 74% at 20, 100% at 50, by square root so early gems show most. It counts what `gemEver` counts: a fusion never dims the sky, Void does. At 50 and over the sky is exactly the 1.30.2 one. It is a dark wash in `skBake` under the name dust, and a dimmer on the stars, galaxy and links' sparkle. Names keep their full contrast.
- **Gems in orbit** (`skOrbits`, `skMote`): one small crystal per kind owned, on three tilted rings round the piece, behind it on `.sl` and in front on `.of`. Different from the brief, which has the gems themselves orbit: the stars you tap and the sockets stay put, because each star sits in its own nebula, clear of the others' names, and a moving target is hard to tap. They stop while a finger is down, while a gem is chosen and during a birth. Reduced motion: drawn, still.
- **Empty sockets** are see-through rings, the link between them stops at the rim, and the oval glow under the piece dims with the sky.
- **Small phones** (`hush`): the fused stars no longer drift, as they stand 36 px apart, and each socket's name sits on the rim of its own crystal. Two linked names could cross over before.

## 2 Jan 2027 · 1.37.0 · Star and Eclipse (Luminosity Update, ticket 7 of 8; brief by Kris, via Muse)
Held so it goes live together with ticket 8. Tests: `tests/fusion.cjs`.
- **Star, the cost** (`STARN`, `STARC`, `STARKB`): five spare copies of each of the ten gems, 3 Boss Cores, 3 Court Cores, and 100 Kb for every gem owned, fused ones and those in sockets included. The fifty go into `p.fusedOf`, so the sky keeps them. It doesn't use up the free first fusion.
- **Star, the spell:** 60 MP, 12 s, power 6, radius 130 (Spread 185). It lands after 0.8 s and follows its target most of the way down. Element `star`, hidden in `EL` like `void`: never weak or resisted, and steel-proof foes take it in full. The five colours are drawn at random from `gemEver`, new ones each cast.
- **Eclipse** (`eclPct`): 1% of the target's full health for every gem owned, fused ones included, 50 at most, and the same number in MP. `solo` on the gem means no link, extra copy, class discount, weakness, stagger, armour or steel-proofing changes it, and it can't be dodged by a hero. 3 Boss Cores, no Kb. One target, once a fight.
- **Eclipse and the round 30 Tyrant** (`eclGate`): down to his next Cataclysm threshold (66%, then 33%) and no further; below 33% it takes its full share. If he is already at a threshold and the Cataclysm hasn't begun, it waits for it. He is the only foe with thresholds, so every other boss takes it in full.
- **Practice** lends Eclipse at 50% (`p.lent`).
- **A hero's Star and Eclipse:** a red circle for 1.25 s and 1.6 s first; walk out, or stagger the caster. Their Eclipse is once a fight too, counts their own gems, and can be guarded.
- **Sky:** `prism` and `corona`; Eclipse sits behind the piece itself. Star placement goes round four times. With 11 or more kinds of fused gem, the list of sockets gives its room to the sky on a phone. If the sky is still under 380 px high (`hush`, small phones), the fused gems show their names only when tapped.
- Void's ten gems never include a Star or an Eclipse.

## 2 Jan 2027 · 1.36.0 · Deadeye, Berserk, Serenity, Void (Luminosity Update, ticket 6 of 8; brief by Kris, via Muse)
Released together with 1.35.0. Tests: `tests/fusion.cjs`.
- **Fused passives** have `fus` but no `els`. `pasN` counts them as one copy of each gem they hold, so Berserk + Vigor is two Vigors (1.5x), not a separate bonus. Cost: `FUSEP` = 2 Boss Cores + 2,500 Kb. The free first fusion can be one of these.
- **Void:** 50 MP, 8 s, power 4.5, one target, 330 px a second and homing. Its element is `void`, a hidden entry in `EL`: outside the wheel, so never weak or resisted, and not steel either, so foes that shrug off steel (`phys`) take it in full. Elemental does nothing with it; Spread splits it into three like Fire.
- **Sacrifice:** ten spare gems of any kind except Void, fused ones too, chosen one by one (`CFP`, `voidPickHTML`). Gems in sockets are never offered. They don't go into `p.fusedOf`, so the sky really loses them. It doesn't use up the free first fusion. `p.sacd` stops `migrate` from handing back a sacrificed Elemental.
- **A hero's Void:** gathers over their head for 1 s while a red ring marks the target (`orb` in `B.hz`), then hunts them at 240 px a second for 3 s, turning slowly. Dodge through it, guard it or reflect it. Staggering the hero while it gathers stops it.
- **Sky:** `scope`, `claws`, `ripple`, `hole`. Fused gems you don't have no longer take up room for stars.

## 2 Jan 2027 · 1.35.0 · Tempest, Hailstorm, Storm (Luminosity Update, ticket 5 of 8; brief by Kris, via Muse)
Kris merges every second ticket, so this goes live together with ticket 6. Tests: `tests/fusion.cjs`.
- **Numbers:** Tempest 45 MP, 9 s, power 3.0 over 8 hits; Hailstorm 45, 9 s, 8 shards of 0.6; Storm 40, 8 s, 2.4 in one hit. Forged like the others: 1 Boss Core + 1,500 Kb.
- **Tempest** (`disc`): leaves the caster and drifts after the nearest foe at 125 px a second (a hero's: 106, and only after its warning), so you can outrun it.
- **Hailstorm** (`hail`): `hailAt` picks a ring, a spiral, a sweep or a scatter each cast. Every other shard falls by a foe inside the circle, so a lone foe takes at least half of the total. A hero's shards each show a red circle 0.75 s before they land.
- **Storm** (`rays`): one ray always points at the target; a foe is hit once, however many rays touch it. Ray length 235 (Spread 320). The gaps between rays are safe.
- **Sky:** the six fused gems have fixed places for their feature (`FH` in `skyMount`); the star steps aside if the piece has a socket, another star or the piece itself there. Features: `cyclone`, `shower`, `crown`.
- The Prologue still offers only the three pairs made with Fire.

## 2 Jan 2027 · 1.34.0 · The Celestial Forge (Luminosity Update, ticket 4 of 8; brief by Kris, via Muse)
- **Fused gems** are `GEMS` entries with `fus:[a,b]`, `els:[x,y]` and `shape`. `BASEG` = the ten you can find (drops, shop, sky sets), `FUSED` = the ones you forge. They never drop and are never sold. Steam 40 MP, 8 s, power 3.0; Plasma 45, 8 s, 3.2; Wildfire 35, 6 s, 2.6.
- **Two elements:** an element can be an array anywhere in the hit code. `elPick` uses a weakness first, then whichever isn't resisted. Elemental + a fused gem: `S().wHit` carries both on strikes, `S().res` gets both on armour. Resistances still don't stack, so the most armour can take off an element is half: the brief's 25% floor can't be reached and needed no code.
- **Shapes:** `HAZ` (sizes, timing), `haz()`, `upHaz()`, `B.hz`. Damage is a total over n hits with the foe's armour taken off once. Spread widens the shape for +50% MP. Foes' versions (retired heroes) show a red shape for 0.7 to 1 s first, and staggering the caster cancels it.
- **Celestial Forge:** menu tab `cforge`, also from Enhance. `FUSE` = 1 Boss Core + 1,500 Kb. `p.fused` counts fusions; the first is free for every hero, old ones too. Only spare copies can be used. Hidden in Practice (which lends all fused gems) and in Prologue chapters until the hero has fused once.
- **Sky:** `p.fusedOf` remembers the gems used up, and `gemEver` counts them, so fusing never takes anything out of the sky. Features: `mist`, `jet`, `comet`.
- **Prologue:** `storyFusion()` in chapter 4, after the fire spirits. The Fire gem and the chosen second gem come from the fight, so the hero's own gems aren't touched. Approved by Kris 2 Jan 2027; only for a hero who has never fused.
- Tests: `tests/fusion.cjs`.

## 2 Jan 2027 · 1.33.0 · Drops (Luminosity Update, ticket 3 of 8; brief by Kris, via Muse)
Tests: `tests/drops.cjs`, in the release build. Goes live together with ticket 4.
- **Chance + hidden guarantee** (`DROP`, `dropHit`, `p.dry` on the hero; never shown, as Kris asked): gem 22% a win, always by the 6th (one every 3.5). Boss Core 25% a boss round, always by the 5th (one every 3.1). Essence 40% a King's Board win, always by the 3rd. Court Core 5/10/15/20/25% through the five court fights (`KBCORE`), always by the 8th. The chance grows so the first court fight isn't the one to farm.
- **Gems:** every won board fight rolls once, boss rounds, ambushes and passed fights included, whatever the tier. It replaces the old gem chances of Hard, Deadly and boss fights; Deadly and boss fights keep their 40% for an accessory you don't own. Hidden caches, finishing prizes, cups and Story rewards still give gems (Kris, 2 Jan).
- **Which gem** (`rollGem`): one you don't own is 3x as likely (as before); the ground's element 4x, another foe's element there 2x. With every kind owned, Ice country gives Ice about 31% of the time instead of 10%.
- **Story:** at most one gem a chapter, and only before its reward is claimed. Practice fights give none.
- **Shop** (`GEMSHOP`): one gem in about a third of visits, 4x the old price (480 to 1,200 Kb), copies included.
- **Court Core** is a new material, separate from the Boss Core. Nothing uses it until Star (ticket 7), and its description says so.
- Star and the Forge are not in this version. Signature weapons still need one Boss Core.

## 1 Jan 2027 · 1.32.0 · Roll, then commit (Luminosity Update, ticket 2 of 8; brief by Kris, via Muse)
Tests: `tests/commit.cjs`, in the release build. Kris merges every second ticket, so this goes live together with 1.31.0.
- **Flow:** `doRoll` rolls and sets `m.rolled = [a,b]`; the same button then reads MOVE and calls `commitMove`, which applies `ps.mod`, Slow, Reverse and Warp and walks. Nothing about the dice changed. Rivals still roll and move in one go. No timer.
- **The light** is on the rolled amount only and never moves, whatever is played (Kris). Slow or Reverse from a rival isn't shown on the board either; it is in the line above the hand ("Slowed -3", "This move +3").
- **While a roll waits:** the menu works (gear, gems, potions). Only `MOVEK` cards can be played, still two a turn in all. Everything else, discarding too, is locked until the next turn. Traps, battle and hostile cards go before the roll, as before.
- **No re-rolling:** the roll is saved as the dice land. Coming back to it (`enterMatch`) keeps the plays used and the hand.
- **Slips:** MOVE ignores presses in the first 0.35 s, and a held key, so a double tap on ROLL can't commit. The dice can't be flicked while a roll waits, and tapping them doesn't move you.
- The first three rolls explain MOVE in a chat line (`SET.cmt`).

## 1 Jan 2027 · 1.31.0 · Elements and crits (Luminosity Update, ticket 1 of 8; brief by Kris, via Muse)
Tests: `tests/elements.cjs`, in the release build.
- **The wheel (`BEATS`):** Fire beats Wind, Wind beats Bolt, Bolt beats Ice, Ice beats Fire. `setEl(e, el)` is the only place a foe's element, weakness (`e.weak`) and resistance (`e.res`) are set; `foeEls` draws the fight cards with it, so card and fight can't disagree. Creatures used to be weak to their own element. Gloop, Brute and most bosses have none, so they take the tile's.
- **Numbers:** weakness x1.5 (`WEAKX`; spells were x2), resisted x0.5 (`RESX`), same or opposite element x1. Crit (`CRIT`): 10% for everyone, +15% crit weapon, +10% Lucky Coin, cap 40%, damage x1.5 (was x2). Weapon strikes only; spells and foes' hits on you don't crit. Weakness x stagger still stops at `BONUSCAP` 2.5; a crit multiplies on top.
- **Readings of the brief, told to Kris:** resisted = the foe's element beats yours. Steel resistance and elemental resistance take the worse of the two. The Crystal Tyrant is outside the wheel, no weakness and no resistance. Mage's Meteor is Fire and follows the wheel. Resistance doesn't change stagger.
- **Not capped yet:** the brief's floor (never below 25% taken) is for elemental resistance, never guarding. Nothing can halve the same hit twice today, so there's no code for it; it's due with fusion gems.
- **Rivals:** duels use the wheel with the tile's element. `simFight` on the board is unchanged. Retired heroes take their weapon's element, or the arena's.
- **Spell lesson (chapter 3):** the shells' element is chosen so your own spell is their weakness.
- **Berserk card removed (Kris, 1 Jan), which frees the name for the Fury + Vigor gem in ticket 6.** `noBerserk` converts old saves, save codes and circuits in progress: Surge first, then Barrier, Second Wind, Windfall where the deck already holds two. The King's Board now offers two blessings out of three.
- Cups, Gauntlet, Hall and practice have no fight card (the arena is often random), so there the dot by the health bar is the only sign.

## 1 Jan 2027 · 1.30.2 · The earned Enhance sky (brief by Kris, via Muse)
Presentation only: socketing, link rules, gem effects and drops are untouched. Code: the "the earned sky" block before `skyLoop`. Tests: `tests/sky.cjs`, in the release build.
- **The rule:** the sky is drawn from `p.gems` and nothing else, with seeded numbers. Same gems, same sky. Never use `Math.random` in `skBake`, `skDust`, `skFeat` or `skGalaxy`.
- **A feature per gem (`SKF`):** Fire, a nebula. Blizzard, an ice-blue star cluster. Thunder, a lightning constellation. Aero, a spiral galaxy. Cure, a ring nebula. Vigor, a globular cluster. Focus, a tilted galaxy with a dust lane (an eye). Fury, a supernova burst. Elemental, a four-point constellation. Spread, a three-way fan.
- **Sets (`SKM`):** four elements, the star river. Three passives, a golden veil. Both supports, a rose nebula behind your gear. All ten, the great galaxy, slowly turning.
- **Copies:** a feature deepens up to `SKCAP` = 8 copies. Each copy of anything also adds small stars, up to `SKDUST` = 300 (100 copies). Maxed out, the sky averages under 40% brightness.
- **Layers:** `.sd` nebulae and `.sf` stars are painted once and drifted by CSS; `.gg` is the great galaxy; only `.sl` is redrawn (30 frames a second unless something is happening). `SKLAST` keeps the last sky, so switching weapon and armour repaints nothing.
- **Birth (`skyBorn`):** on the next Enhance visit, 1.8 s, once per gem type, saved as soon as it starts. Any press ends it and still counts as that press. An extra copy only sends a ripple (0.9 s). Saves from before 1.30.2 see everything they own born together, once.
- **Practice** lends every gem, so the sky behind is your own hero's and nothing is born there.
- **Reduced motion:** still sky, nothing drawn unless something changed, no trail, pulse or sparks; a birth is a 0.6 s fade.
- **Slow devices (`SKQ`):** if half of 90 frames take over 52 ms, nebula detail halves and the far layers stop drifting; if that isn't enough, the top layer drops to 1x. Lasts until the game is reloaded.
- **Frame cost:** 390 x 844 at 2x, processor slowed four times, no graphics chip, before and after: resting 34 to 31 frames a second, dragging 32 to 25, script about the same per frame (3.4 to 3.1 ms at rest). Opening Enhance 0.08 s to 0.44 s the first time, with every gem owned. Not tried on a real phone.
- New heroes start with three gems (Fire, Cure, Elemental), so nobody sees the one-gem sky in play.

## 1 Jan 2027 · 1.30.1 · Three PC fixes (brief by Kris, via Muse)
Presentation only, wide screens only (`html.wide`); phones and smaller windows use the same rules and files as before. Tests: `tests/pc.cjs`, in the release build.
- **Boss bar:** on wide screens `#bnp` sat at the top in the middle, where `#top` already was. Now `#top` moves left of the middle while `#chud.bn` is set and the boss is on the right, both 370px and zoomed by `--uz`. Smaller windows already stacked them.
- **Class portraits:** `portraits/<class>-512.webp` (14 to 18 KB each) are made from the 2048px masters in Kris's Drive, the same pictures as the 64px files. The masters are pixel art on a 128px grid, so 512 is exactly four pixels to one. `faceBig()` uses `<picture>` with the same test as `wideCheck()`; they are not in `CORE`, so phones never download them, and if one can't be fetched the 64px file shows.
- The Monk's painterly 512px expressions were not used here: one painterly face among five pixel ones would stand out.
- **Practice card:** the painting was stretched across a card twice as wide as it is, leaving a thin strip. It keeps a 300px width now, and `VSY` says how far down each face is.
- Rivals still have 64px portraits only, so the duel pop-up and the Rivals list are as they were.

## 1 Jan 2027 · 1.30.0 · Draw your own board (brief by Kris, via Muse)
Presentation and input only. What is saved and played is still the path string; `customCheck()` is word for word what it was, and `parsePath()` still decides. Code: the "DRAW YOUR OWN BOARD" block. Tests: `tests/draw.cjs`, in the release build.
- **One layout:** `tilesOf(pts, noShop)` (regions by quarters, merchants) was lifted out of `buildBoard()` and is used by both, so the board you draw is the board you play.
- **The path can't go wrong:** every change goes through `cbStep()` (one tile on, or one back) or `cbLoad()` (a whole code). There is no other way to alter `CB.pts`, except cutting it short.
- **`cbFollow(x, y, turn)`:** the head follows a point. It steps at once along the way it's going; to turn or go back the point must get `turn` squares off the line (`cbTurn`: 0.6 of a square with a mouse, 14px with a finger). Between two readings the finger's path is split into thirds of a square, so nothing is skipped. Diagonals: dominant direction first.
- **Where a drag starts (`cbLift`):** near the head, it moves the head. On the path, it picks it up from there. On an empty grid, the start comes to you. Anywhere else, the head copies the movement.
- **32 × 32 on a phone:** squares are 11.5px (1.9mm) on a 390px screen, 10.5px on 360. Simulated fingers, 150 paths each, never looking or correcting, wobble of 0.54mm: 7% of paths perfect without steadying, about 80% with it. At 0.84mm, near the published average for a tap (0.74 to 0.88mm), about 3 in 10. At 20 × 20: 99% and about 75 to 80%. Not tried by a real finger yet.
- **Closing:** tap the start, let go on it, arrow into it, Enter, or the main button, which reads Close the circuit until it's done.
- **Boards bigger than the grid** (a pasted `R30 R10 …`) still play; they just can't be redrawn. `CB.big`.
- **`cc-draw`** in localStorage keeps the drawing. It is read as untrusted: a damaged one gives an empty grid.
- Tall boards: `drawBoard` starts 16px lower on phones over 700px high, because the top row sat under the standings. A board that fills the height is about 4% smaller.
- `art/news.webp` is the new top entry's picture; only the newest entry has one.

## 1 Jan 2027 · 1.29.1 · Tidy-up (niggle brief by Kris, via Muse)
Presentation and bug fixes only: 60 seeded runs on 1.29.0 and 1.29.1 end with identical heroes, matches and stock. Tests: `tests/tidy.cjs`, in the release build.
- **Goal in the chat log:** one writer, not several. `enterMatch()` runs for a new match and for every Continue, and kept its opening line each time. It now keeps it only when the log is empty. `goalTidy()` clears the copies out of older saves. The line still shows above the board each time you come back.
- **Card detail (`dkRoom`):** the box was a fixed 112px. It now measures the longest of your cards once, on opening, and keeps that height so the fan doesn't jump. When a card can't be added, the button says why and the effect stays readable.
- **The circle by the K-Buks** was the Limit gauge (`#lmR`), empty until you've fought, with its name only in a mouse tooltip. `limTip` explains it; `nolog`, so it never fills the log. In a fight it takes no taps.
- **Empty space:** Heroes: `heroBig()`, the painting (`.hpic`) takes any spare height. Crafting: the painted stand does. Enhance: `#enB` under the sky (text, one row per socket, Change gear); `enRoom()` settles it before the sky is measured and keeps 300px of sky, dropping the rows, then the button, on short screens. Story chapters without cards (`noHand()`) kept a hand-sized gap under the board: the goal plate (`#goal`) has it now, the board is centred between the strip and the chat button, and `--cb` moves the chat down. Boards with a hand were already centred and are unchanged.
- **Type floor:** 13px for anything you read (12.5 for a few labels in tight rows), up from 11. Only names printed on card faces are smaller. Standings swap words for symbols when they don't fit (`.sb.pic`).
- **Not in the game, though the brief mentions them:** a Bigger text setting, and a place called the Vault. Nothing was invented for either.
- **Phones held sideways:** the board has never fitted there (the app is portrait by its manifest). Unchanged.
- `tests/chat.cjs` failed about one time in seven: a real roll of 8 landed on the merchant. Pinned down.

## 31 Dec 2026, released 1 Jan 2027 · 1.29.0 · The panel language and the merchant's shop (brief by Kris, via Muse)
Presentation and navigation only: prices, stock, odds, rewards and card effects are the same functions as before. Checked by playing 60 seeded runs (landings, bosses, circuit ends, shop rolls) on 1.28.0 and 1.29.0: identical heroes, matches and stock.
- **Frame:** `frameSVG()` draws one small bezel per accent, cut into nine pieces by `border-image` (8px border, 30px corners: chamfered, gold plates, a gem in the accent). It never scrolls or redraws. `.win, #menuIn, #tbox, #chatP, .kg-sheet` use it. Inside: hex texture at 7.5%, a glow of the accent along the top, a vignette. `corner-shape: bevel` cuts tiles and buttons like gems where the browser has it (Chrome, Android, the desktop apps); elsewhere they are rounded.
- **Accents (`data-ac`):** danger, reward, info, story, warn. They set `--ac`, the main button (`--b1..3`, `--bt`) and the frame. `card()` works it out from the title (`LOOKS`), or takes `{ac, em, top}`. warn = are-you-sure boxes, and keeps a gold main button because the safe choice is usually the main one. ROLL, Play and the main menu's Continue stay gold everywhere.
- **Pop-ups:** `card()` now has a fixed title, a scrolling `.pb` and fixed buttons, so the main button never scrolls away. A lone button is the main one. `top:1` puts lessons about your cards at the top, so the hand stays in view.
- **Icons:** `IC` / `ic()` / `hx()` (hexagon medallion), 84 drawn in one duotone style. `emo(html)` swaps every emoji for its icon when a panel is drawn, so old text can keep its emoji: add new ones to `EMO`.
- **Parts:** `bit` (chip you read), `gain`/`gains` (what changed), `foeRow`/`foePlate` (who you face), `spoils`, `deltaHTML` (now, new, difference), `gearTier`, `kindChips`, `repLesson`, `cues` (the arrow under anything with more below).
- **Gear frames:** gear has no rarity, so its frame follows its level band: under 8 steel, 8 blue, 17 violet, 26 and the signature weapon gold. Accessories are all blue.
- **Spoilers:** `HIDFOE`: the Tyrant and the Shadow are only ever a dark crest in panels and on the nameplate. `tests/panels.cjs` checks it.
- **Boss nameplate (`plateTick`):** only with exactly one boss or hero to fight. With two, both keep the name over their heads.
- **Shop (`SHC`, `shopHTML`):** Weapons, Cards, Items, Armour, Accessories, in a loop. Gems are on Items, Trim is on Cards. A tap only opens the details; the buy button ignores the first 0.35 s. What you wear is on the page, marked, to compare with. `ACT.buy`, `ACT.trim`, `ACT.equip` and `rollStock` are untouched. There is no refresh cost in the game: stock changes with each visit.
- **Type:** Signika for everything but titles, 11px at the very least, 5.3 to 1 contrast at the lowest.
- **Frame cost:** background blur is gone from every panel and bar. With the processor slowed four times, before and after in frames a second: board 25 to 39, encounter 31 to 36, menu 28 to 31, shop 21 to 31, boss fight 14 to 17, main menu 42 to 56. Not tried on a real phone yet.
- What's New: the newest entries are `[version, date, headline, [[New|Better|Fixed|Balance, text]], picture]`; older plain ones fold away under Earlier versions. `art/news.webp` is the top entry's picture: remake it each release from the game's own panels.
- **Release notes:** `apps/shared/whatsnew.mjs` turns the What's New entry into the GitHub release notes. It reads both formats. The first 1.29.0 publish stopped because it only knew the old one (nothing was released); `tests/panels.cjs` now checks it.

## 31 Dec 2026 · 1.28.0 · The Fate Die (brief by Kris and Muse)
Presentation only: `fateRoll`, `FATE`, `TIERS` and every payout are unchanged. Code: the "THE FATE DIE" block after the crystal dice, and `fate(tile)`. Rivals' Fate rolls are still chat lines only.
- **Nothing leaks (never break this):** `fateShow(n, land)` plays the tumble with one plain light (`rung:'wait'`), whatever was rolled. `land()` runs at the moment it settles and does all the paying, hurting and writing; the number, aura and line appear in that same call. `tests/fate.cjs` watches every frame.
- **3D:** real geometry on 2D canvases, not WebGL: 62 facets, quaternions, perspective, a light, glints, the far side seen through the crystal. No 3D library, nothing to download, the same on every device. Numerals, not marks: the number matters (Fate Shift, 1/4/8/12) and How to Play teaches it.
- **Aura ladder (`FRUNG`):** calm = finds, a spring, a merchant. even = Easy fight. hard = Normal fight, or a trap (each costs about 15% of your health). danger = Hard. deadly = Deadly, in flames. none = nothing happened, the light goes out. Colour, pace and shape all differ.
- **Thresholds:** `fateThreat` = a tier's groups' health x attack at that level. With an average Normal fight as 1: Easy 0.2-0.4, Hard 3.4-8.3, Deadly 7.5-27 from level 1 to 30. A fight goes up one rung only when extra levels (rounds 21-24, Circuit+) bring it within 5% of the next tier: today that's Easy and Hard on Circuit+5.
- **"Fate doesn't shine upon you this time." (Kris's line):** no Fate number does nothing, so it shows when a result truly gives nothing: a healing spring at full HP and MP, or a trap with 1 HP left. Making it more common would need a new outcome (an odds change).
- Lines close by themselves, or on a tap (first tap settles it, second moves on; `#fd` covers the screen so a tap never presses what's under it). The log gets the same line, quietly. Fights and the merchant then open their usual box, without the old flat die.
- Full settles in about 1.25 s and is gone in about 3.4 s; Quick 0.6 s; Off and reduced motion show the die and line at once. Reduced motion holds every aura still and slows the flames to a steady burn. Brightness never flashes: flicker is in the shapes, for photosensitivity.
- `fatePlace` picks the spot: checked on every tile of every board at four screen sizes, never over your piece. The line goes above the die when there's no room below.
- Drawing: three canvases, the soft light at low resolution, the die only while it turns. While it's out the board is redrawn every other frame.
- No heat shimmer: it would mean redrawing the board through a distortion every frame. Not flicked or watched on a real phone yet.

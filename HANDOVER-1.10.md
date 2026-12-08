# Crystal Circuit 1.9.0 → 1.10.1: full change handover

**For:** the next agent working on Crystal Circuit in the Three-AI engine (review, design or build).
**Repo:** `kralnu90/crystal-circuit` · **Branch:** `ccr-ec4ce4cc-pnf32u` (not yet merged to the main branch, so not live for the public).
**Build:** one file, `index.html`. Also `sw.js` (offline cache) and `version.json` (update check).
**Date:** 8 December 2026.
**Versions:** 1.10.0 (fights reworked) and 1.10.1 (battle report).

---

## 0. Rules to keep (read first)

- **Secrets.** Never reveal these in player-facing text (UI, How to Play, What's New, hub news):
  - the **Lv 40 Tyrant** (the round 30 boss's hidden strength);
  - the **Crystal Cataclysm**;
  - the Tyrant's per-class tactics;
  - the perfect-guard and Lancer Jump tricks against the Cataclysm;
  - the signature weapon softening the Cataclysm;
  - the Tyrant having no weakness.

  Repo docs (NOTES, CHANGES, this file) may mention them; Kris approved that.

  One exception: the battle report names the Crystal Cataclysm, but only after a fight in which it actually happened (the attack's name is already shown on screen during that fight).
- **Ranger damage.** No Ranger damage nerfs without Kris's say-so.
- **Don't break:** Lock Warden, Mire Shells, gem links, perfect guard, or Colosseum / Cups / Gauntlet balance. Story, Cups and Gauntlet use the older enemy growth rates on purpose.
- **Currency:** K-Buks (Kb) only.
- **Approval:** version bumps, What's New and How to Play changes only with Kris's approval.
- **Release checklist:**
  - bump `GAME_VERSION`, the update-notice `BUILD` string and `version.json` together;
  - bump the service-worker cache name;
  - add a What's New entry;
  - update `NOTES.md`;
  - Kris does the hub news post.
- **Balance reference.** Kris's own play tests are the balance reference now. The bot simulations underrate real players under the no-MP-regen rules: bots said melee wins 0/16 on the Shadow, while Kris wins comfortably.

---

## 1. Player-facing summary

### 1.10.1: Battle report
After every fight, a **📊 Battle report** button opens a full breakdown of the fight. Where the button appears:
- on the Victory / Defeated card after a board fight;
- top right of the Colosseum, Story, Cups and Gauntlet screens (beside the back button).

### 1.10.0: Fights reworked
- **Magic is a tool, not your main weapon.**
  - Spells cost more MP and each has its own cooldown.
  - There's a 0.5s gap between any two casts.
  - Nothing refills MP during a fight except Ethers.
- **Mage:** slowly regains MP and pays less for spells.
- **Spread:** splits a spell into three smaller shots that seek different foes.
- **Recharge:** class skills and the Limit Break take twice as long to recharge.
- **Healing limit:** each fight allows up to 4 Potions and 1 Hi-Potion.
- **Signature weapons:** no longer heal on hit.
- **Monk:** Chi Prayer replaces Chi Dash.
- **Ranger:** faster, harder-hitting arrows.
- **Guardian:** blocks 90% but hits softer; Bulwark replaces Bash.
- **Sage's and Heartstone weapons:** give MP back when you defeat a foe.
- **Enemies:** quicker; some cut you off or hunt you at range.
- **Round 30 Tyrant:** "has learned new tricks" (details in §3, secret).
- **New settings:** fight button size, and a drag-to-move button layout editor.

---

## 2. Magic, MP and healing (1.10.0)

| Spell | MP | Cooldown | Was |
|---|---|---|---|
| Fire | 20 | 1.4s | cheaper, 1.0s |
| Blizzard | 20 | 1.6s | cheaper, 1.2s |
| Thunder | 25 | 1.9s | cheaper, 1.5s |
| Aero | 25 | 2.2s | cheaper, 1.8s |
| Cure | 30 | 4.0s | cooldown unchanged |

- **Spell gap.** A gap of 0.5s between any two spells (`p.gcd=.5` in `cast()`, was 0.35s).
- **No MP back in battle.** Removed MP gains from basic hits, basic projectiles and perfect guards. MP comes back only from:
  - **Ethers;**
  - the **Mage's** passive refill (`st.cls.mpRegen`, 1 MP/s, in `upPlayer`);
  - **MP on kill** from Sage's and Heartstone weapons: `MPKILL=.15`, i.e. 15% of max MP per foe defeated, in `hitEnemy`. Weapons flagged `mpkill:1` replace the old "MP on hit". The label shows in the weapon traits and the practice dropdown. Tyrant summons count as kills; Kris is fine with that.
- **Mage class.** `spell:1.1` (spell bonus 20% → 10%), `mpRegen:1`, `mpCost:.6` (spells cost 60%).
- **`spellMp(id,st)`.** The single source of a spell's MP cost: Spread ×1.5, then the class `mpCost`. Used by `cast()`, the spell button labels and the HUD.
- **Spread.** Fire and Blizzard become three shots at 1/3 damage each. Each side shot homes on a different living foe, and all three hit a lone foe. Aero and Thunder get a bigger blast, Cure a stronger heal. MP cost ×1.5. The gem description was updated.
- **Healing limit.** `HEALCAP={lo:4,hi:1}` per fight, tracked in `B.heals`; `healsLeft()` drives the HUD counter. Menus and Cups between fights have no limit.
- **Signature weapons.** Heal-on-hit removed.

## 3. Round 30 Tyrant / Tyrant's Shadow (SECRET, not in player text)

- **Per-class behaviour.** `TYRC` holds per-class profiles, picked by `tyrProf(cls, sig)`. They apply only to the round 30 Tyrant and its Colosseum Shadow (`spec.final`), so Story, Cup and practice Tyrants are unchanged.
  - **Knobs:** `near`, `keep`, `circle`, `close[]`, `far[]`, `hold`, `holdT`, `leapCd`, `leapT`, `leapSpd`, `rangeRain`, `pace`, `mpPress`, `rush{cd,spd,rec}`, `noRing`, `noMelee`, `after`, `sums`, `overlap`.
  - Each class has a `sig` override: with a signature weapon equipped, the Tyrant turns wary and uses lighter attacks.
  - **Warrior:** keep-away; leaps out of combos.
  - **Monk:** keeps away, but leaps less and slower (`leapCd:4`, `leapSpd:560`), so a Monk that gets close can stay close.
  - **Lancer:** circles hard, so thrusts need aim.
  - **Guardian:** no melee; summons more adds; zones you have to leave rather than guard. With the signature it charges instead of using the ring.
  - **Mage:** rushes in (`rush{cd:3.5,spd:2.6,rec:1}`), rains and charges at range, and presses harder when your MP is low (`mpPress:.5`).
  - **Ranger:** rushes in often, rains and charges at range; no safe distance.
- **No weakness.** The Tyrant has `noWeak:1`, so there's no weakness dot.
- **Crystal Cataclysm** (`cataclysm(e)`; settings in `ULT`).
  - **When:** triggers at 66% and 33% Tyrant HP. It charges for 3s (a stagger doesn't stop it), covers the whole arena, and is followed by an aftershock (`ULT.after`: rain, charge, rain).
  - **Unguarded:** a KO, or a 1% floor with a signature weapon.
  - **Guarded:** leaves you on about 5–12%.
  - **Perfect guard:** leaves you on half health at most (`ULT.perfect=.5`).
  - **Lancer's Jump:** passes through it ("AVOIDED"). Since Chi Dash was removed, the Lancer is the only class that can avoid it outright.
  - **Chi Prayer:** reduces its damage by 20% while active.
  - **Teaching cues:**
    - a defeat hint (`CATAHINT`);
    - a Felix's Journal line;
    - the Guard button glows during the charge;
    - after losing the round 30 fight or the Shadow without a signature, the `BEYOND` line and a Crafting button.

## 4. Classes (1.10.0)

- **Pace.** `PACE={skill:2,limit:.5}`: class skill cooldowns are doubled, and the Limit gauge fills at half speed (in `gainLimit`).
- **Monk: CHI PRAYER** replaces Chi Dash (`skill:{id:'prayer',cd:6}` ×2 = 12s).
  - Heals 12% of max HP (20% with Tiger Prayer Fists).
  - Then a blessing for 5s (8s with signature): +30% fist speed and 20% less damage taken.
  - Settings: `PRAY={heal:.12,sigHeal:.2,t:5,sigT:8,spd:1.3,take:.8}`. The blessing timer is `B.prayT`, applied in `hurtPlayer`, the attack cooldown and `cataclysm`.
  - Gauntlet Monk heroes heal 12% when below 70% HP.
- **Ranger.** Basic shot `{cd:.36,dmg:.87,sp:800,close:.8}`:
  - damage +36%;
  - arrow speed 640 → 800;
  - point-blank penalty 70% → 80% (`close`).
- **Guardian.**
  - Guard blocks 90% (`guard:.1`); strength 1.0 → 0.5.
  - **BULWARK** replaces Bash (`skill:{id:'bulwark',cd:7}` ×2 = 14s). Settings: `BULW={shield:.25,t:8,heal:.25,refl:3}`.
    - A shield worth 25% of max HP for 8s (`B.bulS`, `B.bulT`).
    - While it's up, 25% of each hit's damage (after guard and buffs) comes back as health, whether the shield or the player takes the hit.
    - Signature (Mirror Aegis Mace): enemy shots bounce back for the first 3s (`B.reflT`).
    - It doesn't apply to the Cataclysm, which ignores shields.
  - Gauntlet Guardian heroes heal 12% and brace when below 70% HP.
- **Descriptions** updated for the Monk, Mage, Guardian, Tiger Prayer Fists and Mirror Aegis Mace.

## 5. Enemies (1.10.0)

- **Speed:** Brute 60 → 90, Gloop 95 → 120, Warden 70 → 85.
- **Brute dash:** Brutes dash in when you're 200–400 away.
- **Flankers.** `FLANKERS` (gloop, brute, cinder, dart): in groups of 2+, one of them cuts you off instead of queueing behind the others.
- **Hunters.** `HUNTERS` (wisp, hexer, dart) hunt a player who stays at range.

## 6. Settings (1.10.0)

- **Button size** (`SET.btn`): `BTNSZ` Small .85 / Normal 1 / Large 1.2 / Extra large 1.4, in the order `BTNORD`. `applySet()` sets the CSS variable `--bs` (also called at startup). Fight buttons use `calc(Npx*var(--bs,1))`.
- **Button layout** (`SET.lay`): `ACT.layoutEdit()` opens a drag editor (#layEd overlay, #layBar with Reset / Cancel / Done).
  - Movable: Attack, Guard, Dodge, Skill, the spell row and the item pair (`LAYIDS`).
  - Positions are saved as screen fractions `[fx,fy]` and applied by `applyLayout()` after the spells are built and on resize.
- **Where to find them:** both are on the Settings tiles. The in-battle settings card has a Buttons toggle.

## 7. Battle report (1.10.1)

**Collection during a fight** (`B.rep`, created in `startBattle`):
- **Damage dealt** by source: attacks, class skill, each spell, Crystal Burst, counters (guard reflect, thorns), reflected shots.
  - `B.rsrc` tags the source at the moment of `hitEnemy`. Projectiles and zones carry `rs`. `upBattle` resets `B.rsrc` each frame.
- **Also counted:** crits, weakness hits, staggers and kills.
- **Damage taken** by type: close hits, shots, ground blasts and the Cataclysm. Each Cataclysm's outcome is recorded (avoided, perfect guard, guarded or hit, with damage).
- **Defence:** guard-blocked damage and the number of guarded hits, perfect guards, dodges used.
- **Shields soaked:** Bulwark shield (key `bulS`) and the Barrier card.
- **Healing** by source, all routed through `healHP(k,h)`, which records only the real gain (capped at max HP): Cure, Potions, Hi-Potion, Elixir, Bulwark heal-back, Chi Prayer, weapon drain.
- **MP:** spent, spells cast, and regained from Ethers, kills, Mage regen and Elixir.
- **Items used.**
- **Health samples:** every 0.5s (`repTick`), plus event marks for skill, heal, Limit and Cataclysm. Also lowest HP and seconds spent under 25%.

**At the end:** `endBattle` → `repKeep(win)` saves it to `LASTREP`.

**Display:** `ACT.repShow` draws the `#rep` overlay (z-index above cards):
- sections with bar rows;
- an SVG health graph with event dots, a dashed line at each Cataclysm, and a red band under 25%;
- Close button.

**Buttons:**
- `REPCARD` makes the first `card()` after a fight carry the report button (the board Victory / Defeated card).
- `renderTitle` puts it beside the back button on the arena and story views, and above Cup and Gauntlet rounds.

**Note:** the "taken" figure on the Colosseum result line (`B.taken`) counts only damage that reached HP. Shield-soaked damage and heal-back aren't subtracted, so the report gives the fuller picture.

## 8. Version / files

- **1.10.0:**
  - `GAME_VERSION`, update notice `BUILD` and `version.json` set to 1.10.0; service worker cache `cc-v5`.
  - What's New entry.
  - How to Play: the Fights paragraph mentions resizing and moving buttons; a new **Healing and MP** paragraph; a Spread sentence in Gear.
  - README changelog; `CHANGES-1.10.0.md`; NOTES.
- **1.10.1:**
  - Version 1.10.1; service worker cache `cc-v6`.
  - What's New, README and NOTES.
- **Not done:** hub news posts for 1.10.0 and 1.10.1 are Kris's. Merging to the main branch is waiting on Kris.

## 9. Kris's play tests (Tyrant's Shadow, Lv 30, 1.10.0)

| Class | Time | Damage taken | Notes |
|---|---|---|---|
| Mage | 1:04 | 912 | 2 attempts; careful play, chip damage plus big hits on staggers |
| Monk | 1:13 | 1,200 | Chi Prayer "great"; resized and moved buttons on phone |
| Lancer | 1:25 | 1,093 | first try; jumped the Cataclysm; "fun" |
| Ranger | 1:41 | 1,672 | after about 3 losses |
| Warrior | 2:03 | 2,487 | "tough", nearly died; **the target feel** |
| Guardian (Bash) | 2:43 | 4,987 | before Bulwark |
| Guardian (Bulwark) | 2:29 | 4,644 | third attempt; "niche", lost runs from over-trusting the skill |

**Reading:** every class wins. The Warrior is the hardest and is the intended feel. The Mage and Monk are the easiest, but both play-tested as fun, so they were left alone.

## 10. Known issues / open follow-ups

- **Guard Charm:** does nothing for a Guardian (both block 90%, and gear caps guard at 85% for other classes). It needs a different bonus for the Guardian.
- **Cure on the Mage:** costs 60% like every Mage spell. Consider full-price Cure if the Mage feels too safe.
- **Bots:** bot sims are unreliable under the new MP rules. Use them for crash and regression checks, not balance.
- **Report button on the board:** the button disappears once the Victory / Defeated card is closed. There's no way to reopen that fight's report from the board.
- **Lancer and the Cataclysm:** Jump is now the only outright Cataclysm dodge. That's intended, but keep it in mind for any skill changes.

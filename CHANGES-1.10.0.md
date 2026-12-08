# Crystal Circuit 1.10.0: what changed (fights reworked)

Branch: `ccr-ec4ce4cc-pnf32u` · Date: 8 December 2026 · Approved by Kris. Version, What's New, How to Play, README and NOTES updated.

## 1. What's New entry (player-facing)

> **1.10.0** · Fights reworked. Magic is now a tool, not your main weapon: spells cost more MP and nothing refills it during a fight except Ethers. The Mage still slowly regains MP and pays less for spells. Spread now splits a spell into three smaller shots. Class skills and the Limit Break take twice as long to recharge. Each fight you can drink up to 4 Potions and 1 Hi-Potion. Signature weapons no longer heal you on hit. The Monk's skill is now Chi Prayer: a heal, then a few seconds of faster fists and softer hits. Rangers shoot faster and harder. The Guardian blocks 90% but hits softer, and its skill is now Bulwark: a shield that soaks up damage and turns part of every hit into health. Sage's and Heartstone weapons now give MP back when you defeat a foe. Enemies are quicker, and some try to cut you off or hunt you down at range. The round 30 Tyrant has learned new tricks. New settings: resize the fight buttons and drag them wherever you like.

Kept secret on purpose: the Crystal Cataclysm, the Tyrant's class-based tactics, guard/perfect-guard against it, the signature softening it, the Tyrant losing its weakness, and anything about the Lv 40 Tyrant.

## 2. How to Play changes

**Fights** paragraph, current text, then the proposed text:

> Drag anywhere to move. Attack, Guard, Dodge, your class Skill and spells are on the right. Tap Guard just before a hit for a PERFECT guard. Red shapes show where an enemy attack will land: a circle, a line or a lane fills up, and the hit comes when it's full. Grey damage numbers mean the enemy resists your weapon: use magic, or hit its weakness (the coloured dot by its health bar).

> Drag anywhere to move. Attack, Guard, Dodge, your class Skill and spells are on the right; you can resize and move them in Settings. Tap Guard just before a hit for a PERFECT guard. Red shapes show where an enemy attack will land: a circle, a line or a lane fills up, and the hit comes when it's full. Grey damage numbers mean the enemy resists your weapon: use magic, or hit its weakness (the coloured dot by its health bar).

New paragraph after Fights:

> **Healing and MP.** Each fight you can drink up to 4 Potions and 1 Hi-Potion. Spells cost MP, and nothing refills it during a fight except Ethers, so save some for Cure. The Mage slowly regains MP and pays less for spells.

**Gear** paragraph: add one sentence at the end:

> Link Spread with a spell to split it into three smaller shots that seek different foes, or to widen a blast or a Cure.

## 3. Full change list (for Kris, not player-facing)
**Enemies**
- Speed: Brute 60 → 90, Gloop 95 → 120, Warden 70 → 85. Brutes dash in when you're 200–400 away.
- In groups of 2+, one enemy tries to cut you off. Dart, Wisp and Hexer hunt a player who stays at range.

**Round 30 Tyrant and Tyrant's Shadow** (secret; not in player text)
- Fights each class differently through per-class profiles (keeps away from melee, presses ranged).
- No elemental weakness (all Crystal Tyrants).
- Crystal Cataclysm at 66% and 33% health, followed by an aftershock:
  - unguarded is a KO, or 1% with a signature; guarded leaves 5–12%; a perfect guard leaves you on half health at most;
  - Lancer's Jump passes through it.
- Teaching cues: Guard button glow, defeat hint, Felix's Journal line.

**Healing and magic**
- Healing limit per fight: 4 Potions + 1 Hi-Potion.
- Signature weapons: no heal on hit.
- Spells:
  - cost Fire 20, Blizzard 20, Thunder 25, Aero 25, Cure 30 MP;
  - cooldowns Fire 1.4s, Blizzard 1.6s, Thunder 1.9s, Aero 2.2s, Cure 4s;
  - 0.5s gap between any two spells.
- No MP back during a fight except Ethers (no MP from hits or perfect guards).
- Mage: 1 MP/s refill, spells cost 60%, spell bonus 20% → 10%.
- Spread: three shots at 1/3 damage each, seeking different foes (all three hit a lone foe).
- Sage's and Heartstone weapons: MP on kill (15% of max MP per foe) replaces MP on hit.

**Classes**
- Skill cooldowns doubled; Limit gauge fills at half speed.
- Monk: Chi Prayer replaces Chi Dash. Heals 12% (signature 20%), then 5s (signature 8s) of +30% fist speed and 20% less damage taken; 12s cooldown.
- Ranger: arrows +36% damage, faster (640 → 800), point-blank penalty 70% → 80%.
- Guardian: guard blocks 90% (was 88%), strength 1.0 → 0.5. Bulwark replaces Bash: a shield worth 25% of max HP for 8s; while it's up, 25% of every hit's damage comes back as health. Signature (Mirror Aegis Mace): shots bounce back for its first 3s. 14s cooldown. Gauntlet Guardian heroes heal 12% with it.

**Settings**
- Button size: Small, Normal, Large, Extra large.
- Button layout: drag the fight buttons, spell row and item pair anywhere; Reset available.

**Known follow-ups**
- Guard Charm now does nothing for a Guardian (both block 90%).
- Bot testing no longer reflects real play under the new MP rules; Kris's play tests are the reference.
- Guardian's Bulwark not yet play-tested.
- Hub news post for 1.10.0 is Kris's.

## 4. Play tests (Kris, Tyrant's Shadow, Lv 30)
| Class | Time | Damage taken |
|---|---|---|
| Mage | 1:04 | 912 |
| Monk | 1:13 | 1,200 |
| Lancer | 1:25 | 1,093 (jumped the Cataclysm) |
| Ranger | 1:41 | 1,672 |
| Warrior | 2:03 | 2,487 (the target feel) |
| Guardian | 2:43 | 4,987 (with Bash, before Bulwark) |

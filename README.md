# Bannerfall — Ashes of the Vale

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/somempark/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/somempark/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A turn-based tactics campaign in three chapters, played on a grid in the browser.
Command Rowan's banner company — knight, archer, ember mage, cleric and rogue —
across a river ford, a crag pass and a besieged keep. Blue tiles show where a unit
can move, red tiles where it can strike, and every attack opens a forecast
(damage, hit, crit, counter) before you commit. Terrain matters: forests and
forts guard you, hills steady your archers, the mage's fire splashes, the rogue
crits hardest when an ally pins the target, and the banner lord's aura steadies
nearby blades. The Ashen host prices its moves with the same forecast you read.
Survivors level up between chapters; if Rowan falls, the banner falls.

Keyboard and mouse: click to select, move and strike; arrows/WASD move the
cursor, Enter confirms, Esc cancels, E ends the turn, Tab cycles units, M mutes.
All art and sound are drawn and synthesised in code — no assets, no network.

## Run it

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

Hand-in program (writes the dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=cheq5jyz&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>

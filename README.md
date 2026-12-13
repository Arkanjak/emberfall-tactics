# Emberfall Tactics


[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Arkanjak/emberfall-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Arkanjak/emberfall-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
A turn-based grid tactics game in the browser. Five heroes hold the Ashen
Ford bridge against eight enemies of the Ash host — goblins, orcs, a skeleton
archer, a dark mage, an ogre brute, and the Ash Warlord himself. Defeat them
all; if every hero falls, the ford is lost.

## How to play

- Click a hero. **Blue tiles** are the move range (forest and hills cost 2
  movement, the river and mountains are impassable — the bridge is the only
  crossing). Click a blue tile to move; the dotted line previews the path.
- **Red tiles** mark enemies already in weapon range. Press **ATTACK**, then
  hover an enemy to read the battle forecast — hit chance, damage, and the
  counterattack you will take — before clicking to commit.
- Terrain changes the plan: forest gives 20% evade and +1 DEF, villages and
  the castle give more cover and heal heroes who start a turn there, and a
  hill grants archers +10% hit and +2 damage.
- Each hero has an ability: Kael's **Shield Wall** (+3 DEF to himself and
  adjacent allies), Lyra's **Piercing Arrow** (ignores cover, no counter),
  Pyra's **Meteor** (splash fireball, 3-turn cooldown), Noor's **Heal**, and
  Vex's **Shadow Strike** (guaranteed crit — flank an enemy with an ally for
  a 40% crit chance on normal attacks too).
- Archers and mages strike at range 2–3 and cannot hit adjacent foes; Pyra's
  fireballs splash half damage onto every adjacent enemy. Heroes gain EXP,
  level up, and grow stronger. The enemy AI hunts wounded and soft targets
  first, so protect Noor and Pyra.
- Press **END TURN** when every hero has acted; the enemy phase plays out on
  the board. A turn-order strip, selected-unit panel, damage forecast, and
  battle log (including why an attack missed) are always on screen.

## Controls

- Mouse: select, move, target, and the ATTACK / ABILITY / WAIT / END TURN
  buttons.
- Arrow keys or WASD: move the grid cursor. Enter: select/confirm.
- Tab: cycle to the next hero who can still act. F: attack mode. Q: ability.
- E or Space: end turn. Esc: cancel targeting. R: restart. M: sound on/off
  (synthesized, off by default).

## Features

- 14×10 hand-built map: river, two-tile bridge choke point, forests, hills,
  villages, a castle, and mountains.
- 5 hero classes vs 8 enemies including a boss, each with its own vector
  portrait, weapon, HP bar, and level badge.
- Full tactics rules: terrain movement costs, cover/evade, counterattacks,
  flanking crits, splash damage, healing, buffs, cooldowns, EXP and levels.
- Animated movement, slash/arrow/fireball effects, floating damage numbers,
  phase banners, and win/lose screens with a restart.
- Fully offline static files — no libraries, no network requests.

## Running it

Open `game/index.html` in a browser, or serve the folder with any static
server (for example `node serve.ts` if present) and open the page. The
make.fun entry point is `main.ts` (Node 22, standard library only): it copies
`game/` and `screenshots/` to the output directory and writes `dossier.json`.

Screenshot scenes are built in for reproducibility:
`game/index.html?shot=cover`, `?shot=move`, `?shot=attack`, `?shot=victory`.

## Layout

- `game/index.html` — page shell
- `game/styles.css` — page layout
- `game/js/board.js` — terrain, map, movement search and pathfinding
- `game/js/units.js` — class templates and starting armies
- `game/js/ai.js` — enemy target and tile selection
- `game/js/render.js` — canvas drawing: terrain, units, HUD, effects
- `game/js/game.js` — state, turn flow, combat, input, screenshot scenes

## License

MIT — see `LICENSE`.

// ai.js — enemy decision making: pick a victim, pick a tile to strike from.
// Pure planning only; game.js animates and resolves the chosen actions.
(function () {
  'use strict';
  var EF = (window.EF = window.EF || {});
  var B = EF.Board;

  function living(units, side) {
    return units.filter(function (u) { return u.hp > 0 && u.side === side; });
  }

  // Score a hero as a victim: prefer finishing wounded heroes, then soft
  // targets (cleric/mage/archer), then whoever is closest.
  function victimScore(enemy, hero) {
    var score = 0;
    score += (1 - hero.hp / hero.maxHp) * 60;          // wounded first
    if (hero.hp <= enemy.atk) score += 45;              // killable now
    score += Math.max(0, 8 - hero.def) * 3;             // soft armor
    if (hero.cls === 'cleric' || hero.cls === 'mage') score += 12;
    score -= B.manhattan(enemy.x, enemy.y, hero.x, hero.y) * 2;
    return score;
  }

  // Plan one enemy activation.
  // Returns { moveTo:{x,y}, path:[...], target:unit|null }.
  function planActivation(enemy, units) {
    var heroes = living(units, 'hero');
    if (!heroes.length) return { moveTo: { x: enemy.x, y: enemy.y }, path: [], target: null };
    var reach = B.reachable(enemy, units);

    var best = null;
    Object.keys(reach.dist).forEach(function (k) {
      var parts = k.split(',');
      var tx = Number(parts[0]);
      var ty = Number(parts[1]);
      heroes.forEach(function (hero) {
        var d = B.manhattan(tx, ty, hero.x, hero.y);
        var canHit = d >= enemy.rangeMin && d <= enemy.rangeMax;
        var terrain = B.terrainAt(tx, ty);
        var score = victimScore(enemy, hero);
        score += terrain.def * 4 + terrain.evade * 0.15; // like cover
        if (canHit) score += 100;
        else score -= Math.max(0, d - enemy.rangeMax) * 14; // close the gap
        if (enemy.boss && canHit) score += 10;              // boss commits
        if (!best || score > best.score) {
          best = { score: score, x: tx, y: ty, target: canHit ? hero : null };
        }
      });
    });

    // No hero reachable to hit: still advance toward the nearest hero.
    if (!best) best = { x: enemy.x, y: enemy.y, target: null };
    return {
      moveTo: { x: best.x, y: best.y },
      path: B.pathTo(reach, enemy.x, enemy.y, best.x, best.y),
      target: best.target
    };
  }

  EF.AI = { planActivation: planActivation, victimScore: victimScore };
})();

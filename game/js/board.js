// board.js — terrain definitions, the Ashen Ford map, movement costs,
// BFS reachable-tile search and path reconstruction for Emberfall Tactics.
(function () {
  'use strict';
  var EF = (window.EF = window.EF || {});

  var COLS = 14;
  var ROWS = 10;
  var TILE = 62;
  var OX = 16;   // board origin x (pixels, logical 1280x800 canvas)
  var OY = 84;   // board origin y

  // Terrain table: move cost to enter, defense bonus, evade bonus (hit% cut).
  var TERRAIN = {
    '.': { name: 'Grassland', cost: 1, def: 0, evade: 0, passable: true },
    'F': { name: 'Forest', cost: 2, def: 1, evade: 20, passable: true },
    'H': { name: 'Hill', cost: 2, def: 1, evade: 10, passable: true },
    'M': { name: 'Mountain', cost: 99, def: 0, evade: 0, passable: false },
    'W': { name: 'River', cost: 99, def: 0, evade: 0, passable: false },
    'B': { name: 'Bridge', cost: 1, def: 0, evade: 0, passable: true },
    'V': { name: 'Village', cost: 1, def: 2, evade: 15, passable: true, heal: 4 },
    'C': { name: 'Castle', cost: 1, def: 3, evade: 15, passable: true, heal: 4 }
  };

  // The Ashen Ford: a river splits the map; the two bridge tiles are the
  // choke point both armies must fight over.
  var MAP = [
    '.F...M.W..F..M',
    '..F....W.F....',
    '....FF.W...V..',
    '.V..F..W..F...',
    '....H..B...C..',
    '..F....B...F..',
    '....FF.W.F....',
    '.M...H.W....V.',
    '...F...W..FF..',
    '..V..F.W.M....'
  ];

  function inBounds(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS; }
  function terrainAt(x, y) { return inBounds(x, y) ? TERRAIN[MAP[y].charAt(x)] : TERRAIN['M']; }
  function terrainChar(x, y) { return inBounds(x, y) ? MAP[y].charAt(x) : 'M'; }
  function key(x, y) { return x + ',' + y; }
  function manhattan(ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); }
  function tileCenter(x, y) { return { x: OX + x * TILE + TILE / 2, y: OY + y * TILE + TILE / 2 }; }

  function unitAt(units, x, y) {
    for (var i = 0; i < units.length; i++) {
      var u = units[i];
      if (u.hp > 0 && u.x === x && u.y === y) return u;
    }
    return null;
  }

  // Dijkstra over terrain costs (forest/hill cost 2) up to unit.move points.
  // Returns { dist: {key:cost}, prev: {key:key} } including the start tile.
  function reachable(unit, units) {
    var dist = {};
    var prev = {};
    var startK = key(unit.x, unit.y);
    dist[startK] = 0;
    var frontier = [{ x: unit.x, y: unit.y, c: 0 }];
    while (frontier.length) {
      frontier.sort(function (a, b) { return a.c - b.c; });
      var cur = frontier.shift();
      if (cur.c > dist[key(cur.x, cur.y)]) continue;
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var i = 0; i < dirs.length; i++) {
        var nx = cur.x + dirs[i][0];
        var ny = cur.y + dirs[i][1];
        if (!inBounds(nx, ny)) continue;
        var t = terrainAt(nx, ny);
        if (!t.passable) continue;
        var occupant = unitAt(units, nx, ny);
        if (occupant && occupant !== unit) continue;
        var nc = cur.c + t.cost;
        if (nc > unit.move) continue;
        var nk = key(nx, ny);
        if (dist[nk] === undefined || nc < dist[nk]) {
          dist[nk] = nc;
          prev[nk] = key(cur.x, cur.y);
          frontier.push({ x: nx, y: ny, c: nc });
        }
      }
    }
    return { dist: dist, prev: prev };
  }

  function pathTo(reach, sx, sy, tx, ty) {
    var path = [];
    var k = key(tx, ty);
    if (reach.dist[k] === undefined) return path;
    while (k !== key(sx, sy)) {
      var parts = k.split(',');
      path.unshift({ x: Number(parts[0]), y: Number(parts[1]) });
      k = reach.prev[k];
      if (!k) break;
    }
    return path;
  }

  // All tiles whose Manhattan distance from (x,y) is inside [min,max].
  function ringTiles(x, y, min, max) {
    var out = [];
    for (var ty = y - max; ty <= y + max; ty++) {
      for (var tx = x - max; tx <= x + max; tx++) {
        if (!inBounds(tx, ty)) continue;
        var d = manhattan(x, y, tx, ty);
        if (d >= min && d <= max) out.push({ x: tx, y: ty });
      }
    }
    return out;
  }

  EF.Board = {
    COLS: COLS, ROWS: ROWS, TILE: TILE, OX: OX, OY: OY,
    TERRAIN: TERRAIN, MAP: MAP,
    inBounds: inBounds, terrainAt: terrainAt, terrainChar: terrainChar,
    key: key, manhattan: manhattan, tileCenter: tileCenter,
    unitAt: unitAt, reachable: reachable, pathTo: pathTo, ringTiles: ringTiles
  };
})();

// game.js — Emberfall Tactics state, turn flow, combat resolution, enemy
// phase sequencing, keyboard/mouse input, sound synth and screenshot scenes.
(function () {
  'use strict';
  var EF = (window.EF = window.EF || {});
  var B = EF.Board;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');

  var state = null;
  var audioCtx = null;

  function freshState() {
    return {
      units: EF.Units.startingArmies(),
      selected: null, hoverUnit: null, hoverTile: null,
      cursor: { x: 2, y: 4 },
      moveTiles: null, reach: null, attackTiles: [], aoeTiles: [], allyTiles: [],
      pathPreview: [], targetIds: {},
      phase: 'player', turn: 1, mode: 'idle', // idle | selected | targeting | abilityTarget
      preview: null, log: [], effects: [], banner: null, bannerT: 0,
      over: null, kills: 0, busy: false, time: 0, soundOn: false,
      canAttack: false, canAbility: false, canWait: false,
      abilityKind: null, shot: false
    };
  }

  function log(msg) {
    state.log.push(msg);
    if (state.log.length > 30) state.log.shift();
  }
  function living(side) {
    return state.units.filter(function (u) { return u.hp > 0 && u.side === side; });
  }
  function byName(name) {
    return state.units.filter(function (u) { return u.name === name; })[0];
  }
  function showBanner(text, sub, color) {
    state.banner = { text: text, sub: sub, color: color };
    state.bannerT = state.shot ? 9999 : 1.7;
  }

  // ---------- sound (synth, off until M) ----------
  function beep(freq, dur, type, vol) {
    if (!state.soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      var o = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      o.type = type || 'square';
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.05, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (e) { /* headless / no audio: stay silent */ }
  }

  // ---------- combat math ----------
  function isRanged(u) { return u.rangeMax > 1; }
  function flanked(attacker, defender) {
    return state.units.some(function (u) {
      return u.hp > 0 && u !== attacker && u.side === attacker.side &&
        B.manhattan(u.x, u.y, defender.x, defender.y) === 1;
    });
  }
  // opts: { piercing, meteor, shadow }
  function forecast(attacker, defender, opts) {
    opts = opts || {};
    var dTerrain = B.terrainAt(defender.x, defender.y);
    var aTerrain = B.terrainAt(attacker.x, attacker.y);
    var hillBonus = (attacker.cls === 'archer' || attacker.cls === 'skeleton') &&
      B.terrainChar(attacker.x, attacker.y) === 'H';
    var hit = 90 - (opts.piercing ? 0 : dTerrain.evade) + (hillBonus ? 10 : 0);
    hit = Math.max(40, Math.min(100, hit));
    var dmg = attacker.atk - defender.def - defender.shield -
      (opts.piercing ? 0 : dTerrain.def) +
      (hillBonus ? 2 : 0) + (opts.piercing ? 4 : 0) + (opts.meteor ? 3 : 0);
    dmg = Math.max(1, dmg);
    var critChance = opts.shadow ? 100
      : attacker.cls === 'rogue' ? (flanked(attacker, defender) ? 40 : 18) : 8;
    if (opts.shadow) dmg = Math.round(dmg * 1.6);
    var dist = B.manhattan(attacker.x, attacker.y, defender.x, defender.y);
    var canCounter = !opts.piercing && defender.hp > dmg &&
      dist >= defender.rangeMin && dist <= defender.rangeMax;
    var counterHit = null, counterDmg = null;
    if (canCounter) {
      counterHit = Math.max(40, Math.min(100, 90 - aTerrain.evade));
      counterDmg = Math.max(1, defender.atk - attacker.def - attacker.shield - aTerrain.def);
    }
    var note = '';
    if (opts.shadow) note = 'Shadow Strike: guaranteed CRIT, no mercy.';
    else if (opts.piercing) note = 'Piercing Arrow ignores cover. No counter.';
    else if (opts.meteor) note = 'Meteor splashes every adjacent enemy.';
    else if (attacker.cls === 'mage' || attacker.cls === 'darkmage') note = 'Fireball splashes adjacent enemies for half.';
    else if (critChance >= 40) note = 'Flanked! ' + critChance + '% crit chance.';
    else if (dTerrain.evade > 0) note = defender.name + ' has ' + dTerrain.name + ' cover: -' + dTerrain.evade + '% to hit.';
    else if (hillBonus) note = 'High ground: +10% hit, +2 DMG.';
    return {
      attacker: attacker, defender: defender, hit: hit, dmg: dmg,
      crit: !!opts.shadow, critChance: critChance,
      counterHit: counterHit, counterDmg: counterDmg, note: note,
      title: opts.meteor ? 'METEOR FORECAST' : opts.shadow ? 'SHADOW STRIKE' :
        opts.piercing ? 'PIERCING ARROW' : 'BATTLE FORECAST'
    };
  }

  function addEffect(e) {
    e.t = e.t || 0;
    e.ttl = e.ttl || 0.7;
    state.effects.push(e);
  }
  function dmgNumber(u, text, color, big) {
    addEffect({ kind: 'dmg', x: u.x, y: u.y, text: text, color: color, big: big, ttl: 1.15 });
  }

  function gainExp(u, amount) {
    if (u.side !== 'hero' || u.hp <= 0) return;
    u.exp += amount;
    if (u.exp >= 30) {
      u.exp -= 30;
      u.level++;
      u.maxHp += 4; u.hp = Math.min(u.maxHp, u.hp + 10);
      u.atk += 2; u.def += 1;
      log(u.name + ' reached level ' + u.level + '! ATK/DEF up, HP restored.');
      addEffect({ kind: 'levelup', x: u.x, y: u.y, text: 'LEVEL UP!', color: '#ffd94d', big: true, ttl: 1.4 });
      beep(880, 0.25, 'triangle', 0.07);
    }
  }

  function checkEnd() {
    if (state.over) return true;
    if (living('enemy').length === 0) {
      state.over = 'victory';
      log('Victory! The Ashen Ford is free.');
      beep(660, 0.4, 'triangle', 0.08);
      return true;
    }
    if (living('hero').length === 0) {
      state.over = 'defeat';
      log('Defeat… the ford has fallen.');
      return true;
    }
    return false;
  }

  // Resolve one attack (with splash + counter). Calls done() when finished.
  function resolveAttack(attacker, defender, opts, done) {
    opts = opts || {};
    attacker.facing = defender.x >= attacker.x ? 1 : -1;
    defender.facing = attacker.x >= defender.x ? 1 : -1;
    attacker.lunge = 1;
    var fc = forecast(attacker, defender, opts);
    var ranged = isRanged(attacker) || opts.piercing || opts.meteor;
    if (attacker.cls === 'mage' || attacker.cls === 'darkmage' || opts.meteor) {
      addEffect({ kind: 'fireball', x: attacker.x, y: attacker.y, tx: defender.x, ty: defender.y, ttl: 0.55 });
      beep(220, 0.3, 'sawtooth', 0.04);
    } else if (ranged) {
      addEffect({ kind: 'arrow', x: attacker.x, y: attacker.y, tx: defender.x, ty: defender.y, ttl: 0.45 });
      beep(1200, 0.12, 'square', 0.03);
    } else {
      addEffect({ kind: 'slash', x: defender.x, y: defender.y, ttl: 0.45 });
      beep(340, 0.15, 'square', 0.05);
    }

    setTimeout(function () {
      var roll = Math.random() * 100;
      if (roll >= fc.hit) {
        var cover = B.terrainAt(defender.x, defender.y);
        log(attacker.name + ' missed ' + defender.name +
          (cover.evade ? ' — ' + cover.name + ' cover (' + fc.hit + '% to hit).' : ' (' + fc.hit + '% to hit).'));
        addEffect({ kind: 'miss', x: defender.x, y: defender.y, text: 'MISS', color: '#cfd8e3', ttl: 1.0 });
        gainExp(attacker, 4);
        finishTurnOf(attacker, done);
        return;
      }
      var crit = Math.random() * 100 < fc.critChance;
      var dmg = crit && !opts.shadow ? Math.round(fc.dmg * 1.6) : fc.dmg;
      defender.hp -= dmg;
      defender.flash = 1;
      dmgNumber(defender, '-' + dmg + (crit ? ' CRIT!' : ''), crit ? '#ffd94d' : '#ffffff', crit || dmg >= 14);
      log(attacker.name + (crit ? ' CRITS ' : ' hits ') + defender.name + ' for ' + dmg + ' DMG' +
        (defender.hp <= 0 ? ' — ' + defender.name + ' falls!' : ' (' + Math.max(0, defender.hp) + ' HP left).'));
      beep(crit ? 180 : 260, 0.2, 'square', 0.06);
      if (attacker.cls === 'mage' || attacker.cls === 'darkmage' || opts.meteor) {
        addEffect({ kind: 'explosion', x: defender.x, y: defender.y, ttl: 0.7 });
        state.units.forEach(function (u) {
          if (u.hp > 0 && u.side === defender.side && u !== defender &&
              B.manhattan(u.x, u.y, defender.x, defender.y) === 1) {
            var splash = Math.max(1, Math.floor(dmg / 2));
            u.hp -= splash;
            u.flash = 1;
            dmgNumber(u, '-' + splash, '#ffb02e', false);
            log('Splash burns ' + u.name + ' for ' + splash + (u.hp <= 0 ? ' — down!' : '.'));
            if (u.hp <= 0 && u.side === 'enemy') state.kills++;
          }
        });
      }
      if (defender.hp <= 0) {
        if (defender.side === 'enemy') state.kills++;
        gainExp(attacker, 22);
        if (!checkEnd()) finishTurnOf(attacker, done); else done();
        return;
      }
      gainExp(attacker, 12);
      // Counterattack
      if (fc.counterDmg !== null && attacker.hp > 0) {
        setTimeout(function () {
          defender.lunge = 1;
          addEffect({ kind: isRanged(defender) ? 'arrow' : 'slash',
            x: defender.x, y: defender.y, tx: attacker.x, ty: attacker.y, ttl: 0.45 });
          setTimeout(function () {
            if (Math.random() * 100 < fc.counterHit) {
              attacker.hp -= fc.counterDmg;
              attacker.flash = 1;
              dmgNumber(attacker, '-' + fc.counterDmg, '#ff8a8a', false);
              log(defender.name + ' counters ' + attacker.name + ' for ' + fc.counterDmg + ' DMG' +
                (attacker.hp <= 0 ? ' — ' + attacker.name + ' is down!' : '.'));
            } else {
              log(defender.name + "'s counter misses " + attacker.name + '.');
              addEffect({ kind: 'miss', x: attacker.x, y: attacker.y, text: 'MISS', color: '#cfd8e3', ttl: 1.0 });
            }
            if (!checkEnd()) finishTurnOf(attacker, done); else done();
          }, 380);
        }, 420);
      } else {
        finishTurnOf(attacker, done);
      }
    }, ranged ? 480 : 320);
  }

  function finishTurnOf(unit, done) {
    if (unit.side === 'hero') {
      unit.acted = true;
      clearSelection();
      refreshButtons();
      if (!state.over && living('hero').every(function (u) { return u.acted; })) {
        log('All heroes have acted — enemy phase!');
        setTimeout(function () { if (!state.over) endPlayerTurn(); }, 650);
      } else if (!state.over) {
        var next = living('hero').filter(function (u) { return !u.acted; })[0];
        if (next) selectUnit(next);
      }
    }
    done();
  }

  // ---------- selection / targeting ----------
  function enemiesInRange(u, min, max) {
    return living('enemy').filter(function (e) {
      var d = B.manhattan(u.x, u.y, e.x, e.y);
      return d >= min && d <= max;
    });
  }
  function clearSelection() {
    state.selected = null;
    state.moveTiles = null;
    state.reach = null;
    state.attackTiles = [];
    state.aoeTiles = [];
    state.allyTiles = [];
    state.pathPreview = [];
    state.targetIds = {};
    state.preview = null;
    state.mode = 'idle';
    state.abilityKind = null;
    refreshButtons();
  }
  function refreshButtons() {
    var u = state.selected;
    var usable = u && u.side === 'hero' && !u.acted && state.phase === 'player' && !state.busy && !state.over;
    state.canAttack = !!(usable && enemiesInRange(u, u.rangeMin, u.rangeMax).length);
    state.canAbility = !!(usable && u.cooldown <= 0);
    state.canWait = !!usable;
  }
  function selectUnit(u) {
    state.selected = u;
    state.cursor = { x: u.x, y: u.y };
    state.preview = null;
    state.aoeTiles = [];
    state.allyTiles = [];
    state.pathPreview = [];
    if (u.side === 'hero' && !u.acted && state.phase === 'player' && !u.moved) {
      state.reach = B.reachable(u, state.units);
      state.moveTiles = state.reach.dist;
    } else {
      state.reach = null;
      state.moveTiles = null;
    }
    // Red tiles on enemies already in weapon range.
    state.attackTiles = (u.side === 'hero' && !u.acted)
      ? enemiesInRange(u, u.rangeMin, u.rangeMax).map(function (e) { return { x: e.x, y: e.y }; })
      : [];
    state.targetIds = {};
    state.mode = 'selected';
    refreshButtons();
    beep(720, 0.07, 'square', 0.025);
  }

  function enterTargeting(kind) {
    var u = state.selected;
    if (!u) return;
    state.abilityKind = kind; // null = normal attack
    var min = u.rangeMin, max = u.rangeMax;
    if (kind === 'piercing' || kind === 'meteor') { min = 2; max = 4; }
    if (kind === 'shadow') { min = 1; max = 1; }
    if (kind === 'heal') {
      state.mode = 'abilityTarget';
      state.allyTiles = B.ringTiles(u.x, u.y, 0, 2).filter(function (t) {
        var a = B.unitAt(state.units, t.x, t.y);
        return a && a.side === 'hero';
      });
      state.attackTiles = [];
      state.moveTiles = null;
      log('Choose an ally to heal (+14 HP).');
      refreshButtons();
      return;
    }
    state.mode = kind ? 'abilityTarget' : 'targeting';
    state.attackTiles = B.ringTiles(u.x, u.y, min, max);
    state.moveTiles = null;
    state.targetIds = {};
    enemiesInRange(u, min, max).forEach(function (e) { state.targetIds[e.id] = true; });
    refreshButtons();
  }

  function useAbility() {
    var u = state.selected;
    if (!u || !state.canAbility) return;
    if (u.cls === 'knight') {
      state.busy = true;
      var allies = living('hero').filter(function (a) {
        return B.manhattan(a.x, a.y, u.x, u.y) <= 1;
      });
      allies.forEach(function (a) {
        a.shield = 3;
        addEffect({ kind: 'shieldfx', x: a.x, y: a.y, text: '+3 DEF', color: '#7dd8ff', ttl: 1.2 });
      });
      log('Ser Kael raises Shield Wall — ' + allies.length + ' heroes gain +3 DEF.');
      beep(520, 0.25, 'triangle', 0.06);
      setTimeout(function () {
        state.busy = false;
        finishTurnOf(u, function () {});
      }, 650);
    } else if (u.cls === 'archer') enterTargeting('piercing');
    else if (u.cls === 'mage') enterTargeting('meteor');
    else if (u.cls === 'cleric') enterTargeting('heal');
    else if (u.cls === 'rogue') enterTargeting('shadow');
  }

  function confirmTarget(target) {
    var u = state.selected;
    if (!u || state.busy) return;
    var kind = state.abilityKind;
    if (kind === 'heal') {
      if (!target || target.side !== 'hero') return;
      state.busy = true;
      var healed = Math.min(14, target.maxHp - target.hp);
      target.hp += healed;
      addEffect({ kind: 'heal', x: target.x, y: target.y, text: '+' + healed, color: '#7dffb0', big: true, ttl: 1.3 });
      log('Sister Noor heals ' + target.name + ' for ' + healed + ' HP.');
      beep(980, 0.3, 'sine', 0.06);
      gainExp(u, 14);
      setTimeout(function () {
        state.busy = false;
        finishTurnOf(u, function () {});
      }, 700);
      return;
    }
    if (!target || target.side !== 'enemy') return;
    var min = u.rangeMin, max = u.rangeMax;
    if (kind === 'piercing' || kind === 'meteor') { min = 2; max = 4; }
    if (kind === 'shadow') { min = 1; max = 1; }
    var d = B.manhattan(u.x, u.y, target.x, target.y);
    if (d < min || d > max) return;
    state.busy = true;
    if (kind === 'meteor') u.cooldown = 3;
    var opts = { piercing: kind === 'piercing', meteor: kind === 'meteor', shadow: kind === 'shadow' };
    resolveAttack(u, target, opts, function () {
      state.busy = false;
      refreshButtons();
    });
  }

  // Animate a unit along path tiles, then call done().
  function animateMove(u, path, done) {
    if (!path.length) { done(); return; }
    var i = 0;
    var from = { x: u.x, y: u.y };
    var t0 = performance.now();
    var stepMs = 150;
    function frame(now) {
      var t = Math.min(1, (now - t0) / stepMs);
      var dest = path[i];
      u.px = from.x + (dest.x - from.x) * t;
      u.py = from.y + (dest.y - from.y) * t - Math.sin(t * Math.PI) * 0.14;
      if (dest.x !== from.x) u.facing = dest.x > from.x ? 1 : -1;
      if (t < 1) { requestAnimationFrame(frame); return; }
      u.x = dest.x; u.y = dest.y; u.px = dest.x; u.py = dest.y;
      i++;
      if (i >= path.length) { done(); return; }
      from = { x: u.x, y: u.y };
      t0 = now;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function moveSelectedTo(tx, ty) {
    var u = state.selected;
    if (!u || !state.reach || state.busy) return;
    var path = B.pathTo(state.reach, u.x, u.y, tx, ty);
    if (!path.length) return;
    state.busy = true;
    state.pathPreview = [];
    animateMove(u, path, function () {
      u.moved = true;
      state.busy = false;
      var terrain = B.terrainAt(u.x, u.y);
      log(u.name + ' moves to ' + terrain.name +
        (terrain.def ? ' (+' + terrain.def + ' DEF, ' + terrain.evade + '% evade).' : '.'));
      selectUnit(u); // refresh ranges from the new tile; moved flag hides move tiles
      beep(560, 0.08, 'square', 0.03);
    });
  }

  // ---------- enemy phase ----------
  function endPlayerTurn() {
    if (state.phase !== 'player' || state.over || state.busy) return;
    clearSelection();
    state.phase = 'enemy';
    showBanner('ENEMY PHASE', 'The Ash host advances…', 'rgba(150,16,32,0.92)');
    log('— Enemy phase —');
    refreshButtons();
    var queue = living('enemy').slice();
    // Boss acts last for drama.
    queue.sort(function (a, b) { return (a.boss ? 1 : 0) - (b.boss ? 1 : 0); });
    setTimeout(function () { runEnemy(queue, 0); }, 800);
  }

  function runEnemy(queue, idx) {
    if (state.over) return;
    if (idx >= queue.length) { startPlayerTurn(); return; }
    var enemy = queue[idx];
    if (enemy.hp <= 0) { runEnemy(queue, idx + 1); return; }
    state.selected = enemy;
    var plan = EF.AI.planActivation(enemy, state.units);
    animateMove(enemy, plan.path, function () {
      var target = plan.target;
      // Re-check range after moving (heroes may have died mid-phase).
      if (!target || target.hp <= 0) {
        var inRange = living('hero').filter(function (h) {
          var d = B.manhattan(enemy.x, enemy.y, h.x, h.y);
          return d >= enemy.rangeMin && d <= enemy.rangeMax;
        });
        target = inRange.sort(function (a, b) { return a.hp - b.hp; })[0] || null;
      }
      if (target) {
        setTimeout(function () {
          resolveAttack(enemy, target, {}, function () {
            state.selected = null;
            setTimeout(function () { runEnemy(queue, idx + 1); }, 320);
          });
        }, 260);
      } else {
        setTimeout(function () { runEnemy(queue, idx + 1); }, 240);
      }
    });
  }

  function startPlayerTurn() {
    state.turn++;
    state.phase = 'player';
    state.selected = null;
    living('hero').forEach(function (u) {
      u.acted = false;
      u.moved = false;
      u.shield = 0;
      if (u.cooldown > 0) u.cooldown--;
      var t = B.terrainAt(u.x, u.y);
      if (t.heal && u.hp < u.maxHp) {
        var healed = Math.min(t.heal, u.maxHp - u.hp);
        u.hp += healed;
        addEffect({ kind: 'heal', x: u.x, y: u.y, text: '+' + healed, ttl: 1.1 });
        log(u.name + ' recovers ' + healed + ' HP in the ' + t.name + '.');
      }
    });
    showBanner('PLAYER PHASE', 'Turn ' + state.turn + ' — defeat ' + living('enemy').length + ' enemies', 'rgba(16,64,170,0.92)');
    log('— Turn ' + state.turn + ': player phase —');
    var first = living('hero')[0];
    if (first) selectUnit(first);
    refreshButtons();
  }

  function restart() {
    var sound = state ? state.soundOn : false;
    state = freshState();
    state.soundOn = sound;
    log('The Ash host holds the far bank. Cross the bridge!');
    log('Forest and villages give cover. Hills boost Lyra.');
    showBanner('PLAYER PHASE', 'Turn 1 — defeat all 8 enemies', 'rgba(16,64,170,0.92)');
    selectUnit(living('hero')[0]);
  }

  // ---------- input ----------
  function canvasPos(ev) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (canvas.width / rect.width),
      y: (ev.clientY - rect.top) * (canvas.height / rect.height)
    };
  }
  function tileAtPos(p) {
    var tx = Math.floor((p.x - B.OX) / B.TILE);
    var ty = Math.floor((p.y - B.OY) / B.TILE);
    return B.inBounds(tx, ty) ? { x: tx, y: ty } : null;
  }

  function updateHover(tile) {
    state.hoverTile = tile;
    state.hoverUnit = tile ? B.unitAt(state.units, tile.x, tile.y) : null;
    state.pathPreview = [];
    state.aoeTiles = [];
    var u = state.selected;
    if (!tile || state.phase !== 'player' || state.busy) return;
    if (state.mode === 'selected' && u && state.reach &&
        state.reach.dist[B.key(tile.x, tile.y)] !== undefined &&
        !(tile.x === u.x && tile.y === u.y)) {
      state.pathPreview = B.pathTo(state.reach, u.x, u.y, tile.x, tile.y);
    }
    // Damage preview: hovering an enemy in range (selected or targeting).
    if (u && u.side === 'hero' && state.hoverUnit && state.hoverUnit.side === 'enemy') {
      var kind = state.abilityKind;
      var min = u.rangeMin, max = u.rangeMax;
      if (kind === 'piercing' || kind === 'meteor') { min = 2; max = 4; }
      if (kind === 'shadow') { min = 1; max = 1; }
      var d = B.manhattan(u.x, u.y, tile.x, tile.y);
      if (d >= min && d <= max && (state.mode === 'targeting' || state.mode === 'abilityTarget' || state.mode === 'selected')) {
        state.preview = forecast(u, state.hoverUnit, {
          piercing: kind === 'piercing', meteor: kind === 'meteor', shadow: kind === 'shadow'
        });
        if (u.cls === 'mage' || kind === 'meteor') {
          state.aoeTiles = [{ x: tile.x, y: tile.y }].concat(
            B.ringTiles(tile.x, tile.y, 1, 1));
        }
        return;
      }
    }
    if (state.mode === 'abilityTarget' && state.abilityKind === 'heal' &&
        state.hoverUnit && state.hoverUnit.side === 'hero' && u) {
      state.preview = { attacker: u, defender: state.hoverUnit, heal: 14, title: 'HEAL' };
      return;
    }
    if (state.mode !== 'targeting' && state.mode !== 'abilityTarget') state.preview = null;
    else if (!state.hoverUnit) state.preview = state.preview; // keep last forecast while aiming
  }

  function clickTile(tile) {
    if (!tile || state.busy || state.over || state.phase !== 'player') return;
    state.cursor = { x: tile.x, y: tile.y };
    var clicked = B.unitAt(state.units, tile.x, tile.y);
    var u = state.selected;

    if (state.mode === 'targeting' || state.mode === 'abilityTarget') {
      if (clicked && ((state.abilityKind === 'heal' && clicked.side === 'hero') ||
          (state.abilityKind !== 'heal' && clicked.side === 'enemy'))) {
        confirmTarget(clicked);
      }
      return;
    }
    if (clicked && clicked.side === 'hero') { selectUnit(clicked); return; }
    if (clicked && clicked.side === 'enemy') {
      if (u && u.side === 'hero' && !u.acted) {
        var d = B.manhattan(u.x, u.y, clicked.x, clicked.y);
        if (d >= u.rangeMin && d <= u.rangeMax) {
          enterTargeting(null);
          state.preview = forecast(u, clicked, {});
          return;
        }
      }
      selectUnit(clicked); // inspect enemy
      return;
    }
    if (u && u.side === 'hero' && !u.acted && !u.moved && state.reach &&
        state.reach.dist[B.key(tile.x, tile.y)] !== undefined) {
      moveSelectedTo(tile.x, tile.y);
    }
  }

  canvas.addEventListener('mousemove', function (ev) {
    updateHover(tileAtPos(canvasPos(ev)));
  });
  canvas.addEventListener('click', function (ev) {
    var p = canvasPos(ev);
    if (state.over) {
      if (p.x > 490 && p.x < 790 && p.y > 492 && p.y < 536) restart();
      return;
    }
    var btns = EF.Render.buttons(state);
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        if (!b.enabled) return;
        if (b.id === 'attack') enterTargeting(null);
        else if (b.id === 'ability') useAbility();
        else if (b.id === 'wait' && state.selected) {
          var u = state.selected;
          log(u.name + ' waits.');
          finishTurnOf(u, function () {});
        } else if (b.id === 'endturn') endPlayerTurn();
        return;
      }
    }
    clickTile(tileAtPos(p));
  });

  document.addEventListener('keydown', function (ev) {
    var k = ev.key.toLowerCase();
    if (k === 'r') { restart(); return; }
    if (k === 'm') {
      state.soundOn = !state.soundOn;
      if (state.soundOn) beep(660, 0.15, 'triangle', 0.06);
      return;
    }
    if (state.over || state.busy || state.phase !== 'player') return;
    var c = state.cursor;
    if (k === 'arrowleft' || k === 'a') c.x = Math.max(0, c.x - 1);
    else if (k === 'arrowright' || k === 'd') c.x = Math.min(B.COLS - 1, c.x + 1);
    else if (k === 'arrowup' || k === 'w') c.y = Math.max(0, c.y - 1);
    else if (k === 'arrowdown' || k === 's') c.y = Math.min(B.ROWS - 1, c.y + 1);
    else if (k === 'enter') { clickTile({ x: c.x, y: c.y }); return; }
    else if (k === 'escape') {
      if (state.mode === 'targeting' || state.mode === 'abilityTarget') {
        var u = state.selected;
        state.abilityKind = null;
        if (u) selectUnit(u);
      } else clearSelection();
      return;
    } else if (k === 'tab') {
      ev.preventDefault();
      var heroes = living('hero').filter(function (h) { return !h.acted; });
      if (heroes.length) {
        var idx = state.selected ? heroes.indexOf(state.selected) : -1;
        selectUnit(heroes[(idx + 1) % heroes.length]);
      }
      return;
    } else if (k === 'e' || k === ' ') { ev.preventDefault(); endPlayerTurn(); return; }
    else if (k === 'q') { useAbility(); return; }
    else if (k === 'f') { if (state.canAttack) enterTargeting(null); return; }
    else return;
    ev.preventDefault();
    updateHover({ x: c.x, y: c.y });
  });

  // ---------- screenshot scenes (?shot=cover|move|attack|victory) ----------
  function place(name, x, y, hp, level) {
    var u = byName(name);
    u.x = x; u.y = y; u.px = x; u.py = y;
    if (hp !== undefined) u.hp = hp;
    if (level !== undefined) { u.level = level; }
    u.acted = false; u.moved = false;
    return u;
  }
  function shotEffect(e) { e.ttl = 9999; state.effects.push(e); }

  function setupShot(kind) {
    state = freshState();
    state.shot = true;
    if (kind === 'cover') {
      state.turn = 4;
      place('Ser Kael', 7, 4, 29, 3);
      place('Lyra', 5, 3, 24, 2);
      place('Pyra', 5, 6, 19, 3);
      place('Sister Noor', 6, 5, 26, 2);
      place('Vex', 7, 5, 21, 2);
      place('Ghorza', 8, 4, 18);
      place('Pik', 9, 5, 12);
      place('Snag', 9, 3, 20);
      place('Bonewind', 10, 7, 16);
      place('Morvain', 11, 2, 24);
      place('Urzok', 11, 5, 27);
      place('Mog the Wall', 11, 7, 38);
      place('ASH WARLORD', 10, 4, 44);
      log('Pyra\'s fireball scorches Pik for 11 DMG — splash!');
      log('Vex flanks Ghorza: crit chance up!');
      log('Ser Kael holds the bridge. Strike Ghorza!');
      selectUnit(byName('Ser Kael'));
      state.cursor = { x: 8, y: 4 };
      state.hoverUnit = byName('Ghorza');
      state.preview = forecast(byName('Ser Kael'), byName('Ghorza'), {});
      state.targetIds = {}; state.targetIds[byName('Ghorza').id] = true;
      shotEffect({ kind: 'slash', x: 8, y: 4, t: 0.4 });
      shotEffect({ kind: 'dmg', x: 9, y: 5.35, t: 0.15, text: '-11', color: '#ffb02e', big: true });
      shotEffect({ kind: 'fireball', x: 5, y: 6, tx: 9, ty: 5, t: 0.62 });
      shotEffect({ kind: 'arrow', x: 5, y: 3, tx: 9, ty: 3, t: 0.55 });
      showBanner('PLAYER PHASE', 'Turn 4 — break the bridge guard!', 'rgba(16,64,170,0.92)');
    } else if (kind === 'move') {
      state.turn = 2;
      place('Ser Kael', 5, 4, 34, 1);
      place('Lyra', 4, 4, 24, 2);
      place('Pyra', 4, 6, 22, 1);
      place('Sister Noor', 3, 7, 26, 1);
      place('Vex', 6, 5, 26, 1);
      place('Snag', 8, 3, 20);
      place('Ghorza', 8, 4, 32);
      place('Pik', 8, 5, 20);
      place('Bonewind', 9, 7, 22);
      place('Morvain', 11, 2, 24);
      place('Urzok', 11, 6, 32);
      place('Mog the Wall', 12, 7, 42);
      place('ASH WARLORD', 12, 4, 52);
      log('Lyra takes the hill: +10% hit, +2 DMG for archers.');
      log('Blue tiles = move range (forest costs 2).');
      log('Lyra can reach the bridge approach this turn.');
      selectUnit(byName('Lyra'));
      state.cursor = { x: 6, y: 4 };
      state.pathPreview = B.pathTo(state.reach, 4, 4, 6, 4);
      showBanner('PLAYER PHASE', 'Turn 2 — take the high ground', 'rgba(16,64,170,0.92)');
    } else if (kind === 'attack') {
      state.turn = 5;
      place('Ser Kael', 7, 4, 24, 3);
      place('Lyra', 5, 3, 20, 2);
      place('Pyra', 6, 5, 18, 3);
      place('Sister Noor', 4, 6, 26, 2);
      place('Vex', 8, 5, 17, 2);
      place('Ghorza', 9, 4, 21);
      place('ASH WARLORD', 10, 4, 39);
      place('Pik', 9, 5, 14);
      place('Snag', 9, 3, 15);
      place('Bonewind', 10, 6, 22);
      place('Morvain', 11, 2, 18);
      place('Urzok', 11, 5, 28);
      place('Mog the Wall', 12, 7, 35);
      log('The Ash host clusters east of the bridge…');
      log('Pyra channels Meteor — splash hits them all!');
      log('Forecast: 90% hit. The Warlord will burn too.');
      selectUnit(byName('Pyra'));
      enterTargeting('meteor');
      state.cursor = { x: 9, y: 4 };
      state.hoverUnit = byName('Ghorza');
      state.preview = forecast(byName('Pyra'), byName('Ghorza'), { meteor: true });
      state.aoeTiles = [{ x: 9, y: 4 }].concat(B.ringTiles(9, 4, 1, 1));
      shotEffect({ kind: 'fireball', x: 6, y: 5, tx: 9, ty: 4, t: 0.78 });
      shotEffect({ kind: 'explosion', x: 9, y: 4, t: 0.3 });
      shotEffect({ kind: 'dmg', x: 10, y: 4.45, t: 0.1, text: '-9', color: '#ffb02e', big: true });
      shotEffect({ kind: 'heal', x: 4, y: 6, t: 0.4, text: '+14', color: '#7dffb0', big: true });
      showBanner('PYRA — METEOR!', 'Splash damage to every adjacent enemy', 'rgba(122,32,170,0.92)');
    } else if (kind === 'victory') {
      state.turn = 6;
      state.kills = 8;
      place('Ser Kael', 9, 4, 22, 4);
      place('Lyra', 8, 3, 18, 3);
      place('Pyra', 8, 5, 15, 4);
      place('Sister Noor', 9, 6, 24, 3);
      place('Vex', 10, 4, 19, 3);
      state.units.forEach(function (u) { if (u.side === 'enemy') u.hp = 0; });
      log('Vex lands the final Shadow Strike — CRIT!');
      log('The Ash Warlord falls. The ford is free!');
      selectUnit(byName('Ser Kael'));
      state.over = 'victory';
      shotEffect({ kind: 'levelup', x: 9, y: 4, t: 0.35, text: 'LEVEL UP!', color: '#ffd94d', big: true });
      shotEffect({ kind: 'heal', x: 9, y: 6, t: 0.4, text: '+14', color: '#7dffb0', big: true });
    }
    refreshButtons();
    if (kind === 'cover' || kind === 'attack') {
      state.canAttack = true; state.canAbility = true; state.canWait = true;
    }
  }

  // ---------- main loop ----------
  var lastNow = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    state.time += dt;
    if (!state.shot) {
      state.effects = state.effects.filter(function (e) {
        e.t += dt / e.ttl;
        return e.t < 1;
      });
      if (state.bannerT > 0) {
        state.bannerT -= dt;
        if (state.bannerT <= 0) state.banner = null;
      }
    }
    state.units.forEach(function (u) {
      if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 2.4);
      if (u.lunge > 0) u.lunge = Math.max(0, u.lunge - dt * 3.2);
    });
    EF.Render.draw(ctx, state);
    requestAnimationFrame(frame);
  }

  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (shot === 'cover' || shot === 'move' || shot === 'attack' || shot === 'victory') {
    setupShot(shot);
  } else {
    restart();
  }
  requestAnimationFrame(frame);
})();

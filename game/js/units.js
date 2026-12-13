// units.js — hero/enemy class templates and the starting armies.
(function () {
  'use strict';
  var EF = (window.EF = window.EF || {});

  // Class templates. range = [min,max] Manhattan attack range.
  var CLASSES = {
    knight: { label: 'Knight', hp: 34, atk: 13, def: 6, move: 4, range: [1, 1],
      ability: 'Shield Wall', abilityText: 'Self + adjacent allies: +3 DEF',
      color: '#2f6fd6', trim: '#ffd94d', skin: '#f2c79b' },
    archer: { label: 'Archer', hp: 24, atk: 12, def: 3, move: 5, range: [2, 3],
      ability: 'Piercing Arrow', abilityText: 'Range 2-4, +4 DMG, ignores cover',
      color: '#1fae6b', trim: '#eaffb0', skin: '#e8b088' },
    mage: { label: 'Mage', hp: 22, atk: 15, def: 2, move: 4, range: [2, 3],
      ability: 'Meteor', abilityText: 'Range 2-4 splash fireball (CD 3)',
      color: '#8b3fd9', trim: '#ff9d2e', skin: '#f2c79b' },
    cleric: { label: 'Cleric', hp: 26, atk: 9, def: 4, move: 4, range: [1, 1],
      ability: 'Heal', abilityText: 'Restore 14 HP to an ally, range 2',
      color: '#f4f1e6', trim: '#19b8a6', skin: '#c98a5e' },
    rogue: { label: 'Rogue', hp: 26, atk: 12, def: 3, move: 6, range: [1, 1],
      ability: 'Shadow Strike', abilityText: 'Guaranteed crit (x1.6 DMG)',
      color: '#37414f', trim: '#ff4d6d', skin: '#e8b088' },
    goblin: { label: 'Goblin', hp: 20, atk: 10, def: 2, move: 5, range: [1, 1],
      ability: 'Stab', abilityText: '', color: '#57a639', trim: '#d8f26e', skin: '#7ec850' },
    orc: { label: 'Orc', hp: 32, atk: 13, def: 4, move: 4, range: [1, 1],
      ability: 'Chop', abilityText: '', color: '#3e7d32', trim: '#ffb02e', skin: '#5da244' },
    skeleton: { label: 'Skeleton Archer', hp: 22, atk: 11, def: 2, move: 4, range: [2, 3],
      ability: 'Bone Arrow', abilityText: '', color: '#e8e3d0', trim: '#8a2be2', skin: '#f5f0dc' },
    darkmage: { label: 'Dark Mage', hp: 24, atk: 14, def: 2, move: 4, range: [2, 3],
      ability: 'Hex Bolt', abilityText: '', color: '#4a145e', trim: '#ff3860', skin: '#c9a0dc' },
    brute: { label: 'Ogre Brute', hp: 42, atk: 15, def: 3, move: 3, range: [1, 1],
      ability: 'Smash', abilityText: '', color: '#8a5a2b', trim: '#ffcf3f', skin: '#b07a45' },
    warlord: { label: 'Ash Warlord', hp: 52, atk: 17, def: 6, move: 4, range: [1, 1],
      ability: 'Ember Blade', abilityText: 'Boss: huge HP, hits like a siege engine',
      color: '#b81f2d', trim: '#ffd94d', skin: '#e0a878' }
  };

  var nextId = 1;
  function makeUnit(cls, name, side, x, y, opts) {
    var t = CLASSES[cls];
    var u = {
      id: nextId++, cls: cls, name: name, side: side, x: x, y: y,
      px: x, py: y, // float tile position for movement animation
      hp: t.hp, maxHp: t.hp, atk: t.atk, def: t.def, move: t.move,
      rangeMin: t.range[0], rangeMax: t.range[1],
      level: 1, exp: 0, acted: false, shield: 0, cooldown: 0,
      boss: !!(opts && opts.boss), facing: side === 'hero' ? 1 : -1,
      flash: 0, lunge: 0
    };
    return u;
  }

  function startingArmies() {
    nextId = 1;
    return [
      makeUnit('knight', 'Ser Kael', 'hero', 2, 4),
      makeUnit('archer', 'Lyra', 'hero', 1, 3),
      makeUnit('mage', 'Pyra', 'hero', 1, 6),
      makeUnit('cleric', 'Sister Noor', 'hero', 2, 7),
      makeUnit('rogue', 'Vex', 'hero', 3, 5),
      makeUnit('goblin', 'Snag', 'enemy', 9, 3),
      makeUnit('orc', 'Ghorza', 'enemy', 10, 5),
      makeUnit('skeleton', 'Bonewind', 'enemy', 9, 7),
      makeUnit('darkmage', 'Morvain', 'enemy', 11, 2),
      makeUnit('orc', 'Urzok', 'enemy', 11, 6),
      makeUnit('goblin', 'Pik', 'enemy', 10, 8),
      makeUnit('brute', 'Mog the Wall', 'enemy', 12, 7),
      makeUnit('warlord', 'ASH WARLORD', 'enemy', 12, 4, { boss: true })
    ];
  }

  EF.Units = { CLASSES: CLASSES, makeUnit: makeUnit, startingArmies: startingArmies };
})();

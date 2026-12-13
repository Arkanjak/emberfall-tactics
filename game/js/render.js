// render.js — all canvas drawing: terrain, vector unit portraits, highlights,
// HUD panels (turn order / selected unit / damage preview), effects, banners.
(function () {
  'use strict';
  var EF = (window.EF = window.EF || {});
  var B = EF.Board;
  var CLASSES = EF.Units.CLASSES;

  var W = 1280, H = 800;
  var PANEL_X = 900, PANEL_W = 364;

  function hash(x, y) {
    var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function text(ctx, str, x, y, size, color, align, weight) {
    ctx.font = (weight || 'bold') + ' ' + size + 'px Arial, sans-serif';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(str, x + 1.5, y + 1.5);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  function panel(ctx, x, y, w, h, fill) {
    rr(ctx, x, y, w, h, 12);
    ctx.fillStyle = fill || 'rgba(26,18,34,0.92)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#c9962e';
    ctx.stroke();
    rr(ctx, x + 4, y + 4, w - 8, h - 8, 9);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,217,77,0.28)';
    ctx.stroke();
  }

  // ---------- terrain ----------
  function drawPine(ctx, cx, cy, s, tone) {
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(cx - 2.5 * s, cy + 8 * s, 5 * s, 8 * s);
    ctx.fillStyle = tone;
    for (var i = 0; i < 3; i++) {
      var wdt = (17 - i * 4) * s;
      var top = cy - (20 - i * 8) * s;
      ctx.beginPath();
      ctx.moveTo(cx - wdt / 2, top + 14 * s);
      ctx.lineTo(cx, top);
      ctx.lineTo(cx + wdt / 2, top + 14 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 20 * s);
    ctx.lineTo(cx + 4 * s, cy - 12 * s);
    ctx.lineTo(cx, cy - 12 * s);
    ctx.closePath();
    ctx.fill();
  }

  function drawTile(ctx, x, y, time) {
    var px = B.OX + x * B.TILE;
    var py = B.OY + y * B.TILE;
    var ch = B.terrainChar(x, y);
    var h = hash(x, y);
    var checker = (x + y) % 2 === 0;
    var grad = ctx.createLinearGradient(px, py, px, py + B.TILE);

    if (ch === 'W' || ch === 'B') {
      grad.addColorStop(0, '#1d7fd1');
      grad.addColorStop(1, '#0d4f96');
    } else if (ch === 'F') {
      grad.addColorStop(0, checker ? '#2e7d3b' : '#2a7336');
      grad.addColorStop(1, '#1e5c2a');
    } else if (ch === 'M') {
      grad.addColorStop(0, '#8d93a5');
      grad.addColorStop(1, '#5d6274');
    } else if (ch === 'H') {
      grad.addColorStop(0, checker ? '#c9a959' : '#bf9e4e');
      grad.addColorStop(1, '#9a7a38');
    } else if (ch === 'V' || ch === 'C') {
      grad.addColorStop(0, checker ? '#7fae4c' : '#77a545');
      grad.addColorStop(1, '#5d8a38');
    } else {
      grad.addColorStop(0, checker ? '#69b84a' : '#61ad42');
      grad.addColorStop(1, checker ? '#4c9334' : '#458a2e');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(px, py, B.TILE, B.TILE);

    var cx = px + B.TILE / 2;
    var cy = py + B.TILE / 2;

    if (ch === '.' || ch === 'V' || ch === 'C') {
      ctx.strokeStyle = 'rgba(20,70,20,0.5)';
      ctx.lineWidth = 2;
      for (var i = 0; i < 4; i++) {
        var gx = px + 8 + hash(x * 7 + i, y) * 46;
        var gy = py + 10 + hash(x, y * 7 + i) * 44;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx - 3, gy - 7);
        ctx.moveTo(gx + 3, gy);
        ctx.lineTo(gx + 5, gy - 8);
        ctx.stroke();
      }
      if (h > 0.72 && ch === '.') {
        ctx.fillStyle = h > 0.88 ? '#ffd94d' : '#ff8fb2';
        ctx.beginPath(); ctx.arc(px + 14 + h * 30, py + 14 + h * 26, 3, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(px + 44 - h * 18, py + 46, 2.6, 0, 7); ctx.fill();
      }
    }
    if (ch === 'F') {
      drawPine(ctx, px + 15, py + 24, 0.95, '#14532a');
      drawPine(ctx, px + 47, py + 20, 0.8, '#1b6b36');
      drawPine(ctx, px + 16, py + 50, 0.75, '#1b6b36');
      drawPine(ctx, px + 48, py + 48, 1.0, '#0f4523');
    }
    if (ch === 'H') {
      ctx.strokeStyle = 'rgba(90,64,20,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy + 16, 24, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy + 18, 15, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.fillStyle = '#8a6a30';
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy - 8); ctx.lineTo(cx, cy - 18); ctx.lineTo(cx + 8, cy - 8);
      ctx.closePath(); ctx.fill();
    }
    if (ch === 'M') {
      ctx.fillStyle = '#6b7186';
      ctx.beginPath();
      ctx.moveTo(px + 2, py + 58); ctx.lineTo(cx - 6, py + 10); ctx.lineTo(cx + 12, py + 34);
      ctx.lineTo(px + 60, py + 58); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7e8499';
      ctx.beginPath();
      ctx.moveTo(cx - 6, py + 10); ctx.lineTo(cx + 12, py + 34); ctx.lineTo(cx - 2, py + 58);
      ctx.lineTo(px + 14, py + 58); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(cx - 14, py + 24); ctx.lineTo(cx - 6, py + 10); ctx.lineTo(cx + 3, py + 25);
      ctx.lineTo(cx - 3, py + 21); ctx.lineTo(cx - 8, py + 27);
      ctx.closePath(); ctx.fill();
    }
    if (ch === 'W' || ch === 'B') {
      ctx.strokeStyle = 'rgba(190,235,255,0.75)';
      ctx.lineWidth = 2.4;
      for (var wv = 0; wv < 3; wv++) {
        var wy = py + 14 + wv * 18 + Math.sin(time * 2 + x + wv * 2) * 2;
        ctx.beginPath();
        ctx.arc(px + 16 + (wv % 2) * 14, wy, 9, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px + 42 - (wv % 2) * 10, wy + 5, 8, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    }
    if (ch === 'B') {
      ctx.fillStyle = '#9a6a38';
      ctx.fillRect(px, py + 9, B.TILE, B.TILE - 18);
      ctx.fillStyle = '#b07f45';
      for (var p = 0; p < 5; p++) ctx.fillRect(px + 3 + p * 12, py + 11, 9, B.TILE - 22);
      ctx.fillStyle = '#6e4a24';
      ctx.fillRect(px, py + 6, B.TILE, 6);
      ctx.fillRect(px, py + B.TILE - 12, B.TILE, 6);
      ctx.fillStyle = '#54381a';
      ctx.fillRect(px + 4, py + 2, 6, 12);
      ctx.fillRect(px + B.TILE - 10, py + 2, 6, 12);
      ctx.fillRect(px + 4, py + B.TILE - 14, 6, 12);
      ctx.fillRect(px + B.TILE - 10, py + B.TILE - 14, 6, 12);
    }
    if (ch === 'V') {
      ctx.fillStyle = '#f3e2c2';
      ctx.fillRect(px + 13, py + 27, 36, 27);
      ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 2;
      ctx.strokeRect(px + 13, py + 27, 36, 27);
      ctx.fillStyle = '#c0392b';
      ctx.beginPath();
      ctx.moveTo(px + 8, py + 28); ctx.lineTo(cx, py + 9); ctx.lineTo(px + 54, py + 28);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6e4a24';
      ctx.fillRect(cx - 5, py + 39, 10, 15);
      ctx.fillStyle = '#ffe27a';
      ctx.fillRect(px + 18, py + 34, 8, 8);
      ctx.fillRect(px + 37, py + 34, 8, 8);
    }
    if (ch === 'C') {
      ctx.fillStyle = '#aab2c4';
      ctx.fillRect(px + 12, py + 18, 38, 40);
      ctx.fillStyle = '#8d96ad';
      for (var bIdx = 0; bIdx < 4; bIdx++) ctx.fillRect(px + 12 + bIdx * 10, py + 10, 7, 10);
      ctx.strokeStyle = '#565e73'; ctx.lineWidth = 2;
      ctx.strokeRect(px + 12, py + 18, 38, 40);
      ctx.fillStyle = '#3a3f52';
      ctx.beginPath();
      ctx.arc(cx, py + 58, 9, Math.PI, 0);
      ctx.lineTo(cx + 9, py + 58); ctx.lineTo(cx - 9, py + 58);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe27a';
      ctx.fillRect(cx - 3, py + 28, 6, 9);
      ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, py + 12); ctx.lineTo(cx, py - 2); ctx.stroke();
      ctx.fillStyle = '#e01f35';
      ctx.beginPath();
      ctx.moveTo(cx, py - 2); ctx.lineTo(cx + 16, py + 3); ctx.lineTo(cx, py + 8);
      ctx.closePath(); ctx.fill();
    }

    ctx.strokeStyle = 'rgba(10,30,10,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, B.TILE - 1, B.TILE - 1);
  }

  // ---------- unit portraits ----------
  function drawUnitBody(ctx, u, cx, cy, s, time) {
    var t = CLASSES[u.cls];
    var bob = Math.sin(time * 3 + u.id * 1.7) * 1.6 * s;
    cy += bob;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(u.facing * s, s);
    ctx.lineJoin = 'round';
    var outline = 'rgba(12,8,18,0.9)';

    function body(color, wTop, wBot, top, bot) {
      ctx.fillStyle = color;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-wTop, top);
      ctx.lineTo(wTop, top);
      ctx.lineTo(wBot, bot);
      ctx.lineTo(-wBot, bot);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    function head(skin, r, hy) {
      ctx.fillStyle = skin;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, hy, r, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1a1220';
      ctx.beginPath(); ctx.arc(4, hy - 1, 1.9, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(-4.5, hy - 1, 1.9, 0, 7); ctx.fill();
    }
    function sword(x, y, ang, len, blade, glow) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      if (glow) {
        ctx.strokeStyle = 'rgba(255,120,30,0.65)';
        ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -len); ctx.stroke();
      }
      ctx.fillStyle = blade;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-3.4, -6); ctx.lineTo(0, -len); ctx.lineTo(3.4, -6);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c9962e';
      ctx.fillRect(-7, -7, 14, 4);
      ctx.fillStyle = '#5a3a1e';
      ctx.fillRect(-2.4, -3, 4.8, 9);
      ctx.restore();
    }
    function bow(x, y, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, 17, -Math.PI * 0.42, Math.PI * 0.42); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.6;
      var ex = x + Math.cos(-Math.PI * 0.42) * 17;
      var ey = y + Math.sin(-Math.PI * 0.42) * 17;
      var ex2 = x + Math.cos(Math.PI * 0.42) * 17;
      var ey2 = y + Math.sin(Math.PI * 0.42) * 17;
      ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex2, ey2); ctx.stroke();
      ctx.strokeStyle = '#e8dcc0';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 20, y); ctx.stroke();
      ctx.fillStyle = '#dfe6ee';
      ctx.beginPath();
      ctx.moveTo(x + 20, y - 3.6); ctx.lineTo(x + 27, y); ctx.lineTo(x + 20, y + 3.6);
      ctx.closePath(); ctx.fill();
    }
    function staff(x, orbColor, cross) {
      ctx.strokeStyle = '#5a3a1e';
      ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.moveTo(x, 22); ctx.lineTo(x, -30); ctx.stroke();
      if (cross) {
        ctx.strokeStyle = '#ffd94d';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x, -44); ctx.lineTo(x, -26);
        ctx.moveTo(x - 8, -38); ctx.lineTo(x + 8, -38);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,240,170,0.35)';
        ctx.beginPath(); ctx.arc(x, -35, 15, 0, 7); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255,150,40,0.35)';
        ctx.beginPath(); ctx.arc(x, -36, 14, 0, 7); ctx.fill();
        ctx.fillStyle = orbColor;
        ctx.strokeStyle = outline; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, -36, 8.5, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff3c4';
        ctx.beginPath(); ctx.arc(x - 2.5, -39, 3, 0, 7); ctx.fill();
      }
    }

    if (u.cls === 'knight') {
      body(t.color, 13, 17, -12, 24);
      ctx.fillStyle = t.trim; ctx.fillRect(-13, 4, 26, 5);
      ctx.fillStyle = '#d7dee9';
      ctx.strokeStyle = outline; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, -22, 11.5, Math.PI, 0); ctx.lineTo(11.5, -14); ctx.lineTo(-11.5, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1a1220'; ctx.fillRect(-7, -19, 14, 3.4);
      ctx.fillStyle = '#e01f35';
      ctx.beginPath();
      ctx.moveTo(-2, -33); ctx.quadraticCurveTo(-16, -38, -19, -26); ctx.quadraticCurveTo(-10, -28, -2, -27);
      ctx.closePath(); ctx.fill();
      // shield
      ctx.fillStyle = '#2456a8';
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-24, -10); ctx.lineTo(-9, -10); ctx.lineTo(-9, 8);
      ctx.quadraticCurveTo(-16, 20, -24, 8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd94d';
      ctx.fillRect(-18.4, -8, 4.8, 20);
      ctx.fillRect(-23, -2, 14, 4.6);
      sword(17, -6, 0.5, 34, '#eef3fa', false);
    } else if (u.cls === 'archer') {
      body(t.color, 11, 15, -12, 24);
      ctx.fillStyle = '#6e4a24'; ctx.fillRect(-12, 5, 24, 5);
      head(t.skin, 10, -21);
      ctx.fillStyle = '#14663e';
      ctx.beginPath(); ctx.arc(0, -24, 12, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(10, -14); ctx.lineTo(-11, -14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = t.trim;
      ctx.beginPath(); ctx.moveTo(6, -34); ctx.lineTo(15, -40); ctx.lineTo(11, -30); ctx.closePath(); ctx.fill();
      bow(15, -6, '#7a4a20');
    } else if (u.cls === 'mage') {
      body(t.color, 11, 18, -10, 25);
      ctx.fillStyle = t.trim;
      ctx.beginPath(); ctx.moveTo(-11, 12); ctx.lineTo(11, 12); ctx.lineTo(14, 25); ctx.lineTo(-14, 25); ctx.closePath(); ctx.fill();
      head(t.skin, 10, -19);
      ctx.fillStyle = '#f2f2f2';
      ctx.beginPath(); ctx.moveTo(-7, -13); ctx.lineTo(7, -13); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6d28b8';
      ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-15, -26); ctx.lineTo(15, -26); ctx.lineTo(4, -52); ctx.quadraticCurveTo(12, -46, 15, -40);
      ctx.lineTo(3, -42); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(0, -33, 3.4, 0, 7); ctx.fill();
      staff(18, '#ff8a1e', false);
    } else if (u.cls === 'cleric') {
      body(t.color, 11, 17, -11, 25);
      ctx.fillStyle = t.trim;
      ctx.fillRect(-3, -10, 6, 34);
      ctx.fillRect(-10, 2, 20, 5);
      head(t.skin, 10.5, -21);
      ctx.fillStyle = '#2b1a12';
      ctx.beginPath(); ctx.arc(0, -25, 11, Math.PI, 0); ctx.lineTo(11, -16); ctx.quadraticCurveTo(0, -22, -11, -16); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -27, 10, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      staff(18, '#ffe27a', true);
    } else if (u.cls === 'rogue') {
      body(t.color, 11, 14, -12, 23);
      ctx.fillStyle = t.trim;
      ctx.beginPath(); ctx.moveTo(-11, -12); ctx.lineTo(12, -12); ctx.lineTo(6, -3); ctx.lineTo(-6, -3); ctx.closePath(); ctx.fill();
      head(t.skin, 10, -21);
      ctx.fillStyle = '#222a35';
      ctx.beginPath(); ctx.arc(0, -23, 12, Math.PI * 0.9, Math.PI * 2.1); ctx.lineTo(11, -13); ctx.lineTo(-11, -13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#141a22'; ctx.fillRect(-10, -19, 20, 6);
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath(); ctx.arc(4.5, -16, 2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(-4.5, -16, 2, 0, 7); ctx.fill();
      sword(16, 0, 1.15, 24, '#cfd8e3', false);
      sword(-16, 2, -1.25, 22, '#cfd8e3', false);
    } else if (u.cls === 'goblin') {
      body('#7a4a20', 10, 13, -8, 20);
      ctx.fillStyle = t.color;
      ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-8, -22); ctx.lineTo(-24, -30); ctx.lineTo(-14, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, -22); ctx.lineTo(24, -30); ctx.lineTo(14, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
      head(t.skin, 11, -19);
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(-5, -11); ctx.lineTo(-2, -15); ctx.lineTo(0, -11); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(6, -11); ctx.lineTo(3, -15); ctx.lineTo(1, -11); ctx.closePath(); ctx.fill();
      sword(15, -2, 0.9, 22, '#b9c4d1', false);
    } else if (u.cls === 'orc') {
      body('#4a3520', 15, 18, -12, 24);
      ctx.fillStyle = '#8d96ad';
      ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(-15, -12, 9, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(15, -12, 9, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      head(t.skin, 12, -22);
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(-7, -13); ctx.lineTo(-5, -19); ctx.lineTo(-2, -13); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(7, -13); ctx.lineTo(5, -19); ctx.lineTo(2, -13); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-9, -27); ctx.lineTo(-3, -24); ctx.moveTo(9, -27); ctx.lineTo(3, -24); ctx.stroke();
      // axe
      ctx.save(); ctx.translate(18, -4); ctx.rotate(0.55);
      ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, -26); ctx.stroke();
      ctx.fillStyle = '#cfd8e3'; ctx.strokeStyle = outline; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -28); ctx.quadraticCurveTo(20, -24, 17, -6); ctx.quadraticCurveTo(8, -12, 0, -12);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (u.cls === 'skeleton') {
      body('#3b2d4d', 10, 14, -10, 23);
      ctx.strokeStyle = '#f5f0dc'; ctx.lineWidth = 3;
      for (var rib = 0; rib < 3; rib++) {
        ctx.beginPath(); ctx.arc(0, -4 + rib * 7, 8 - rib, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      }
      ctx.fillStyle = '#f5f0dc';
      ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, -21, 11, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillRect(-6, -13, 12, 6);
      ctx.fillStyle = '#14081f';
      ctx.beginPath(); ctx.arc(-4.5, -22, 3.4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(4.5, -22, 3.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#c084fc';
      ctx.beginPath(); ctx.arc(-4.5, -22, 1.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(4.5, -22, 1.5, 0, 7); ctx.fill();
      bow(15, -6, '#e8e3d0');
    } else if (u.cls === 'darkmage') {
      body(t.color, 11, 18, -10, 25);
      ctx.fillStyle = '#2a0a38';
      ctx.beginPath(); ctx.moveTo(-11, 10); ctx.lineTo(11, 10); ctx.lineTo(15, 25); ctx.lineTo(-15, 25); ctx.closePath(); ctx.fill();
      head(t.skin, 10, -19);
      ctx.fillStyle = '#1c0630';
      ctx.beginPath(); ctx.arc(0, -22, 13, Math.PI * 0.85, Math.PI * 2.15); ctx.lineTo(12, -11); ctx.lineTo(-12, -11); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e8e3d0'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(-10, -30); ctx.quadraticCurveTo(-18, -40, -13, -46); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -30); ctx.quadraticCurveTo(18, -40, 13, -46); ctx.stroke();
      ctx.fillStyle = '#ff3860';
      ctx.beginPath(); ctx.arc(4.5, -19, 2.1, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(-4.5, -19, 2.1, 0, 7); ctx.fill();
      staff(18, '#ff3860', false);
    } else if (u.cls === 'brute') {
      body('#6e4a24', 18, 20, -12, 25);
      ctx.fillStyle = t.skin;
      ctx.strokeStyle = outline; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(0, 8, 14, 13, 0, 0, 7); ctx.fill(); ctx.stroke();
      head(t.skin, 12.5, -23);
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(-7, -14); ctx.lineTo(-5, -20); ctx.lineTo(-2, -14); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(7, -14); ctx.lineTo(5, -20); ctx.lineTo(2, -14); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.translate(20, -6); ctx.rotate(0.5);
      ctx.fillStyle = '#8a5a2b'; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-4, 14); ctx.lineTo(-8, -24); ctx.quadraticCurveTo(0, -34, 8, -24); ctx.lineTo(4, 14);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#cfd8e3';
      ctx.beginPath(); ctx.arc(-4, -18, 2.6, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(4, -10, 2.6, 0, 7); ctx.fill();
      ctx.restore();
    } else if (u.cls === 'warlord') {
      ctx.fillStyle = '#5e0a14';
      ctx.beginPath();
      ctx.moveTo(-14, -16); ctx.lineTo(-30, 26); ctx.lineTo(-12, 26); ctx.lineTo(-8, -8);
      ctx.closePath(); ctx.fill();
      body('#2b2f3a', 15, 18, -13, 25);
      ctx.fillStyle = t.color;
      ctx.beginPath(); ctx.moveTo(-15, -13); ctx.lineTo(15, -13); ctx.lineTo(12, 6); ctx.lineTo(-12, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = t.trim;
      ctx.beginPath();
      ctx.moveTo(0, -10); ctx.lineTo(6, 0); ctx.lineTo(0, 10); ctx.lineTo(-6, 0);
      ctx.closePath(); ctx.fill();
      head(t.skin, 11.5, -23);
      ctx.fillStyle = '#1c1f28';
      ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, -26, 13, Math.PI, 0); ctx.lineTo(13, -17); ctx.lineTo(-13, -17); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#e8e3d0'; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.moveTo(-11, -32); ctx.quadraticCurveTo(-24, -42, -20, -52); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(11, -32); ctx.quadraticCurveTo(24, -42, 20, -52); ctx.stroke();
      ctx.fillStyle = '#ffcf3f';
      ctx.beginPath(); ctx.arc(0, -36, 4, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff3860';
      ctx.beginPath(); ctx.arc(4.5, -22, 2.2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(-4.5, -22, 2.2, 0, 7); ctx.fill();
      sword(19, -8, 0.42, 44, '#ffd9a0', true);
    }
    ctx.restore();
  }

  function drawUnit(ctx, u, state, time) {
    var c = B.tileCenter(u.px, u.py);
    var cx = c.x;
    var cy = c.y + 8;
    var scale = u.boss ? 1.22 : (u.cls === 'brute' ? 1.12 : 1.0);
    if (u.lunge) cx += u.facing * u.lunge * 16;

    // ground ring: blue heroes, red enemies
    ctx.beginPath();
    ctx.ellipse(cx, cy + 24 * scale, 24 * scale, 8.5 * scale, 0, 0, 7);
    ctx.fillStyle = u.side === 'hero' ? 'rgba(40,140,255,0.85)' : 'rgba(230,40,60,0.85)';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 24 * scale, 17 * scale, 5.6 * scale, 0, 0, 7);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fill();

    if (state.selected === u) {
      var pulse = 1 + Math.sin(time * 6) * 0.06;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 24 * scale, 30 * pulse, 11 * pulse, 0, 0, 7);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffd94d';
      ctx.stroke();
    }
    if (state.targetIds && state.targetIds[u.id]) {
      ctx.beginPath();
      ctx.arc(cx, cy - 6, 30, 0, 7);
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = '#ff2e2e';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 38, cy - 6); ctx.lineTo(cx - 24, cy - 6);
      ctx.moveTo(cx + 24, cy - 6); ctx.lineTo(cx + 38, cy - 6);
      ctx.moveTo(cx, cy - 44); ctx.lineTo(cx, cy - 30);
      ctx.stroke();
    }

    drawUnitBody(ctx, u, cx, cy, scale, time);

    if (u.flash > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy - 8, 26 * scale, 0, 7);
      ctx.fillStyle = 'rgba(255,60,60,' + (u.flash * 0.45) + ')';
      ctx.fill();
    }
    if (u.acted && u.side === 'hero' && state.phase === 'player') {
      ctx.fillStyle = 'rgba(20,16,30,0.38)';
      ctx.beginPath();
      ctx.arc(cx, cy - 6, 27 * scale, 0, 7);
      ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 20, cy - 30, 10, 0, 7);
      ctx.fillStyle = '#19b8a6'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
      text(ctx, '✓', cx + 20, cy - 29, 14, '#ffffff', 'center');
    }
    if (u.shield > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy - 6, 31 * scale, Math.PI * 0.9, Math.PI * 2.1);
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = 'rgba(110,220,255,0.95)';
      ctx.stroke();
    }

    // HP bar + number
    var bw = u.boss ? 64 : 54;
    var bx = cx - bw / 2;
    var by = cy - (u.boss ? 62 : 54);
    var frac = Math.max(0, u.hp / u.maxHp);
    rr(ctx, bx - 1.5, by - 1.5, bw + 3, 12, 4);
    ctx.fillStyle = 'rgba(10,8,16,0.88)';
    ctx.fill();
    ctx.fillStyle = frac > 0.55 ? '#35d95f' : (frac > 0.28 ? '#ffc21e' : '#ff3b30');
    if (frac > 0) {
      rr(ctx, bx, by, Math.max(7, bw * frac), 9, 3);
      ctx.fill();
    }
    text(ctx, String(Math.ceil(u.hp)), cx, by + 4.5, 11, '#ffffff', 'center');

    // level / class badge
    ctx.beginPath(); ctx.arc(cx - 22 * scale, cy + 20 * scale, 9.5, 0, 7);
    ctx.fillStyle = u.side === 'hero' ? '#1450a0' : '#7a1020';
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffd94d'; ctx.stroke();
    text(ctx, u.boss ? '★' : String(u.level), cx - 22 * scale, cy + 20.5 * scale, 11, '#ffffff', 'center');

    if (u.boss || state.selected === u || state.hoverUnit === u) {
      var label = u.name;
      ctx.font = 'bold 13px Arial, sans-serif';
      var tw = ctx.measureText(label).width + 14;
      rr(ctx, cx - tw / 2, by - 21, tw, 17, 5);
      ctx.fillStyle = u.boss ? 'rgba(120,8,20,0.92)' : 'rgba(12,20,44,0.92)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#ffd94d';
      ctx.stroke();
      text(ctx, label, cx, by - 12.5, 13, '#ffffff', 'center');
    }
  }

  // ---------- effects ----------
  function drawEffect(ctx, e, time) {
    var t = Math.min(1, Math.max(0, e.t));
    var a = B.tileCenter(e.x, e.y);
    if (e.kind === 'slash') {
      ctx.save();
      ctx.translate(a.x, a.y - 6);
      ctx.rotate(-0.7 + t * 1.5);
      ctx.beginPath();
      ctx.arc(0, 0, 28, -0.5, 0.75);
      ctx.lineWidth = 9 - t * 5;
      ctx.strokeStyle = 'rgba(255,240,190,' + (1 - t * 0.55) + ')';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 26, -0.4, 0.7);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,150,40,' + (1 - t * 0.4) + ')';
      ctx.stroke();
      ctx.restore();
    } else if (e.kind === 'arrow' || e.kind === 'fireball' || e.kind === 'bolt') {
      var b = B.tileCenter(e.tx, e.ty);
      var px = a.x + (b.x - a.x) * t;
      var py = a.y - 18 + (b.y - 18 - (a.y - 18)) * t - Math.sin(t * Math.PI) * 34;
      if (e.kind === 'arrow') {
        var ang = Math.atan2(b.y - a.y, b.x - a.x);
        ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
        ctx.strokeStyle = '#f3e2c2'; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(13, 0); ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.moveTo(13, -4); ctx.lineTo(21, 0); ctx.lineTo(13, 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ff4d6d';
        ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(-21, -5); ctx.lineTo(-19, 0); ctx.lineTo(-21, 5); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else {
        for (var i = 5; i >= 1; i--) {
          var tt = Math.max(0, t - i * 0.045);
          var qx = a.x + (b.x - a.x) * tt;
          var qy = a.y - 18 + (b.y - 18 - (a.y - 18)) * tt - Math.sin(tt * Math.PI) * 34;
          ctx.beginPath(); ctx.arc(qx, qy, 13 - i * 1.8, 0, 7);
          ctx.fillStyle = 'rgba(255,' + (120 + i * 18) + ',30,' + (0.32 - i * 0.04) + ')';
          ctx.fill();
        }
        ctx.beginPath(); ctx.arc(px, py, 14, 0, 7);
        ctx.fillStyle = e.kind === 'bolt' ? '#ff3860' : '#ff7a1e';
        ctx.fill();
        ctx.beginPath(); ctx.arc(px - 3, py - 3, 7, 0, 7);
        ctx.fillStyle = '#ffe9a8';
        ctx.fill();
      }
    } else if (e.kind === 'explosion') {
      var r = 16 + t * 52;
      var g = ctx.createRadialGradient(a.x, a.y - 8, 4, a.x, a.y - 8, r);
      g.addColorStop(0, 'rgba(255,246,200,' + (0.95 - t * 0.4) + ')');
      g.addColorStop(0.45, 'rgba(255,140,30,' + (0.9 - t * 0.45) + ')');
      g.addColorStop(1, 'rgba(220,40,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(a.x, a.y - 8, r, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,210,90,' + (1 - t) + ')';
      ctx.lineWidth = 4;
      for (var sIdx = 0; sIdx < 8; sIdx++) {
        var ang2 = sIdx * Math.PI / 4 + 0.3;
        ctx.beginPath();
        ctx.moveTo(a.x + Math.cos(ang2) * r * 0.45, a.y - 8 + Math.sin(ang2) * r * 0.45);
        ctx.lineTo(a.x + Math.cos(ang2) * r * 1.05, a.y - 8 + Math.sin(ang2) * r * 1.05);
        ctx.stroke();
      }
    } else if (e.kind === 'heal' || e.kind === 'levelup' || e.kind === 'shieldfx') {
      for (var k = 0; k < 7; k++) {
        var hx = a.x - 22 + k * 7.5;
        var hy = a.y + 12 - t * 52 - (k % 3) * 9;
        ctx.strokeStyle = e.kind === 'heal' ? 'rgba(90,255,170,0.95)' : 'rgba(255,217,77,0.95)';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(hx, hy - 6); ctx.lineTo(hx, hy + 6);
        ctx.moveTo(hx - 6, hy); ctx.lineTo(hx + 6, hy);
        ctx.stroke();
      }
      if (e.text) text(ctx, e.text, a.x, a.y - 58 - t * 16, e.big ? 27 : 21, e.color || '#7dffb0', 'center');
    } else if (e.kind === 'dmg' || e.kind === 'miss') {
      var rise = t * 30;
      var size = e.big ? 34 : 25;
      ctx.font = '900 ' + size + 'px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(20,4,4,0.9)';
      ctx.strokeText(e.text, a.x, a.y - 52 - rise);
      ctx.fillStyle = e.color || '#ffffff';
      ctx.fillText(e.text, a.x, a.y - 52 - rise);
    }
  }

  // ---------- HUD ----------
  function drawTopBar(ctx, state) {
    var g = ctx.createLinearGradient(0, 0, 0, 74);
    g.addColorStop(0, '#34182e');
    g.addColorStop(1, '#1c0f22');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 74);
    ctx.fillStyle = '#c9962e';
    ctx.fillRect(0, 72, W, 2.5);

    // flame mark
    ctx.save();
    ctx.translate(34, 36);
    ctx.fillStyle = '#ff7a1e';
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.quadraticCurveTo(15, -4, 11, 10);
    ctx.quadraticCurveTo(7, 21, 0, 21);
    ctx.quadraticCurveTo(-9, 21, -12, 9);
    ctx.quadraticCurveTo(-14, -5, -5, -13);
    ctx.quadraticCurveTo(-5, -5, 0, -2);
    ctx.quadraticCurveTo(2, -12, 0, -22);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(8, 4, 5, 13);
    ctx.quadraticCurveTo(2, 19, -2, 17);
    ctx.quadraticCurveTo(-7, 12, -4, 3);
    ctx.quadraticCurveTo(-2, -2, 0, -6);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    text(ctx, 'EMBERFALL TACTICS', 58, 27, 31, '#ffd94d', 'left', '900');
    text(ctx, 'Hold the Ashen Ford bridge', 59, 55, 15, '#e8c9a8', 'left');

    var enemiesLeft = state.units.filter(function (u) { return u.side === 'enemy' && u.hp > 0; }).length;
    rr(ctx, 452, 12, 430, 50, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,217,77,0.55)'; ctx.stroke();
    text(ctx, 'OBJECTIVE: Defeat all enemies', 667, 27, 19, '#ffffff', 'center');
    text(ctx, 'Enemies left: ' + enemiesLeft + '    Heroes standing: ' +
      state.units.filter(function (u) { return u.side === 'hero' && u.hp > 0; }).length + '/5',
      667, 51, 15, '#ffb02e', 'center');

    text(ctx, 'TURN ' + state.turn, 1130, 24, 21, '#ffffff', 'center', '900');
    var isPlayer = state.phase === 'player';
    rr(ctx, 1032, 40, 196, 26, 13);
    ctx.fillStyle = isPlayer ? '#1450d8' : '#c81f30';
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    text(ctx, isPlayer ? 'PLAYER PHASE' : 'ENEMY PHASE', 1130, 53.5, 16, '#ffffff', 'center', '900');
  }

  function miniPortrait(ctx, u, cx, cy, r, state) {
    var t = CLASSES[u.cls];
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7);
    ctx.fillStyle = u.hp <= 0 ? '#3a3a44' : t.color;
    ctx.fill();
    ctx.lineWidth = state.selected === u ? 3.6 : 2;
    ctx.strokeStyle = state.selected === u ? '#ffd94d' : (u.side === 'hero' ? '#7db8ff' : '#ff8a8a');
    ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r - 1.5, 0, 7); ctx.clip();
    var fake = { cls: u.cls, id: u.id, facing: 1, boss: u.boss };
    drawUnitBody(ctx, fake, cx, cy + r * 0.52, r / 34, 0);
    ctx.restore();
    if (u.hp <= 0) {
      ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.6, cy - r * 0.6); ctx.lineTo(cx + r * 0.6, cy + r * 0.6);
      ctx.moveTo(cx + r * 0.6, cy - r * 0.6); ctx.lineTo(cx - r * 0.6, cy + r * 0.6);
      ctx.stroke();
    } else if (u.acted && u.side === 'hero') {
      ctx.fillStyle = 'rgba(10,10,20,0.45)';
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
      text(ctx, '✓', cx, cy, 17, '#7dffb0', 'center');
    }
    // hp tick
    var frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(cx - r, cy + r + 2, r * 2, 4.5);
    ctx.fillStyle = frac > 0.5 ? '#35d95f' : (frac > 0.28 ? '#ffc21e' : '#ff3b30');
    ctx.fillRect(cx - r, cy + r + 2, r * 2 * frac, 4.5);
  }

  function drawTurnOrder(ctx, state) {
    panel(ctx, PANEL_X, 84, PANEL_W, 122);
    text(ctx, 'TURN ORDER', PANEL_X + 16, 103, 17, '#ffd94d', 'left', '900');
    text(ctx, state.phase === 'player' ? 'your move' : 'enemy moving…',
      PANEL_X + PANEL_W - 16, 103, 14, state.phase === 'player' ? '#7db8ff' : '#ff8a8a', 'right');
    var heroes = state.units.filter(function (u) { return u.side === 'hero'; });
    var enemies = state.units.filter(function (u) { return u.side === 'enemy'; });
    heroes.forEach(function (u, i) {
      miniPortrait(ctx, u, PANEL_X + 34 + i * 52, 140, 19, state);
    });
    text(ctx, 'VS', PANEL_X + 34 + 5 * 52 - 8, 140, 16, '#ff8a8a', 'center', '900');
    enemies.forEach(function (u, i) {
      miniPortrait(ctx, u, PANEL_X + 34 + i * 42, 184, 16, state);
    });
  }

  function drawSelected(ctx, state) {
    panel(ctx, PANEL_X, 214, PANEL_W, 186);
    var u = state.selected || state.hoverUnit;
    if (!u) {
      text(ctx, 'COMMAND', PANEL_X + 16, 236, 18, '#ffd94d', 'left', '900');
      var lines = [
        'Click a hero: blue tiles = move range.',
        'Red tiles = attack range. Forest and',
        'villages give cover; hills boost archers.',
        'Cross the bridge, break the Warlord!',
        '',
        'Keys: Arrows/WASD cursor · Enter select',
        'Tab next hero · E end turn · R restart'
      ];
      lines.forEach(function (ln, i) {
        text(ctx, ln, PANEL_X + 16, 264 + i * 21, 15.5, '#f0e6d2', 'left', 'normal');
      });
      return;
    }
    var t = CLASSES[u.cls];
    // portrait disc
    ctx.beginPath(); ctx.arc(PANEL_X + 52, 272, 40, 0, 7);
    var pg = ctx.createRadialGradient(PANEL_X + 40, 250, 6, PANEL_X + 52, 272, 44);
    pg.addColorStop(0, '#5a3a66');
    pg.addColorStop(1, '#241430');
    ctx.fillStyle = pg; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = u.side === 'hero' ? '#4da3ff' : '#ff5a5a'; ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(PANEL_X + 52, 272, 38, 0, 7); ctx.clip();
    drawUnitBody(ctx, { cls: u.cls, id: u.id, facing: 1, boss: u.boss }, PANEL_X + 52, 292, 1.05, state.time);
    ctx.restore();

    text(ctx, u.name, PANEL_X + 106, 240, u.name.length > 11 ? 21 : 25,
      u.side === 'hero' ? '#ffffff' : '#ffb3b3', 'left', '900');
    text(ctx, t.label + '  ·  Lv ' + u.level + (u.boss ? '  ·  BOSS' : ''),
      PANEL_X + 106, 265, 16, '#ffd94d', 'left');
    var terrain = B.terrainAt(u.x, u.y);
    text(ctx, 'on ' + terrain.name + (terrain.def ? ' (+' + terrain.def + ' DEF, ' + terrain.evade + '% evade)' : ''),
      PANEL_X + 106, 288, 14.5, '#a8e6a1', 'left', 'normal');

    // HP bar
    var bx = PANEL_X + 16, bw = PANEL_W - 32;
    rr(ctx, bx, 318, bw, 20, 6);
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fill();
    var frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = frac > 0.55 ? '#35d95f' : (frac > 0.28 ? '#ffc21e' : '#ff3b30');
    if (frac > 0) { rr(ctx, bx + 2, 320, Math.max(10, (bw - 4) * frac), 16, 5); ctx.fill(); }
    text(ctx, 'HP  ' + Math.ceil(u.hp) + ' / ' + u.maxHp, PANEL_X + PANEL_W / 2, 328.5, 15, '#ffffff', 'center', '900');

    var stats = [
      ['ATK', u.atk], ['DEF', u.def + (u.shield ? '+' + u.shield : '')],
      ['MOVE', u.move], ['RANGE', u.rangeMin === u.rangeMax ? u.rangeMin : u.rangeMin + '-' + u.rangeMax]
    ];
    stats.forEach(function (s, i) {
      var sx = PANEL_X + 16 + i * 86;
      rr(ctx, sx, 346, 78, 38, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,217,77,0.4)'; ctx.stroke();
      text(ctx, s[0], sx + 39, 357, 12, '#cbb8e8', 'center');
      text(ctx, String(s[1]), sx + 39, 374, 19, '#ffffff', 'center', '900');
    });
    if (u.side === 'hero') {
      text(ctx, '★ ' + t.ability + ': ' + t.abilityText, PANEL_X + 16, 394 - 2, 13, '#ffe9a8', 'left', 'normal');
    }
  }

  function drawPreview(ctx, state) {
    panel(ctx, PANEL_X, 408, PANEL_W, 182);
    var p = state.preview;
    if (!p) {
      text(ctx, 'BATTLE FORECAST', PANEL_X + 16, 430, 17, '#ffd94d', 'left', '900');
      var lines = state.phase === 'enemy'
        ? ['The enemy host is advancing…', 'Hold the bridge. Protect Noor', 'and Pyra — they fall fast.']
        : ['Select a hero, hover an enemy in', 'red range: hit %, damage and', 'counterattack show before you', 'commit. Forest = 20% evade,', 'castle = +3 DEF. Flank with Vex', 'for critical hits!'];
      lines.forEach(function (ln, i) {
        text(ctx, ln, PANEL_X + 16, 458 + i * 21, 15.5, '#f0e6d2', 'left', 'normal');
      });
      return;
    }
    text(ctx, p.title || 'BATTLE FORECAST', PANEL_X + 16, 430, 17, '#ffd94d', 'left', '900');
    // attacker vs defender chips
    miniPortrait(ctx, p.attacker, PANEL_X + 44, 478, 27, state);
    text(ctx, p.attacker.name, PANEL_X + 44, 520, 14, '#ffffff', 'center');
    text(ctx, 'VS', PANEL_X + PANEL_W / 2, 478, 24, '#ff5a5a', 'center', '900');
    miniPortrait(ctx, p.defender, PANEL_X + PANEL_W - 44, 478, 27, state);
    text(ctx, p.defender.name, PANEL_X + PANEL_W - 44, 520, 14, '#ffffff', 'center');

    if (p.heal) {
      text(ctx, 'Heal  +' + p.heal + ' HP', PANEL_X + PANEL_W / 2, 552, 24, '#7dffb0', 'center', '900');
      text(ctx, 'Click the ally to confirm', PANEL_X + PANEL_W / 2, 578, 14, '#cbb8e8', 'center', 'normal');
      return;
    }
    var rows = [
      ['HIT', p.hit + '%', '#7db8ff'],
      ['DMG', String(p.dmg) + (p.crit ? '  CRIT!' : ''), '#ffb02e'],
      ['COUNTER', p.counterDmg === null ? 'none' : p.counterHit + '% · ' + p.counterDmg + ' dmg', '#ff8a8a']
    ];
    rows.forEach(function (r, i) {
      var y = 546 + i * 0; // single row of three stat boxes instead
      var sx = PANEL_X + 16 + i * 114;
      rr(ctx, sx, 528, 106, 42, 8);
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill();
      ctx.lineWidth = 1.4; ctx.strokeStyle = r[2]; ctx.stroke();
      text(ctx, r[0], sx + 53, 539, 12, '#cbb8e8', 'center');
      text(ctx, r[1], sx + 53, 558, r[1].length > 9 ? 15 : 20, r[2], 'center', '900');
      void y;
    });
    if (p.note) text(ctx, p.note, PANEL_X + PANEL_W / 2, 584 - 2, 13.5, '#ffe9a8', 'center', 'normal');
  }

  // Button layout shared with game.js click handling.
  function buttons(state) {
    var y = 602;
    var bw = (PANEL_W - 44) / 2;
    return [
      { id: 'attack', label: '⚔ ATTACK', x: PANEL_X + 16, y: y, w: bw, h: 46,
        enabled: !!state.canAttack, color: '#c81f30' },
      { id: 'ability', label: '★ ABILITY', x: PANEL_X + 28 + bw, y: y, w: bw, h: 46,
        enabled: !!state.canAbility, color: '#7a2fd0' },
      { id: 'wait', label: '◷ WAIT', x: PANEL_X + 16, y: y + 56, w: bw, h: 46,
        enabled: !!state.canWait, color: '#3d4a63' },
      { id: 'endturn', label: 'END TURN ▸', x: PANEL_X + 28 + bw, y: y + 56, w: bw, h: 46,
        enabled: state.phase === 'player' && !state.over && !state.busy, color: '#b8860b' }
    ];
  }

  function drawButtons(ctx, state) {
    buttons(state).forEach(function (b) {
      rr(ctx, b.x, b.y, b.w, b.h, 10);
      ctx.fillStyle = b.enabled ? b.color : 'rgba(70,64,84,0.55)';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = b.enabled ? '#ffffff' : 'rgba(255,255,255,0.25)';
      ctx.stroke();
      if (b.enabled) {
        rr(ctx, b.x + 3, b.y + 3, b.w - 6, b.h / 2 - 4, 7);
        ctx.fillStyle = 'rgba(255,255,255,0.20)';
        ctx.fill();
      }
      text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 17,
        b.enabled ? '#ffffff' : 'rgba(255,255,255,0.45)', 'center', '900');
    });
    var sel = state.selected;
    var hint = state.over ? 'Press R to play again'
      : state.phase === 'enemy' ? 'Enemy phase — watch the bridge…'
      : state.mode === 'targeting' ? 'Click a red-ringed enemy to strike · Esc cancels'
      : state.mode === 'abilityTarget' ? 'Click a highlighted target · Esc cancels'
      : sel ? sel.name + ': click a blue tile to move, then ATTACK'
      : 'Click a hero to command · Tab cycles heroes';
    text(ctx, hint, PANEL_X + PANEL_W / 2, 728, 14.5, '#e8dcc8', 'center');
    text(ctx, 'Arrows/WASD cursor · Enter select · E end turn · R restart · M sound',
      PANEL_X + PANEL_W / 2, 752, 12.5, '#9d8fb8', 'center', 'normal');
    text(ctx, state.soundOn ? '♪ sound on' : '♪ sound off (M)', PANEL_X + PANEL_W / 2, 774, 12.5, '#9d8fb8', 'center', 'normal');
  }

  function drawLog(ctx, state) {
    var x = 16, y = 712, w = B.COLS * B.TILE, h = 76;
    panel(ctx, x, y, w, h, 'rgba(16,12,26,0.92)');
    text(ctx, 'BATTLE LOG', x + 14, y + 17, 13, '#ffd94d', 'left', '900');
    var lines = state.log.slice(-3);
    lines.forEach(function (ln, i) {
      var alpha = 0.55 + i * 0.22;
      ctx.globalAlpha = Math.min(1, alpha + 0.25);
      text(ctx, '› ' + ln, x + 118, y + 17 + i * 21, 15.5,
        i === lines.length - 1 ? '#ffffff' : '#cfc4e2', 'left', i === lines.length - 1 ? 'bold' : 'normal');
      ctx.globalAlpha = 1;
    });
  }

  function drawBoard(ctx, state, time) {
    // board frame + drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, B.OX - 6, B.OY - 4, B.COLS * B.TILE + 12, B.ROWS * B.TILE + 14, 12);
    ctx.fill();
    for (var y = 0; y < B.ROWS; y++) {
      for (var x = 0; x < B.COLS; x++) drawTile(ctx, x, y, time);
    }

    // move range (cyan)
    if (state.moveTiles) {
      Object.keys(state.moveTiles).forEach(function (k) {
        var parts = k.split(',');
        var tx = Number(parts[0]), ty = Number(parts[1]);
        if (state.selected && tx === state.selected.x && ty === state.selected.y) return;
        var px = B.OX + tx * B.TILE, py = B.OY + ty * B.TILE;
        ctx.fillStyle = 'rgba(30,170,255,0.42)';
        ctx.fillRect(px + 1.5, py + 1.5, B.TILE - 3, B.TILE - 3);
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(160,230,255,0.95)';
        ctx.strokeRect(px + 2, py + 2, B.TILE - 4, B.TILE - 4);
        ctx.beginPath();
        ctx.arc(px + B.TILE / 2, py + B.TILE / 2, 4.5, 0, 7);
        ctx.fillStyle = 'rgba(220,250,255,0.95)';
        ctx.fill();
      });
    }
    // attack range (red/orange)
    (state.attackTiles || []).forEach(function (t) {
      var px = B.OX + t.x * B.TILE, py = B.OY + t.y * B.TILE;
      ctx.fillStyle = 'rgba(255,64,32,0.34)';
      ctx.fillRect(px + 1.5, py + 1.5, B.TILE - 3, B.TILE - 3);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,150,80,0.9)';
      ctx.strokeRect(px + 2, py + 2, B.TILE - 4, B.TILE - 4);
    });
    // AoE splash tiles (bright)
    (state.aoeTiles || []).forEach(function (t) {
      var px = B.OX + t.x * B.TILE, py = B.OY + t.y * B.TILE;
      ctx.fillStyle = 'rgba(255,40,20,0.55)';
      ctx.fillRect(px + 1.5, py + 1.5, B.TILE - 3, B.TILE - 3);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffd94d';
      ctx.strokeRect(px + 2.5, py + 2.5, B.TILE - 5, B.TILE - 5);
      text(ctx, '✹', px + B.TILE / 2, py + B.TILE / 2, 24, '#ffe9a8', 'center');
    });
    // heal / ability target tiles (green)
    (state.allyTiles || []).forEach(function (t) {
      var px = B.OX + t.x * B.TILE, py = B.OY + t.y * B.TILE;
      ctx.fillStyle = 'rgba(50,230,140,0.38)';
      ctx.fillRect(px + 1.5, py + 1.5, B.TILE - 3, B.TILE - 3);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#7dffb0';
      ctx.strokeRect(px + 2, py + 2, B.TILE - 4, B.TILE - 4);
    });

    // path preview arrows
    if (state.pathPreview && state.pathPreview.length && state.selected) {
      var pts = [{ x: state.selected.x, y: state.selected.y }].concat(state.pathPreview);
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 5;
      ctx.setLineDash([2, 11]);
      ctx.lineCap = 'round';
      ctx.beginPath();
      pts.forEach(function (p, i) {
        var c = B.tileCenter(p.x, p.y);
        if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      var last = B.tileCenter(pts[pts.length - 1].x, pts[pts.length - 1].y);
      ctx.beginPath(); ctx.arc(last.x, last.y, 11, 0, 7);
      ctx.fillStyle = '#ffd94d'; ctx.fill();
      ctx.lineWidth = 2.6; ctx.strokeStyle = '#7a4a00'; ctx.stroke();
      text(ctx, '➤', last.x, last.y + 1, 13, '#5a3400', 'center');
    }

    // keyboard cursor
    if (state.cursor && state.phase === 'player' && !state.over) {
      var cpx = B.OX + state.cursor.x * B.TILE;
      var cpy = B.OY + state.cursor.y * B.TILE;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.4;
      var L = 15;
      [[cpx, cpy, 1, 1], [cpx + B.TILE, cpy, -1, 1], [cpx, cpy + B.TILE, 1, -1], [cpx + B.TILE, cpy + B.TILE, -1, -1]]
        .forEach(function (c) {
          ctx.beginPath();
          ctx.moveTo(c[0] + c[2] * L, c[1]);
          ctx.lineTo(c[0], c[1]);
          ctx.lineTo(c[0], c[1] + c[3] * L);
          ctx.stroke();
        });
    }

    // units sorted by row so southern units overlap northern ones
    var sorted = state.units.filter(function (u) { return u.hp > 0; })
      .slice().sort(function (a, b) { return a.py - b.py; });
    sorted.forEach(function (u) { drawUnit(ctx, u, state, time); });

    // frame
    rr(ctx, B.OX - 3, B.OY - 3, B.COLS * B.TILE + 6, B.ROWS * B.TILE + 6, 8);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#c9962e';
    ctx.stroke();
  }

  function drawBanner(ctx, state) {
    if (!state.banner) return;
    var b = state.banner;
    var cx = B.OX + B.COLS * B.TILE / 2;
    var cy = B.OY + 74;
    var wdt = 560;
    var g = ctx.createLinearGradient(cx - wdt / 2, 0, cx + wdt / 2, 0);
    g.addColorStop(0, 'rgba(10,6,20,0)');
    g.addColorStop(0.18, b.color);
    g.addColorStop(0.82, b.color);
    g.addColorStop(1, 'rgba(10,6,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - wdt / 2, cy - 34, wdt, 68);
    ctx.fillStyle = 'rgba(255,217,77,0.9)';
    ctx.fillRect(cx - wdt / 2 + 60, cy - 34, wdt - 120, 2.4);
    ctx.fillRect(cx - wdt / 2 + 60, cy + 31.6, wdt - 120, 2.4);
    text(ctx, b.text, cx, cy - 8, 38, '#ffffff', 'center', '900');
    if (b.sub) text(ctx, b.sub, cx, cy + 20, 16, '#ffe9a8', 'center');
  }

  function drawOverlay(ctx, state, time) {
    if (!state.over) return;
    ctx.fillStyle = 'rgba(8,4,16,0.62)';
    ctx.fillRect(0, 0, W, H);
    var victory = state.over === 'victory';
    // ember confetti
    for (var i = 0; i < 70; i++) {
      var ex = hash(i, 3) * W;
      var ey = (hash(i, 9) * H + time * (24 + hash(i, 5) * 40)) % H;
      ctx.beginPath();
      ctx.arc(ex, ey, 2 + hash(i, 7) * 3.4, 0, 7);
      ctx.fillStyle = victory
        ? (i % 3 ? 'rgba(255,180,60,0.9)' : 'rgba(125,255,176,0.9)')
        : 'rgba(255,80,60,0.75)';
      ctx.fill();
    }
    var cx = W / 2;
    panel(ctx, cx - 330, 218, 660, 330, 'rgba(24,14,34,0.96)');
    text(ctx, victory ? '★ VICTORY! ★' : 'DEFEAT', cx, 292, 76,
      victory ? '#ffd94d' : '#ff5a5a', 'center', '900');
    text(ctx, victory ? 'The Ashen Ford is free. The bridge holds!' : 'The ford has fallen to the Ash Warlord…',
      cx, 348, 21, '#ffffff', 'center');
    var heroesAlive = state.units.filter(function (u) { return u.side === 'hero' && u.hp > 0; }).length;
    var lines = [
      'Turns taken: ' + state.turn + '      Heroes standing: ' + heroesAlive + '/5',
      'Enemies defeated: ' + state.kills + ' / 8',
      victory ? 'Ser Kael plants the banner on the far bank.' : 'Regroup, use the forest cover, and try again.'
    ];
    lines.forEach(function (ln, i) {
      text(ctx, ln, cx, 396 + i * 32, 19, '#e8dcc8', 'center');
    });
    rr(ctx, cx - 150, 492, 300, 44, 11);
    ctx.fillStyle = victory ? '#1fae6b' : '#c81f30';
    ctx.fill();
    ctx.lineWidth = 2.4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    text(ctx, 'PLAY AGAIN  (R)', cx, 515, 20, '#ffffff', 'center', '900');
  }

  function draw(ctx, state) {
    var time = state.time;
    // backdrop
    var bg = ctx.createRadialGradient(450, 330, 120, 640, 420, 900);
    bg.addColorStop(0, '#3d1c34');
    bg.addColorStop(0.55, '#221026');
    bg.addColorStop(1, '#12081a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    // drifting embers behind the board
    for (var i = 0; i < 46; i++) {
      var ex = (hash(i, 21) * W + Math.sin(time * 0.7 + i) * 14 + W) % W;
      var ey = H - ((hash(i, 33) * H + time * (13 + hash(i, 4) * 22)) % H);
      ctx.beginPath();
      ctx.arc(ex, ey, 1.4 + hash(i, 8) * 2.4, 0, 7);
      ctx.fillStyle = 'rgba(255,' + (140 + Math.floor(hash(i, 6) * 80)) + ',50,0.55)';
      ctx.fill();
    }

    drawTopBar(ctx, state);
    drawBoard(ctx, state, time);
    drawTurnOrder(ctx, state);
    drawSelected(ctx, state);
    drawPreview(ctx, state);
    drawButtons(ctx, state);
    drawLog(ctx, state);
    state.effects.forEach(function (e) { drawEffect(ctx, e, time); });
    drawBanner(ctx, state);
    drawOverlay(ctx, state, time);

    // vignette
    var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.52, W / 2, H / 2, H * 0.98);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  EF.Render = { draw: draw, buttons: buttons, W: W, H: H };
})();

'use strict';
// Pantry Pellet Cat — canvas renderer.
// Side-view kitchen run-and-gun: themed backdrops per level (Kitchen,
// Pantry, Cellar), detailed cat + vermin sprites, pickups, particles, HUD.
const RENDER = (() => {
  const VW = 960, VH = 540, GY = () => VH - 90;
  const FX = (typeof window !== 'undefined' ? window.FX : require('./fx.js'));
  let T = 0;

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, ((n >> 16) & 255) * (1 + f)));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) * (1 + f)));
    const b = Math.max(0, Math.min(255, (n & 255) * (1 + f)));
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  const sy = (s, y) => GY() - (DATA.world.ground - y);

  // ---------- backdrops ----------
  function backdrop(s) {
    const name = DATA.levels[s.level] ? DATA.levels[s.level].name : 'Kitchen';
    const top = { Kitchen: '#2a2018', Pantry: '#241a10', Cellar: '#14100c' }[name] || '#241a10';
    const bot = { Kitchen: '#171008', Pantry: '#120c08', Cellar: '#0a0806' }[name] || '#120c08';
    const g = ctx2g(top, bot);
    function ctx2g(a, b) { const gr = lastCtx.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; }
    lastCtx.fillStyle = g; lastCtx.fillRect(0, 0, VW, VH);

    const cam = s.camX;
    // tiled wall band
    lastCtx.fillStyle = name === 'Cellar' ? '#241c16' : '#3a2f24';
    lastCtx.fillRect(0, 60, VW, GY() - 60);
    lastCtx.strokeStyle = 'rgba(0,0,0,0.3)'; lastCtx.lineWidth = 1;
    const tile = 64;
    for (let x = -(cam % tile); x < VW + tile; x += tile) {
      lastCtx.beginPath(); lastCtx.moveTo(x, 60); lastCtx.lineTo(x, GY()); lastCtx.stroke();
      lastCtx.beginPath(); lastCtx.moveTo(0, 60 + ((x / tile) % 2) * 30); lastCtx.lineTo(VW, 60 + ((x / tile) % 2) * 30); lastCtx.stroke();
    }
    // level props scrolling slowly
    if (name === 'Kitchen') {
      // counters + hanging pans
      lastCtx.fillStyle = '#4a3a28';
      for (let x = 120 - cam * 0.9; x < VW + 200; x += 420) lastCtx.fillRect(x, GY() - 120, 160, 120);
      lastCtx.fillStyle = '#6a5638';
      for (let x = 200 - cam * 0.9; x < VW + 200; x += 420) lastCtx.fillRect(x, GY() - 128, 160, 10);
      for (let x = 260 - cam * 0.95; x < VW + 100; x += 380) {
        lastCtx.strokeStyle = '#7a8a96'; lastCtx.lineWidth = 3;
        lastCtx.beginPath(); lastCtx.arc(x, 110, 16, 0, 7); lastCtx.stroke();
        lastCtx.beginPath(); lastCtx.moveTo(x, 94); lastCtx.lineTo(x, 74); lastCtx.stroke();
      }
      // window light
      FX.glow(lastCtx, VW * 0.78, 120, 120, '#ffca6a', 0.12);
    } else if (name === 'Pantry') {
      // shelves with jars
      lastCtx.fillStyle = '#2e2016';
      for (let y = 100; y < GY() - 60; y += 110) lastCtx.fillRect(0, y, VW, 8);
      for (let x = 80 - (cam * 0.85 % 300); x < VW + 100; x += 300) {
        for (let y = 84; y < GY() - 80; y += 110) {
          lastCtx.fillStyle = ['#7a5a3a', '#5a6a7a', '#6a5a7a'][(x / 300 | 0) % 3];
          lastCtx.fillRect(x, y, 22, 30);
          lastCtx.fillStyle = 'rgba(255,255,255,0.15)'; lastCtx.fillRect(x + 3, y + 4, 5, 20);
        }
      }
    } else {
      // cellar: brick + crates + drips
      lastCtx.fillStyle = '#1a1410'; lastCtx.fillRect(0, 60, VW, GY() - 60);
      lastCtx.strokeStyle = 'rgba(0,0,0,0.4)';
      for (let y = 60; y < GY(); y += 26) { lastCtx.beginPath(); lastCtx.moveTo(0, y); lastCtx.lineTo(VW, y); lastCtx.stroke(); }
      for (let i = 0; i < 6; i++) {
        const x = ((i * 311 - cam * 0.8) % (VW + 200) + VW + 200) % (VW + 200) - 100;
        lastCtx.fillStyle = '#3a2c1e'; lastCtx.fillRect(x, GY() - 90 - (i % 2) * 40, 70, 70 + (i % 2) * 40);
        lastCtx.strokeStyle = 'rgba(0,0,0,0.4)'; lastCtx.strokeRect(x, GY() - 90 - (i % 2) * 40, 70, 70 + (i % 2) * 40);
      }
      // hanging bulb
      FX.glow(lastCtx, VW * 0.3, 90, 140, '#ffca6a', 0.18);
      lastCtx.fillStyle = '#ffd98a'; lastCtx.beginPath(); lastCtx.arc(VW * 0.3, 90, 6, 0, 7); lastCtx.fill();
    }
    // ground: checkered kitchen tiles / wood / stone
    const gg = lastCtx.createLinearGradient(0, GY(), 0, VH);
    if (name === 'Kitchen') { gg.addColorStop(0, '#8a8078'); gg.addColorStop(1, '#5a524a'); }
    else if (name === 'Pantry') { gg.addColorStop(0, '#6a5638'); gg.addColorStop(1, '#3a2c1a'); }
    else { gg.addColorStop(0, '#3a3630'); gg.addColorStop(1, '#1c1a16'); }
    lastCtx.fillStyle = gg; lastCtx.fillRect(0, GY(), VW, VH - GY());
    lastCtx.strokeStyle = 'rgba(0,0,0,0.25)'; lastCtx.lineWidth = 1;
    if (name === 'Kitchen') {
      for (let x = -(cam % 48); x < VW + 48; x += 48) { lastCtx.beginPath(); lastCtx.moveTo(x, GY()); lastCtx.lineTo(x - 12, VH); lastCtx.stroke(); }
      lastCtx.fillStyle = 'rgba(255,255,255,0.05)';
      for (let x = -(cam % 96); x < VW + 96; x += 96) lastCtx.fillRect(x, GY() + 10, 48, VH - GY() - 20);
    } else {
      lastCtx.beginPath(); lastCtx.moveTo(0, GY()); lastCtx.lineTo(VW, GY()); lastCtx.stroke();
      lastCtx.strokeStyle = 'rgba(255,255,255,0.06)';
      for (let x = -(cam % 90); x < VW + 90; x += 90) { lastCtx.beginPath(); lastCtx.moveTo(x, GY()); lastCtx.lineTo(x - 15, VH); lastCtx.stroke(); }
    }
  }
  let lastCtx;

  // ---------- sprites ----------
  function cat(ctx2, sx, syy, p, t) {
    const f = p.face, air = !p.onGround;
    ctx2.save(); ctx2.translate(sx, syy);
    if (p.hurtT > 0 && ((p.hurtT * 12) | 0) % 2 === 0) ctx2.globalAlpha = 0.4;
    const bob = air ? 0 : Math.sin(t * 10 + sx) * 1.5;
    ctx2.translate(0, bob);
    // shadow
    ctx2.fillStyle = 'rgba(0,0,0,0.3)';
    ctx2.beginPath(); ctx2.ellipse(0, 2, 18, 5, 0, 0, 7); ctx2.fill();
    // tail
    ctx2.strokeStyle = '#ffb300'; ctx2.lineWidth = 5; ctx2.lineCap = 'round';
    ctx2.beginPath(); ctx2.moveTo(-f * 14, -16);
    ctx2.quadraticCurveTo(-f * 26, -24 + Math.sin(t * 4) * 3, -f * 30, -12 + Math.cos(t * 5) * 4); ctx2.stroke();
    // body
    const bg = ctx2.createLinearGradient(0, -34, 0, 0);
    bg.addColorStop(0, '#ffc233'); bg.addColorStop(1, '#e8960c');
    ctx2.fillStyle = bg;
    ctx2.beginPath(); ctx2.ellipse(0, -14, 17, 12, 0, 0, 7); ctx2.fill();
    ctx2.strokeStyle = 'rgba(120,60,0,0.6)'; ctx2.lineWidth = 1.5; ctx2.stroke();
    // legs
    ctx2.strokeStyle = '#e8960c'; ctx2.lineWidth = 4;
    const lp = air ? 0 : Math.sin(t * 12) * 3;
    ctx2.beginPath(); ctx2.moveTo(-8, -4); ctx2.lineTo(-8 + lp, 0); ctx2.stroke();
    ctx2.beginPath(); ctx2.moveTo(8, -4); ctx2.lineTo(8 - lp, 0); ctx2.stroke();
    // head
    const hx = f * 13, hy = -30;
    ctx2.fillStyle = '#ffc233'; ctx2.beginPath(); ctx2.arc(hx, hy, 10, 0, 7); ctx2.fill();
    ctx2.strokeStyle = 'rgba(120,60,0,0.6)'; ctx2.stroke();
    // ears
    ctx2.fillStyle = '#ffc233';
    ctx2.beginPath(); ctx2.moveTo(hx - 7 + f * 2, hy - 8); ctx2.lineTo(hx - 4 + f * 5, hy - 17); ctx2.lineTo(hx + 1 + f * 2, hy - 9); ctx2.closePath(); ctx2.fill();
    ctx2.beginPath(); ctx2.moveTo(hx + 5 + f * 3, hy - 9); ctx2.lineTo(hx + 9 + f * 5, hy - 17); ctx2.lineTo(hx + 10 + f * 2, hy - 7); ctx2.closePath(); ctx2.fill();
    ctx2.fillStyle = '#ff8a80';
    ctx2.beginPath(); ctx2.moveTo(hx - 5 + f * 2, hy - 9); ctx2.lineTo(hx - 4 + f * 4, hy - 14); ctx2.lineTo(hx, hy - 9); ctx2.closePath(); ctx2.fill();
    // face
    ctx2.fillStyle = '#263238';
    ctx2.beginPath(); ctx2.arc(hx + f * 4, hy - 2, 1.8, 0, 7); ctx2.fill();
    ctx2.beginPath(); ctx2.arc(hx + f * 8, hy - 1, 1.4, 0, 7); ctx2.fill(); // nose
    // whiskers
    ctx2.strokeStyle = 'rgba(255,255,255,0.6)'; ctx2.lineWidth = 0.8;
    for (const dy of [-3, 0, 3]) { ctx2.beginPath(); ctx2.moveTo(hx + f * 8, hy + dy); ctx2.lineTo(hx + f * 20, hy + dy - 2); ctx2.stroke(); }
    ctx2.restore();
  }

  function vermin(ctx2, e, sx, syy, t) {
    const r = e.r;
    ctx2.save(); ctx2.translate(sx, syy);
    if (e.hitT > 0) ctx2.globalAlpha = 0.5 + 0.5 * Math.sin(t * 40);
    // shadow
    ctx2.fillStyle = 'rgba(0,0,0,0.3)';
    ctx2.beginPath(); ctx2.ellipse(0, 1, r * 1.1, r * 0.35, 0, 0, 7); ctx2.fill();
    const bodyCol = e.type === 'boss' ? '#5d4037' : e.type === 'rat' ? '#8d6e63' : e.type === 'roach' ? '#6d4c41' : '#a1887f';
    const dark = e.type === 'boss' ? '#3e2723' : shade(bodyCol, -0.3);
    if (e.type === 'roach') {
      // roach: flat ellipse + wings
      ctx2.fillStyle = bodyCol;
      ctx2.beginPath(); ctx2.ellipse(0, -r * 0.6, r * 1.2, r * 0.55, 0, 0, 7); ctx2.fill();
      ctx2.fillStyle = dark;
      ctx2.beginPath(); ctx2.ellipse(0, -r * 0.75, r * 0.8, r * 0.3, 0, 0, 7); ctx2.fill();
      ctx2.strokeStyle = dark; ctx2.lineWidth = 1;
      for (let i = -1; i <= 1; i++) { ctx2.beginPath(); ctx2.moveTo(i * r * 0.5, -r); ctx2.lineTo(i * r * 0.7, -r * 1.5); ctx2.stroke(); }
    } else {
      // mouse/rat/boss: body + head + ears + tail + legs
      ctx2.fillStyle = bodyCol;
      ctx2.beginPath(); ctx2.ellipse(0, -r * 0.7, r, r * 0.75, 0, 0, 7); ctx2.fill();
      ctx2.strokeStyle = dark; ctx2.lineWidth = 1.5; ctx2.stroke();
      // head
      const hx = e.face * r * 0.8;
      ctx2.beginPath(); ctx2.arc(hx, -r * 1.1, r * 0.55, 0, 7); ctx2.fill(); ctx2.stroke();
      // ears
      ctx2.fillStyle = dark;
      ctx2.beginPath(); ctx2.arc(hx - r * 0.3, -r * 1.5, r * 0.28, 0, 7); ctx2.fill();
      ctx2.beginPath(); ctx2.arc(hx + r * 0.35, -r * 1.45, r * 0.24, 0, 7); ctx2.fill();
      // eye + nose
      ctx2.fillStyle = '#ff5252'; ctx2.beginPath(); ctx2.arc(hx + e.face * r * 0.2, -r * 1.15, 1.4, 0, 7); ctx2.fill();
      ctx2.fillStyle = '#ff8a80'; ctx2.beginPath(); ctx2.arc(hx + e.face * r * 0.55, -r * 1.0, 1.6, 0, 7); ctx2.fill();
      // tail
      ctx2.strokeStyle = dark; ctx2.lineWidth = 2; ctx2.lineCap = 'round';
      ctx2.beginPath(); ctx2.moveTo(-e.face * r * 0.9, -r * 0.5);
      ctx2.quadraticCurveTo(-e.face * r * 1.8, -r * 0.2 + Math.sin(t * 6 + sx) * 3, -e.face * r * 2.2, -r * 0.9); ctx2.stroke();
      // legs scurry
      const lp = Math.sin(t * 14 + sx) * r * 0.3;
      ctx2.strokeStyle = dark; ctx2.lineWidth = 2;
      ctx2.beginPath(); ctx2.moveTo(-r * 0.4, -r * 0.2); ctx2.lineTo(-r * 0.4 + lp, 0); ctx2.stroke();
      ctx2.beginPath(); ctx2.moveTo(r * 0.4, -r * 0.2); ctx2.lineTo(r * 0.4 - lp, 0); ctx2.stroke();
    }
    if (e.type === 'boss') {
      // crown
      ctx2.fillStyle = '#ffd54f';
      ctx2.beginPath(); ctx2.moveTo(-r * 0.5, -r * 1.9); ctx2.lineTo(-r * 0.5, -r * 2.3); ctx2.lineTo(-r * 0.25, -r * 2.0); ctx2.lineTo(0, -r * 2.5); ctx2.lineTo(r * 0.25, -r * 2.0); ctx2.lineTo(r * 0.5, -r * 2.3); ctx2.lineTo(r * 0.5, -r * 1.9); ctx2.closePath(); ctx2.fill();
    }
    ctx2.restore();
  }

  // ---------- main ----------
  let ctx;

  function draw(c, s) {
    ctx = c; lastCtx = c;
    T += 1 / 60;
    ctx.save();
    if (s.shake > 0) {
      ctx.translate((Math.random() - 0.5) * s.shake * 30, (Math.random() - 0.5) * s.shake * 30);
    }
    backdrop(s);

    if (s.phase === 'title') { ctx.restore(); return drawTitle(s); }
    if (s.phase === 'win' || s.phase === 'over') { ctx.restore(); return drawEnd(s); }

    const cam = s.camX;
    // shelf props (world-anchored)
    const lvLen = DATA.levels[s.level].length;
    for (let x = 200; x < lvLen; x += 400) {
      const sx = x - cam;
      if (sx < -40 || sx > VW + 40) continue;
      ctx.fillStyle = '#3e2723'; ctx.fillRect(sx, GY() - 46, 26, 46);
      ctx.fillStyle = '#5d4037'; ctx.fillRect(sx - 4, GY() - 52, 34, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(sx + 4, GY() - 40, 4, 30);
    }

    // pickups
    for (const pk of s.pickups) {
      const sx = pk.x - cam;
      if (sx < -20 || sx > VW + 20) continue;
      const blink = pk.t < 3 && ((pk.t * 6) | 0) % 2 === 0; if (blink) continue;
      const py = sy(s, pk.y) - 20;
      ctx.save(); ctx.translate(sx, py);
      FX.glow(ctx, 0, 0, 16, pk.color, 0.4 + 0.2 * Math.sin(T * 4 + pk.x));
      if (pk.effect === 'heal') { // fish
        ctx.fillStyle = pk.color;
        ctx.beginPath(); ctx.ellipse(0, 0, 9, 5, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(14, -5); ctx.lineTo(14, 5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-4, -1, 1.4, 0, 7); ctx.fill();
      } else if (pk.effect === 'speed') { // yarn ball
        ctx.fillStyle = pk.color; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill();
        ctx.strokeStyle = '#7b1fa2'; ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, 3 + i * 2, i, i + 2); ctx.stroke(); }
      } else { // catnip leaf
        ctx.fillStyle = pk.color;
        ctx.beginPath(); ctx.ellipse(0, 0, 8, 4.5, -0.5, 0, 7); ctx.fill();
        ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-7, 3); ctx.lineTo(7, -3); ctx.stroke();
      }
      ctx.restore();
    }

    // enemies
    for (const e of s.enemies) {
      const sx = e.x - cam;
      if (sx < -60 || sx > VW + 60) continue;
      vermin(ctx, e, sx, sy(s, e.y), T);
      if (e.type === 'boss' && e.hp < e.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(sx - e.r, sy(s, e.y) - e.r * 2 - 14, e.r * 2, 5);
        ctx.fillStyle = '#ef5350'; ctx.fillRect(sx - e.r, sy(s, e.y) - e.r * 2 - 14, e.r * 2 * (e.hp / e.maxHp), 5);
      }
    }
    // enemy projs
    for (const b of s.eprojs) {
      const sx = b.x - cam;
      FX.glow(ctx, sx, sy(s, b.y), 12, '#ef5350', 0.6);
      ctx.fillStyle = '#ff8a80'; ctx.beginPath(); ctx.arc(sx, sy(s, b.y), 6, 0, 7); ctx.fill();
    }
    // player
    if (s.p.alive) {
      cat(ctx, s.p.x - cam, sy(s, s.p.y), s.p, T);
    } else {
      // ghost marker
      FX.text(ctx, '× × ×', s.p.x - cam, sy(s, s.p.y) - 30, 26, '#ef5350', { bold: true });
    }
    // pellets
    for (const b of s.projs) {
      const sx = b.x - cam, syy = sy(s, b.y);
      FX.glow(ctx, sx, syy, 8, '#ffe082', 0.5);
      ctx.fillStyle = '#fff8e1'; ctx.beginPath(); ctx.arc(sx, syy, 4, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(160,120,40,0.8)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sx - 2, syy); ctx.lineTo(sx + 2, syy); ctx.stroke();
    }
    // particles
    for (const pt of s.parts) {
      ctx.globalAlpha = Math.min(1, pt.t * 2);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x - cam, sy(s, pt.y), pt.r || 3, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    hud(s);
    FX.vignette(ctx, VW, VH, 0.4);
  }

  function hud(s) {
    const p = s.p;
    // top bar
    FX.panel(ctx, 10, 8, VW - 20, 46, { radius: 10, fill: 'rgba(10,12,20,0.85)', border: 'rgba(255,179,0,0.3)' });
    FX.text(ctx, (DATA.levels[s.level] ? DATA.levels[s.level].name : '').toUpperCase() +
      `  ·  WAVE ${s.wave + 1}/${DATA.levels[s.level].waves.length}`, 20, 20, 13, '#ffb300', { align: 'left', bold: true });
    FX.text(ctx, `SCORE ${s.score}`, 20, 38, 12, '#ffd54f', { align: 'left' });
    // HP bar
    const bw = 220, bx = VW - bw - 20;
    FX.bar(ctx, bx, 16, bw, 14, p.hp / p.maxHp, { fg: '#7cb342', fg2: '#9ccc65', bg: 'rgba(120,40,40,0.6)' });
    FX.text(ctx, 'HP', bx - 8, 23, 10, '#ef9a9a', { align: 'right' });
    // active buffs
    let bxp = bx;
    if (p.speedT > 0) { FX.panel(ctx, bxp - 64, 36, 58, 16, { radius: 5, fill: 'rgba(80,140,220,0.4)', border: '#5ac8fa' }); FX.text(ctx, 'SPEED', bxp - 35, 44, 9, '#bfe8ff', { bold: true }); bxp -= 66; }
    if (p.dmgT > 0) { FX.panel(ctx, bxp - 64, 36, 58, 16, { radius: 5, fill: 'rgba(220,120,60,0.4)', border: '#ffab91' }); FX.text(ctx, 'DMG×', bxp - 35, 44, 9, '#ffd0b8', { bold: true }); }
    // msg
    if (s.msgT > 0 && s.msg) {
      FX.text(ctx, s.msg, VW / 2, VH - 14, 16, '#ffd54f', { bold: true, stroke: true, strokeColor: 'rgba(0,0,0,0.85)', alpha: Math.min(1, s.msgT) });
    }
    if (s.phase === 'inter') {
      FX.darkness(ctx, VW, VH, 0.45);
      FX.text(ctx, 'WAVE CLEAR!', VW / 2, VH / 2 - 20, 44, '#ffd54f', { bold: true, stroke: true, strokeColor: 'rgba(0,0,0,0.85)' });
      FX.text(ctx, 'Get ready…', VW / 2, VH / 2 + 24, 16, '#cfe0f0');
    }
  }

  function drawTitle(s) {
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, '#2a1c10'); g.addColorStop(0.6, '#1a1208'); g.addColorStop(1, '#0d0805');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    // pantry shelf silhouettes + cat silhouette
    ctx.fillStyle = '#120c07';
    for (let y = 90; y < 400; y += 100) ctx.fillRect(0, y, VW, 8);
    for (let x = 60; x < VW; x += 140) {
      ctx.fillRect(x, 62, 26, 30); ctx.fillRect(x + 40, 62, 18, 40); ctx.fillRect(x + 80, 62, 22, 26);
    }
    // cat eyes in the dark
    FX.glow(ctx, VW / 2 - 20, 260, 30, '#ffb300', 0.5);
    FX.glow(ctx, VW / 2 + 20, 260, 30, '#ffb300', 0.5);
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath(); ctx.arc(VW / 2 - 20, 260, 7, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(VW / 2 + 20, 260, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(VW / 2 - 20, 260, 3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(VW / 2 + 20, 260, 3, 0, 7); ctx.fill();
    FX.text(ctx, 'PANTRY PELLET CAT', VW / 2, VH * 0.22, 52, '#ffb300', { bold: true, stroke: true, strokeColor: 'rgba(0,0,0,0.85)', shadow: true });
    FX.text(ctx, 'Nine lives. One pellet gun.', VW / 2, VH * 0.33, 20, '#90a4ae', { bold: true });
    FX.text(ctx, 'ARROWS/WASD move · UP jump · J/SPACE shoot', VW / 2, VH * 0.55, 15, '#c8d4e8');
    FX.text(ctx, 'Clear vermin across Kitchen, Pantry & Cellar', VW / 2, VH * 0.6, 13, '#7a8aa0');
    FX.text(ctx, '— PRESS ENTER —', VW / 2, VH * 0.78, 18, '#ffd54f', { bold: true });
    FX.vignette(ctx, VW, VH, 0.55);
  }

  function drawEnd(s) {
    ctx.fillStyle = 'rgba(5,7,10,0.82)'; ctx.fillRect(0, 0, VW, VH);
    const win = s.phase === 'win';
    FX.panel(ctx, VW / 2 - 280, VH / 2 - 110, 560, 220, { radius: 16, fill: 'rgba(14,18,28,0.95)', border: win ? '#ffd54f' : '#ef5350' });
    FX.text(ctx, win ? 'CELLAR CLEARED!' : 'GAME OVER', VW / 2, VH / 2 - 60, 42, win ? '#ffd54f' : '#ef5350', { bold: true });
    FX.text(ctx, `SCORE ${s.score}`, VW / 2, VH / 2 - 10, 20, '#eef2fa');
    FX.text(ctx, win ? 'The pantry is safe. The cat naps.' : 'The vermin feast tonight.', VW / 2, VH / 2 + 28, 14, '#8fa0bc');
    FX.text(ctx, 'ENTER — title', VW / 2, VH / 2 + 80, 15, '#ffd54f', { bold: true });
  }

  return { draw, VW, VH };
})();
if (typeof module !== 'undefined') module.exports = RENDER;

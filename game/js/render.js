'use strict';
const RENDER = (() => {
  const VW = 960, VH = 540, GY = () => VH - 90;
  function draw(ctx, s) {
    ctx.fillStyle = '#101820'; ctx.fillRect(0, 0, VW, VH);
    // parallax shelves
    ctx.fillStyle = '#1b2a3a';
    for (let i = 0; i < 8; i++) { const x = ((i * 260 - s.camX * 0.3) % 2080 + 2080) % 2080 - 200; ctx.fillRect(x, GY() - 160 - (i % 3) * 40, 180, 8); }
    ctx.fillStyle = '#22303f'; ctx.fillRect(0, GY(), VW, VH - GY());
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, GY()); ctx.lineTo(VW, GY()); ctx.stroke();
    // world-anchored objects
    const lvLen = DATA.levels[s.level].length;
    for (let x = 200; x < lvLen; x += 400) {
      const sx = x - s.camX;
      if (sx < -40 || sx > VW + 40) continue;
      ctx.fillStyle = '#3e2723'; ctx.fillRect(sx, GY() - 46, 26, 46);
      ctx.fillStyle = '#5d4037'; ctx.fillRect(sx - 4, GY() - 52, 34, 8);
    }
    if (s.phase === 'title') return drawTitle(ctx, s);
    if (s.phase === 'win' || s.phase === 'over') return drawEnd(ctx, s);
    const p = s.p;
    // pickups
    for (const pk of s.pickups) {
      if (pk.x - s.camX < -20 || pk.x - s.camX > VW + 20) continue;
      const blink = pk.t < 3 && ((pk.t * 6) | 0) % 2 === 0; if (blink) continue;
      ctx.fillStyle = pk.color; ctx.beginPath(); ctx.arc(pk.x - s.camX, GY() - (DATA.world.ground - pk.y) - 20, 8, 0, 7); ctx.fill();
    }
    // enemies
    for (const e of s.enemies) {
      const sx = e.x - s.camX; if (sx < -60 || sx > VW + 60) continue;
      const sy = GY() - (DATA.world.ground - e.y);
      ctx.fillStyle = e.hitT > 0 ? '#fff' : (e.type === 'boss' ? '#6d4c41' : '#a1887f');
      ctx.beginPath(); ctx.ellipse(sx, sy - e.r, e.r, e.r * (e.fly ? 0.8 : 0.6), 0, 0, 7); ctx.fill();
      // ears / eyes
      ctx.fillStyle = '#3e2723';
      ctx.beginPath(); ctx.arc(sx - e.r * 0.5, sy - e.r * 1.4, e.r * 0.3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + e.r * 0.5, sy - e.r * 1.4, e.r * 0.3, 0, 7); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(sx + e.face * e.r * 0.4, sy - e.r * 0.8, 2, 0, 7); ctx.fill();
      if (e.type === 'boss') { ctx.fillStyle = '#ef5350'; ctx.fillRect(sx - e.r, sy - e.r * 2 - 6, e.r * 2, 4); ctx.fillRect(sx - e.r, sy - e.r * 2 - 6, e.r * 2 * e.hp / e.maxHp, 4); }
    }
    // enemy projs
    for (const b of s.eprojs) { const sx = b.x - s.camX; ctx.fillStyle = '#ef5350'; ctx.beginPath(); ctx.arc(sx, GY() - (DATA.world.ground - b.y), 6, 0, 7); ctx.fill(); }
    // player cat
    if (p.alive) {
      const sx = p.x - s.camX, sy = GY() - (DATA.world.ground - p.y);
      ctx.globalAlpha = p.hurtT > 0 && ((p.hurtT * 12) | 0) % 2 === 0 ? 0.4 : 1;
      ctx.fillStyle = '#ffb300';
      ctx.beginPath(); ctx.ellipse(sx, sy - 16, 16, 12, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + p.face * 12, sy - 30, 9, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffb300';
      ctx.beginPath(); ctx.moveTo(sx + p.face * 8 - 5, sy - 36); ctx.lineTo(sx + p.face * 8 - 1, sy - 46); ctx.lineTo(sx + p.face * 8 + 4, sy - 37); ctx.fill();
      ctx.beginPath(); ctx.moveTo(sx + p.face * 14 - 4, sy - 37); ctx.lineTo(sx + p.face * 14 + 0, sy - 46); ctx.lineTo(sx + p.face * 14 + 6, sy - 36); ctx.fill();
      ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx - p.face * 14, sy - 18); ctx.quadraticCurveTo(sx - p.face * 26, sy - 26, sx - p.face * 30, sy - 14); ctx.stroke();
      ctx.fillStyle = '#263238'; ctx.beginPath(); ctx.arc(sx + p.face * 14, sy - 31, 1.8, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // player projs (pellets)
    for (const b of s.projs) { ctx.fillStyle = '#ffe082'; ctx.beginPath(); ctx.arc(b.x - s.camX, GY() - (DATA.world.ground - b.y), 4, 0, 7); ctx.fill(); }
    // particles
    for (const pt of s.parts) { ctx.globalAlpha = Math.min(1, pt.t * 2); ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(pt.x - s.camX, GY() - (DATA.world.ground - pt.y), pt.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    // HUD
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, VW, 44);
    ctx.fillStyle = '#ffb300'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'left';
    ctx.fillText(`${DATA.levels[s.level].name.toUpperCase()}  W${s.wave + 1}/${DATA.levels[s.level].waves.length}`, 12, 18);
    ctx.fillText(`SCORE ${s.score}`, 12, 36);
    ctx.fillStyle = '#ef5350'; ctx.fillRect(VW - 170, 10, 140, 12);
    ctx.fillStyle = '#7cb342'; ctx.fillRect(VW - 170, 10, 140 * p.hp / p.maxHp, 12);
    if (s.msgT > 0) { ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 17px monospace'; ctx.textAlign = 'center'; ctx.fillText(s.msg, VW / 2, VH - 14); }
    if (s.phase === 'inter') { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, VW, VH); ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 30px monospace'; ctx.textAlign = 'center'; ctx.fillText('WAVE CLEAR!', VW / 2, VH / 2); }
  }
  function drawTitle(ctx, s) {
    ctx.fillStyle = '#101820'; ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb300'; ctx.font = 'bold 48px monospace';
    ctx.fillText('PANTRY PELLET CAT', VW / 2, VH / 2 - 70);
    ctx.fillStyle = '#90a4ae'; ctx.font = '16px monospace';
    ctx.fillText('Nine lives. One pellet gun.', VW / 2, VH / 2 - 44);
    ctx.fillStyle = '#ccc'; ctx.font = '15px monospace';
    ctx.fillText('ARROWS/WASD move · UP jump · J/SPACE shoot', VW / 2, VH / 2);
    ctx.fillText('clear vermin across Kitchen, Pantry & Cellar', VW / 2, VH / 2 + 26);
    ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 17px monospace';
    ctx.fillText('— PRESS ENTER —', VW / 2, VH / 2 + 70);
  }
  function drawEnd(ctx, s) {
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center';
    ctx.fillStyle = s.phase === 'win' ? '#ffd54f' : '#ef5350';
    ctx.font = 'bold 38px monospace';
    ctx.fillText(s.phase === 'win' ? 'CELLAR CLEARED!' : 'GAME OVER', VW / 2, VH / 2 - 20);
    ctx.fillStyle = '#fff'; ctx.font = '18px monospace';
    ctx.fillText(`SCORE ${s.score}`, VW / 2, VH / 2 + 20);
    ctx.fillText('ENTER — title', VW / 2, VH / 2 + 56);
  }
  return { draw, VW, VH };
})();

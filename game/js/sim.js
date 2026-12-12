'use strict';
const SIM = (() => {
  function create() {
    return { phase: 'title', level: 0, wave: 0, score: 0, time: 0,
      p: null, enemies: [], projs: [], eprojs: [], pickups: [], parts: [],
      camX: 0, spawnQ: [], spawnT: 0, interT: 0, msg: '', msgT: 0, shake: 0, overT: 0 };
  }
  function toast(s, m) { s.msg = m; s.msgT = 1.5; }
  function startLevel(s, li) {
    s.level = li; s.wave = 0; s.enemies = []; s.projs = []; s.eprojs = []; s.pickups = []; s.parts = [];
    const lv = DATA.levels[li];
    s.p = { x: 60, y: DATA.world.ground, vx: 0, vy: 0, hp: DATA.player.hp, maxHp: DATA.player.hp,
      onGround: true, face: 1, fireCd: 0, speedMul: 1, speedT: 0, dmgMul: 1, dmgT: 0, hurtT: 0, alive: true };
    s.camX = 0; s.phase = 'play'; s.interT = 0;
    startWave(s);
    toast(s, `${lv.name.toUpperCase()} — WAVE 1`);
  }
  function start(s) { s.score = 0; startLevel(s, 0); }
  function startWave(s) {
    const comp = DATA.levels[s.level].waves[s.wave];
    s.spawnQ = [];
    for (const [t, n] of comp) for (let i = 0; i < n; i++) s.spawnQ.push(t);
    for (let i = s.spawnQ.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [s.spawnQ[i], s.spawnQ[j]] = [s.spawnQ[j], s.spawnQ[i]]; }
    s.spawnT = 0.5;
  }
  function spawnEnemy(s, type) {
    const d = DATA.enemies[type];
    const right = Math.random() < 0.6;
    const edgeX = right ? s.camX + 900 + Math.random() * 300 : s.camX - 100 - Math.random() * 200;
    s.enemies.push({ type, x: edgeX, y: d.fly ? DATA.world.ground - 120 - Math.random() * 120 : DATA.world.ground,
      vx: 0, vy: d.fly ? 0 : 0, hp: d.hp, maxHp: d.hp, r: d.r, dmg: d.dmg, score: d.score,
      speed: d.speed * (0.85 + Math.random() * 0.3), fly: d.fly, hitT: 0, fireT: 1 + Math.random() * 2, face: -1, wob: Math.random() * 6 });
  }
  function burst(s, x, y, color, n) {
    for (let i = 0; i < n; i++) s.parts.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260 - 60, t: 0.4 + Math.random() * 0.3, color, r: 2 + Math.random() * 3 });
  }
  function hurtP(s, dmg) {
    const p = s.p;
    if (!p.alive || p.hurtT > 0) return;
    p.hp -= dmg; p.hurtT = 0.7; s.shake = 0.25; burst(s, p.x, p.y - 30, '#ef5350', 8);
    if (p.hp <= 0) { p.hp = 0; p.alive = false; s.phase = 'over'; s.overT = 0; toast(s, 'GAME OVER'); }
  }
  function drop(s, x, y) {
    let r = Math.random(), acc = 0;
    for (const pk of DATA.pickups) { acc += pk.w; if (r <= acc) { s.pickups.push({ x, y, ...pk, t: 10 }); return; } }
  }
  function step(s, inp, dt) {
    s.time += dt;
    if (s.msgT > 0) s.msgT -= dt;
    if (s.shake > 0) s.shake -= dt;
    if (s.phase === 'over') { s.overT += dt; return; }
    if (s.phase === 'inter') { s.interT -= dt; if (s.interT <= 0) { s.wave++; if (s.wave >= DATA.levels[s.level].waves.length) { nextLevel(s); } else { startWave(s); toast(s, `WAVE ${s.wave + 1}`); } } return; }
    if (s.phase !== 'play') return;
    const p = s.p;
    if (p.hurtT > 0) p.hurtT -= dt;
    if (p.fireCd > 0) p.fireCd -= dt;
    if (p.speedT > 0) { p.speedT -= dt; if (p.speedT <= 0) p.speedMul = 1; }
    if (p.dmgT > 0) { p.dmgT -= dt; if (p.dmgT <= 0) p.dmgMul = 1; }
    // move
    const mv = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    if (mv) { p.face = mv; p.vx = mv * DATA.player.speed * p.speedMul; }
    else p.vx *= p.onGround ? 0 : 0.9;
    if (inp.u && p.onGround) { p.vy = DATA.player.jumpV; p.onGround = false; }
    p.vy += DATA.world.gravity * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    const lvLen = DATA.levels[s.level].length;
    p.x = Math.max(20, Math.min(lvLen - 20, p.x));
    if (p.y >= DATA.world.ground) { p.y = DATA.world.ground; p.vy = 0; p.onGround = true; }
    // shoot
    if (inp.fire && p.fireCd <= 0 && p.alive) {
      p.fireCd = DATA.player.fireCd;
      s.projs.push({ x: p.x + p.face * 22, y: p.y - 34, vx: p.face * DATA.player.projSpeed, dmg: DATA.player.dmg * p.dmgMul, t: 1.4 });
      burst(s, p.x + p.face * 24, p.y - 34, '#ffd54f', 3);
    }
    // spawn
    if (s.spawnQ.length) { s.spawnT -= dt; if (s.spawnT <= 0) { s.spawnT = 0.45; spawnEnemy(s, s.spawnQ.shift()); } }
    // player projs
    for (let i = s.projs.length - 1; i >= 0; i--) {
      const b = s.projs[i]; b.x += b.vx * dt; b.t -= dt;
      let dead = b.t <= 0 || b.x < s.camX - 60 || b.x > s.camX + 1020;
      if (!dead) for (const e of s.enemies) {
        if (e.dead) continue;
        if (Math.abs(b.x - e.x) < e.r + 6 && b.y > e.y - e.r * 2 - 8 && b.y < e.y + 6) {
          e.hp -= b.dmg; e.hitT = 0.12; dead = true;
          burst(s, b.x, b.y, '#fff59d', 4);
          if (e.hp <= 0 && !e.dead) killEnemy(s, e);
          break;
        }
      }
      if (dead) s.projs.splice(i, 1);
    }
    // enemies
    for (let i = s.enemies.length - 1; i >= 0; i--) {
      const e = s.enemies[i];
      if (e.hitT > 0) e.hitT -= dt;
      e.face = Math.sign(p.x - e.x) || 1;
      if (e.fly) {
        e.x += e.face * e.speed * dt;
        e.y += Math.sin(s.time * 3 + e.wob) * 40 * dt;
        e.y = Math.max(60, Math.min(DATA.world.ground - 10, e.y));
      } else {
        // ground enemies approach; boss lunges periodically
        const dx = p.x - e.x;
        if (e.type === 'boss' && Math.abs(dx) < 140 && Math.random() < 0.01) e.vx = Math.sign(dx) * 400;
        else e.vx = Math.sign(dx) * e.speed;
        e.x += e.vx * dt;
        e.vx *= 0.9;
        // boss spits
        if (e.type === 'boss') { e.fireT -= dt; if (e.fireT <= 0 && Math.abs(dx) < 500) { e.fireT = 2.2; s.eprojs.push({ x: e.x, y: e.y - 30, vx: Math.sign(dx) * 260, dmg: e.dmg, t: 3 }); } }
      }
      // contact
      if (p.alive && !e.dead && Math.abs(e.x - p.x) < e.r + DATA.player.radius && Math.abs(e.y - (p.y - 10)) < e.r + 30) hurtP(s, e.dmg);
    }
    // enemy projectiles
    for (let i = s.eprojs.length - 1; i >= 0; i--) {
      const b = s.eprojs[i]; b.x += b.vx * dt; b.t -= dt;
      if (p.alive && Math.abs(b.x - p.x) < 16 && b.y > p.y - 70 && b.y < p.y) hurtP(s, b.dmg);
      if (b.t <= 0 || b.x < s.camX - 80 || b.x > s.camX + 1040) s.eprojs.splice(i, 1);
    }
    // cull dead enemies (killEnemy already splices? do it here)
    for (let i = s.enemies.length - 1; i >= 0; i--) if (s.enemies[i].hp <= 0) s.enemies.splice(i, 1);
    // pickups
    for (let i = s.pickups.length - 1; i >= 0; i--) {
      const pk = s.pickups[i]; pk.t -= dt;
      if (Math.abs(pk.x - p.x) < 30 && pk.y > p.y - 80 && pk.y < p.y) {
        if (pk.effect === 'heal') { p.hp = Math.min(p.maxHp, p.hp + pk.amt); toast(s, `+${pk.amt} HP`); }
        else if (pk.effect === 'speed') { p.speedMul = pk.amt; p.speedT = pk.dur; toast(s, 'YARN SPEED!'); }
        else { p.dmgMul = pk.amt; p.dmgT = pk.dur; toast(s, 'CATNIP! DMG UP'); }
        s.pickups.splice(i, 1);
      } else if (pk.t <= 0) s.pickups.splice(i, 1);
    }
    for (let i = s.parts.length - 1; i >= 0; i--) { const pt = s.parts[i]; pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 500 * dt; if (pt.t <= 0) s.parts.splice(i, 1); }
    // camera
    const target = Math.max(0, Math.min(lvLen - 960, p.x - 400));
    s.camX += (target - s.camX) * Math.min(1, dt * 6);
    // wave clear
    if (!s.spawnQ.length && !s.enemies.length) {
      s.score += 200 * (s.wave + 1);
      if (s.wave + 1 >= DATA.levels[s.level].waves.length) nextLevel(s);
      else { s.phase = 'inter'; s.interT = 1.8; toast(s, `WAVE ${s.wave + 1} CLEARED`); }
    }
  }
  function killEnemy(s, e) {
    e.dead = true;
    s.score += e.score; toast(s, `+${e.score}`);
    burst(s, e.x, e.y - 10, '#ffab91', 16);
    if (Math.random() < 0.15) drop(s, e.x, e.y - 20);
  }
  function nextLevel(s) {
    s.score += 500;
    if (s.level + 1 >= DATA.levels.length) { s.phase = 'win'; s.overT = 0; toast(s, 'ALL LEVELS CLEAR!'); }
    else startLevel(s, s.level + 1);
  }
  return { create, start, step, A: () => DATA };
})();
if (typeof module !== 'undefined') module.exports = SIM;

'use strict';
const path = require('path');
global.DATA = require(path.join(__dirname, '..', 'js', 'data.js'));
const SIM = require(path.join(__dirname, '..', 'js', 'sim.js'));
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; } else { fail++; console.log('FAIL:', n); } };
const IDLE = {};
function run(s, raw, secs) {
  const n = Math.round(secs / 0.016);
  for (let i = 0; i < n; i++) SIM.step(s, raw, 0.016);
}

ok(DATA.levels.length === 3, '3 levels');
ok(Object.keys(DATA.enemies).length === 4, '4 enemy types');

const s = SIM.create();
ok(s.phase === 'title', 'title');
SIM.start(s);
ok(s.phase === 'play', 'play');
ok(s.p.alive && s.p.hp === 100, 'player init');

// movement + jump
const x0 = s.p.x;
run(s, { r: true, fire: false }, 0.4);
ok(s.p.x > x0, 'runs right');
run(s, { u: true, fire: false }, 0.1);
ok(!s.p.onGround || s.p.vy < 0, 'jump');
run(s, {}, 1.0);
ok(s.p.onGround, 'lands');

// shooting spawns projectile & kills enemy
let guard = 0;
while (!s.enemies.length && guard++ < 600) SIM.step(s, { fire: true, r: true }, 0.016);
ok(s.enemies.length > 0, 'enemies spawn');
const e0 = s.enemies[0];
e0.x = s.p.x + 120; e0.y = s.p.y - 20; e0.vx = 0; e0.fly = false;
const ehp = e0.hp;
run(s, { fire: true }, 1.2);
ok(e0.hp < ehp || e0.dead || s.enemies.indexOf(e0) < 0, 'shots damage enemy');

// enemy contact hurts player
s.p.hurtT = 0; s.p.hp = 100;
const en = s.enemies.find(x => !x.dead);
if (en) { en.x = s.p.x + 5; en.y = s.p.y; en.r = 20; en.dmg = 30; }
const php = s.p.hp;
run(s, {}, 0.3);
ok(s.p.hp < php, 'contact damage');

// long sim
s.p.hp = 9999; s.p.maxHp = 9999;
let g2 = 0;
while (s.phase !== 'win' && s.phase !== 'over' && g2++ < 60000) {
  SIM.step(s, { r: Math.random() > 0.4, l: Math.random() > 0.7, u: Math.random() > 0.95, fire: Math.random() > 0.4 }, 0.016);
}
ok(g2 > 500, 'long sim stable');
ok(['play','inter','over','win'].includes(s.phase), 'valid phase');

// force win path: clear all levels
const s2 = SIM.create(); SIM.start(s2);
s2.p.hp = 9999; s2.p.maxHp = 9999;
let g3 = 0;
while (s2.phase !== 'win' && g3++ < 200000) {
  SIM.step(s2, { r: true, fire: true }, 0.016);
  // mercy-kill remaining enemies/waves to speed test
  for (const e of s2.enemies) { e.hp = 0; }
  if (!s2.enemies.length && !s2.spawnQ.length && s2.phase === 'play') { /* wave clear auto */ }
}
ok(s2.phase === 'win', 'can win all levels');

// game over path
const s3 = SIM.create(); SIM.start(s3);
s3.p.hp = 1; s3.p.hurtT = 0;
let sg = 0; while (!s3.enemies.length && sg++ < 600) SIM.step(s3, { fire: true, r: true }, 0.016);
const en3 = s3.enemies[0];
if (en3) { en3.x = s3.p.x; en3.y = s3.p.y; en3.dmg = 99; en3.r = 30; en3.fly = false; }
run(s3, {}, 0.5);
ok(s3.phase === 'over', 'death -> game over');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

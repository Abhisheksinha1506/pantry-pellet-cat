'use strict';
// "animal-themed shooter". Original side-view run-and-gun: cat vs vermin.
const DATA = {
  world: { w: 1600, ground: 400, gravity: 1800 },
  player: { speed: 230, jumpV: -720, hp: 100, fireCd: 0.16, dmg: 12, projSpeed: 620, radius: 14 },
  enemies: {
    mouse: { hp: 20, speed: 90,  dmg: 8,  score: 100, r: 10, fly: false },
    roach: { hp: 14, speed: 140, dmg: 6,  score: 80,  r: 9,  fly: true },
    rat:   { hp: 45, speed: 60,  dmg: 14, score: 200, r: 14, fly: false },
    boss:  { hp: 350,speed: 50,  dmg: 20, score: 1500,r: 26, fly: false },
  },
  levels: [
    { name: 'Kitchen',  waves: [[['mouse',5]], [['mouse',6],['roach',3]]], length: 1600 },
    { name: 'Pantry',   waves: [[['roach',6],['mouse',4]], [['rat',3],['roach',5]]], length: 2000 },
    { name: 'Cellar',   waves: [[['rat',3],['mouse',6]], [['boss',1],['roach',4]]], length: 2200 },
  ],
  pickups: [
    { name: 'Fish',  color: '#4fc3f7', effect: 'heal', amt: 30, w: 0.4 },
    { name: 'Yarn',  color: '#ce93d8', effect: 'speed',amt: 1.35,dur: 6, w: 0.2 },
    { name: 'Catnip',color: '#81c784', effect: 'dmg',  amt: 1.6, dur: 6, w: 0.2 },
  ],
};
if (typeof module !== 'undefined') module.exports = DATA;

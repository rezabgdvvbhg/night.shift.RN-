import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
await ev(() => { const g = __game; g.menu.hide(); g.menu.roll.play(); }); await p.waitForSelector('#credits-roll'); await p.waitForTimeout(800);
await ev(() => { window.requestAnimationFrame = () => 0; });
const info = await ev(() => ({ h: document.querySelector('.cr-col').scrollHeight, H: innerHeight }));
console.log(info);
for (const [n, y] of [['a', 0.42 * 720], ['b', -1100], ['c', -2300], ['d', -3600], ['e', -(info.h - 720 * 0.9)]]) { await ev((y) => { document.querySelector('.cr-col').style.transform = `translateY(${y}px)`; }, y); await p.waitForTimeout(150); await shot('t35_' + n); }
await b.close();

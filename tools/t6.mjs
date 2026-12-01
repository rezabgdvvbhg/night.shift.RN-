import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
await ev(() => { __game.manual = true; __game.world.cams.update = () => {}; });
await p.click('#btn-new'); await ev(() => __game.simulate(6, 0.05, false));
const out = {};
// 2. collision: run into the counter and walls
out.coll = await ev(async () => { const g = __game; const pl = g.player; const r = {}; g.cinematicActive = false; g.setState('playing'); const walk = async (x, z, yaw, keys, sec) => { pl.teleport(x, z, yaw); for (const k of keys) pl.keys.add(k); await g.simulate(sec, 0.05, false); for (const k of keys) pl.keys.delete(k); return [pl.pos.x.toFixed(2), pl.pos.z.toFixed(2)]; };
  r.intoCounter = await walk(4.3, 1.0, Math.PI, ['KeyW'], 3); r.intoLeftWall = await walk(0, 1, Math.PI / 2, ['KeyW'], 8); r.intoBackWall = await walk(1, 0, 0, ['KeyW'], 4); r.intoShelf = await walk(-3.7, 4.0, 0, ['KeyW'], 3); r.outsideBound = await walk(0, 12, -Math.PI / 2, ['KeyW'], 14); r.thruFrontDoorClosed = await walk(0, 3.5, Math.PI, ['KeyW'], 3); return r; });
console.log('collision', JSON.stringify(out.coll));
// 1. every registered interactable can be activated without throwing
out.interact = await ev(async () => { const g = __game; const res = {}; g.fast = true; for (const id of [...g.interactions.defs.keys()]) { try { const pr = g.interactions.activate(id); await Promise.race([pr, new Promise((r) => setTimeout(r, 300))]); if (g.inspect.open_) g.inspect.close(); res[id] = 'ok'; } catch (e) { res[id] = 'ERR ' + e.message; } } g.fast = false; return res; });
console.log('interactables', Object.keys(out.interact).length, Object.entries(out.interact).filter(([, v]) => v !== 'ok'));
// 3. screenshots of different places
const view = async (name, x, z, yaw, pitch = 0) => { await ev(([x, z, yaw, pitch]) => { const g = __game; g.cinematicActive = false; g.cam.mode = 'player'; g.setState('playing'); g.player.teleport(x, z, yaw); g.player.pitch = pitch; return g.simulate(0.6, 0.05, true); }, [x, z, yaw, pitch]); await shot(name); };
await ev(() => { const g = __game, W = g.world; W.props.receipt.visible = true; W.props.bag.visible = true; W.vehicles.truck.place(14.6, 17.8, Math.PI); W.vehicles.cruiser.place(6.4, 10.8, Math.PI); W.vehicles.cruiser.setLights(true); W.lighting.setPolice(true); g.characters.spawn('walter', { at: [12.6, 15.9], yaw: 0, visible: true }); });
await view('t6_counter_down', 4.3, 1.2, Math.PI, -0.75);
await view('t6_store_aisle', -1.5, 1.5, Math.PI * 0.5 + 0.2);
await view('t6_office', 1.1, -2.0, 0);
await view('t6_outside_front', 0, 7.5, Math.PI * 0.85);
await view('t6_truck', 8, 10, Math.PI * 0.8);
await view('t6_cross', 9.5, 17.5, Math.PI * 0.8);
await view('t6_cruiser', 0, 8, Math.PI * 0.7);
await view('t6_pumps', -4, 7, Math.PI * 1.05);
await view('t6_back', 1.1, -3.5, Math.PI * 0.6);
console.log('errors', await ev(() => __game.errors), logs.slice(0, 10)); await b.close();

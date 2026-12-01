import { parseClock } from '../../game/utils.js';
import { FINAL_MESSAGES } from './dialogue.js';

/**
 * NIGHT SHIFT story events, in the mandated order. Each event: { id, time, gap, title, pre?, run(s, game) }.
 *   time  in-game clock the event fires at (24h, hours < 12 mean after midnight)
 *   gap   REAL seconds the clock takes to ramp from the previous event to this one (player is free, ambient beats fire)
 * `s` is the Script helper (src/systems/StoryManager.js). All dialogue text lives in dialogue.js (DRAFT / non-canon, see docs).
 * Total design runtime: ~30 minutes of play.
 */
export const START_TIME = '21:58';

const setTime = (g, t) => { g.story.minutes = parseClock(t); };
import { SHOT } from './shots.js';
const poses = {
  overShoulder: { pos: [4.7, 1.6, 0.9], look: [2.6, 1.45, 3.6], fov: 52 },
  counterWide: { pos: [0.6, 2.35, 4.7], look: [3.6, 1.2, 1.6], fov: 60 },
  doorLook: { pos: [3.4, 1.62, 1.6], look: [0, 1.5, 5.4], fov: 50 },
  outsideCar: { pos: [-1.2, 1.7, 7.6], look: [6.4, 1.1, 10.8], fov: 50 },
  cuffs: { pos: [3.0, 1.55, 6.2], look: [4.3, 1.2, 1.4], fov: 46 },
  lot: { pos: [-3.4, 1.9, 6.4], look: [-0.5, 1.0, 12.8], fov: 50 },
  windowTalk: { pos: [1.2, 1.65, 1.2], look: [-1.9, 1.4, 3.3], fov: 50 }
};
const peek = (g) => g.world.props;

export const EVENTS = [
  // ───────────────────────────── 22:02 TARA'S DEPARTURE ─────────────────────────────
  {
    id: 'tara', time: '22:02', gap: 0, title: "Tara's departure",
    async run(s, g) {
      s.objective(null);
      s.npc('tara').faceToward('player'); s.npc('tara').express('happy', 1.5);
      await s.say('tara_handoff');
      await s.say('tara_goodbye');
      s.npc('tara').hold(null);
      await s.walk('tara', 'door_out', { timeout: 40 });
      s.sfx('bell', { pos: { x: 0, y: 2, z: 5 } });
      await s.walk('tara', 'lot_west', { timeout: 30 });
      s.despawn('tara'); const car = g.world.vehicles.tara; car.place(-7.6, 8.2, Math.PI * 0.6); s.sfx('car_door', { pos: { x: -7.6, y: 1, z: 8.2 }, outdoor: true });
      await s.wait(1.2); g.world.doors.front?.setOpen(false);
      car.drive([[-7.6, 8.2], [-11, 12], [-12, 22], [-26, 26.5], [-60, 27]], { speed: 5.5 }).then(() => car.hide());
      await s.wait(2.5);
      s.flag('tara_gone'); s.objective('Finish your shift. Coffee, shelves, cooler — whatever needs doing.');
      g.hud.toast('10:03 PM — You are alone at Dale\'s Stop.', 4);
    }
  },
  // ───────────────────────────── 22:15 THE RECEIPT AND THE TRUCK ─────────────────────────────
  {
    id: 'receipt_truck', time: '22:15', gap: 70, title: 'The receipt and the gray truck',
    async run(s, g) {
      const truck = g.world.vehicles.truck; peek(g).receipt.visible = true; s.sfx('paper');
      s.objective('There is a receipt on the counter. Take a look at it.');
      truck.place(-40, 26.6, Math.PI / 2);
      const drive = truck.drive([[-40, 26.6], [-6, 25.6], [8, 23.5], [14.6, 20.2], [14.6, 17.8]], { speed: 9, lights: true });
      s.say('receipt_found');
      await drive; truck.brake(true); await s.wait(1); truck.setLights(false); truck.stopEngine(); truck.brake(false);
      s.flag('truck_parked');
      await s.waitFlag('receipt_inspected', 45);
      s.objective('A gray pickup is parked by the road. You could look out the front.');
      await s.waitFlag('truck_inspected', 25);
      s.objective(null);
    }
  },
  // ───────────────────────────── 22:30 THE MAN IN THE GRAY COAT ─────────────────────────────
  {
    id: 'walter_first', time: '22:30', gap: 75, title: 'The man in the gray coat',
    async run(s, g) {
      s.spawn('walter', 'truck_door', Math.PI);
      s.flag('walter_inside', false);
      await s.walk('walter', 'door_out', { timeout: 30 });
      s.sfx('bell', { pos: { x: 0, y: 2, z: 5 } });
      await s.walk('walter', 'entry', { timeout: 20 });
      const w = s.npc('walter'); w.lookAt([0, 1.5, 3.0], 1.4);
      await s.say('walter_enter');
      await s.walk('walter', 'coffee', { timeout: 30 });
      s.sfx('coffee', { pos: { x: -6, y: 1, z: 4.6 } }); await s.wait(2.4);
      w.hold('cup'); await s.walk('walter', 'cust_counter', { finalYaw: Math.PI, timeout: 30 });
      s.objective('Ring up the customer at the register.'); s.flag('customer_waiting');
      await s.waitNear(4.2, 1.0, 3.5, 20);
      g.events.setFlag('rung_up', false);
      await s.waitFlag('rung_up', 25); s.flag('customer_waiting', false); s.objective(null);
      await s.say('walter_counter');
      await s.say('walter_leave'); w.hold(null);
      await s.walk('walter', 'door_out', { timeout: 30 });
      s.sfx('bell', { pos: { x: 0, y: 2, z: 5 } });
      await s.walk('walter', 'truck_door', { timeout: 30 });
      s.despawn('walter'); s.sfx('car_door', { pos: { x: 13.6, y: 1, z: 17.8 }, outdoor: true });
      s.flag('walter_seen');
      s.objective('The truck is still parked out there. Keep working.');
      await s.wait(2); s.objective(null);
    }
  },
  // ───────────────────────────── 23:00 FIRST PHONE CALL ─────────────────────────────
  {
    id: 'call1', time: '23:00', gap: 80, title: 'First phone call',
    async run(s, g) {
      s.flag('phone_answered', false);
      await s.ring();
      const hs = peek(g).phoneHandset; hs.position.y += 0.05; hs.rotation.x = 0.1;
      await s.wait(0.5);
      await s.say('call1'); s.hangup(); hs.position.y -= 0.05; hs.rotation.x = 0;
      await s.say('call1_after'); s.flag('call1_done');
    }
  },
  // ───────────────────────────── 00:15 SECOND PHONE CALL ─────────────────────────────
  {
    id: 'call2', time: '00:15', gap: 90, title: 'Second phone call',
    pre: async (s, g) => { g.world.setRain(0.75, 0.7); g.audio.setWeather(0.75, 0.7); },
    async run(s, g) {
      s.flag('phone_answered', false);
      g.lighting.flicker(1.2, 0.6); await s.wait(1.2);
      await s.ring('Answer the phone');
      const hs = peek(g).phoneHandset; hs.position.y += 0.05; hs.rotation.x = 0.1;
      await s.wait(0.5); await s.say('call2'); s.hangup(); hs.position.y -= 0.05; hs.rotation.x = 0;
      s.flag('call2_done'); await s.say('call2_after');
      s.objective('The old register tapes are in the office. Maybe check October 2013.'); await s.waitFlag('found_gap', 30); s.objective(null);
    }
  },
  // ───────────────────────────── 01:00 MR. MILLER ─────────────────────────────
  {
    id: 'miller', time: '01:00', gap: 85, title: 'Mr. Miller',
    async run(s, g) {
      const m = s.spawn('miller', 'door_out', Math.PI);
      const car = g.world.vehicles.miller; car.place(-9.3, 8.4, 0.12);   // Mr. Miller's old Mercedes, parked in the west lot
      await s.walk('miller', 'entry', { timeout: 40 });
      s.sfx('bell', { pos: { x: 0, y: 2, z: 5 } }); m.lookAt('player', 2);
      await s.say('miller_enter');
      await s.walk('miller', 'coffee', { timeout: 40 }); s.sfx('coffee', { pos: { x: -6, y: 1, z: 4.6 } }); await s.wait(2.8); m.hold('cup');
      await s.walk('miller', 'cust_counter', { finalYaw: Math.PI, timeout: 40 });
      g.events.setFlag('rung_up', false); s.flag('customer_waiting'); s.objective('Ring up Mr. Miller.');
      await s.waitNear(4.2, 1.0, 3.5, 20); await s.waitFlag('rung_up', 25); s.flag('customer_waiting', false); s.objective(null);
      await s.say('miller_counter'); m.hold(null);
      await s.walk('miller', 'door_out', { timeout: 40 }); s.sfx('bell', { pos: { x: 0, y: 2, z: 5 } });
      await s.walk('miller', 'lot_west', { timeout: 40 }); s.despawn('miller'); s.flag('miller_done');
      s.sfx('car_door', { pos: { x: -9.3, y: 1, z: 8.4 }, outdoor: true }); car.drive([[-9.3, 8.4], [-11, 12], [-12, 22], [-26, 26.5], [-60, 27]], { speed: 5 }).then(() => car.hide());   // he drives away (environmental only)
    }
  },
  // ───────────────────────────── 01:30 MESSAGES AND THE BAG ─────────────────────────────
  {
    id: 'messages_bag', time: '01:30', gap: 70, title: 'The messages and the bag',
    async run(s, g) {
      s.sfx('text_buzz'); g.hud.notify('New message  ·  press Q to check your phone', 0); s.flag('phone_notify_pending');
      await s.waitFlag('phone_checked', 14); g.hud.hideNotify();
      if (!g.events.flag('phone_checked')) await g.checkPhone();
      peek(g).bag.visible = true; s.flag('bag_on_counter'); s.sfx('bag');
      g.lighting.flicker(0.8, 0.5);
      s.objective('Something is on the counter.'); await s.say('bag_found');
      await s.waitFlag('bag_inspected', 90); s.objective(null);
    }
  },
  // ───────────────────────────── 02:00 THE RETURN ─────────────────────────────
  {
    id: 'return', time: '02:00', gap: 80, title: 'The return',
    async run(s, g) {
      g.world.setRain(1, 1); g.audio.setWeather(1, 1); g.audio.setMusic(0.8);
      g.lighting.blackout(2.4); s.sfx('thunder'); await s.wait(3);
      const w = s.spawn('walter', 'truck_door', Math.PI);
      s.flag('walter_returning');
      await s.walk('walter', [0.0, 6.6], { timeout: 40 });
      w.faceToward([0, 4]); s.objective(null); await s.wait(2); // he stands outside the glass; the player can see him
      g.lighting.flicker(1.6, 0.9); s.sfx('thud', { pos: { x: 0, y: 1, z: 5 } });
      await s.wait(4.5);
      await s.walk('walter', 'entry', { timeout: 20 }); s.sfx('bell', { pos: { x: 0, y: 2, z: 5 } });
      await s.walk('walter', 'cust_counter_l', { finalYaw: Math.PI * 0.45, timeout: 20 });
      await s.cine(async () => { g.player.teleport(3.7, 1.5, Math.PI); g.cam.moveTo(SHOT.wWide, 1.6); w.faceToward([3.7, 1.5]); await s.say('walter_return'); });
      w.faceToward([-4, 3]); s.flag('return_done');
      await s.walk('walter', 'front_w', { finalYaw: Math.PI * 0.8, timeout: 20 });
    }
  },
  // ───────────────────────────── 02:10–02:40 POLICE ARRIVAL AND ARREST ─────────────────────────────
  {
    id: 'police', time: '02:10', gap: 18, title: 'Police arrival and arrest',
    async run(s, g) {
      // Staged ending. Every move uses fixed marks / waypoints (no free pathing), the cruiser follows a predefined, collision-checked path
      // and parks at CR_PARK (clear of the canopy columns, pump islands, the truck and the memorial), and no two characters share a mark.
      const cr = g.world.vehicles.cruiser; g.world.lighting.setPolice(true);
      const CR_PARK = [0, 12.6], CAR_SND = { pos: { x: 0, y: 1, z: 12.6 }, outdoor: true };
      s.objective('Headlights are coming up the road.');
      cr.place(-45, 26.6, Math.PI / 2);
      await cr.drive([[-45, 26.6], [-14, 25.9], [-3, 24.2], [0, 19.5], [0, 15.5], CR_PARK], { speed: 11, lights: true });
      cr.group.rotation.y = Math.PI; cr.syncCollider(); s.objective(null); cr.brake(true);
      await s.wait(1.4);
      await s.cine(async () => {
        g.cam.moveTo({ pos: [-3.2, 1.55, 6.6], look: [0, 1.1, 12.6], fov: 42 }, 1.6);
        await s.wait(0.9); s.sfx('car_door', CAR_SND); await s.wait(0.7); s.sfx('car_door', CAR_SND);
        const r = s.spawn('ruiz', [-1.6, 12.6], Math.PI * 0.05), o = s.spawn('officer2', [1.7, 12.6], -Math.PI * 0.05);
        r.pose('radio', 1); await s.wait(1.6); r.pose('radio', 0);
        // Ruiz leads straight to the door; Officer 2 goes around the front of the car and follows at a distance
        s.walkNoWait('ruiz', 'door_out');
        g.cam.moveTo({ pos: [-1.0, 1.55, 3.4], look: [0, 1.5, 6.0], fov: 46 }, 2.2); await s.wait(2.4); s.walkNoWait('officer2', 'door_out'); await s.wait(2.6);
        await s.waitNpcNear('ruiz', 0, 5.2, 1.4, 25); s.sfx('bell', { pos: { x: 0, y: 2, z: 5 } });
        // the player (Daniel) is held at the register mark for the whole confrontation so every shot is staged against the same position
        g.player.teleport(3.7, 1.5, Math.PI);
        s.walkNoWait('ruiz', 'ruiz_mark', { finalYaw: Math.PI * 0.2 }); s.walkNoWait('officer2', 'off_stand', { finalYaw: Math.PI * 0.95 });
        g.cam.moveTo(poses.counterWide, 1.5); await s.waitNpcNear('ruiz', 1.8, 3.3, 0.3, 20); await s.waitNpcNear('officer2', 3.4, 3.95, 0.3, 20); await s.wait(1.2);
        r.faceToward([3.7, 1.5]); o.faceToward([3.7, 1.5]);
        await s.say('ruiz_enter');
        await g.handlers.inspectBag(); g.setState('cutscene');
        await s.say('ruiz_investigate');
        // arrest: Daniel seen from outside for the first time
        g.hud.show(false); const d = s.spawn('daniel', [3.7, 1.5], Math.PI * 0.8);
        d.faceToward(r.pos); d.pose('fear', 0.6);
        s.walkNoWait('officer2', [4.3, 0.5], { finalYaw: Math.PI * 0.55 }); r.faceToward([3.7, 1.5]);
        await s.say('ruiz_arrest'); g.cam.moveTo(SHOT.aCuffs, 1.2); s.sfx('cuffs'); d.pose('fear', 0); d.pose('cuffed', 1); await s.wait(2.2); s.flag('arrested');
        // escort: fixed marks, one behind the other, 1.3 m apart
        s.walkNoWait('ruiz', 'ruiz_talk', { finalYaw: -1.88 }); await s.walk('daniel', 'esc_d', { timeout: 25 }); s.walkNoWait('officer2', 'esc_o', { timeout: 20 }); g.cam.moveTo(poses.windowTalk, 1.5); await s.wait(3.2);
        await s.say('ruiz_out');
        // walk-out order and final marks (never the same point): Daniel -> rear door (-1.6, 13.8); Officer 2 behind him (-2.4, 13.2); Ruiz at the driver door (-1.6, 12.6)
        s.walkNoWait('daniel', 'cr_bw'); s.sfx('bell', { pos: { x: 0, y: 2, z: 5 } });
        g.cam.moveTo({ pos: [-2.6, 1.7, 6.4], look: [0.0, 1.2, 9.0], fov: 42 }, 2.0); await s.wait(1.8);
        s.walkNoWait('officer2', [-2.4, 13.2]); await s.wait(2.2);
        s.walkNoWait('ruiz', 'cr_dw'); await s.wait(1.5);
        g.cam.moveTo(poses.lot, 2.5);
        await s.waitNpcNear('daniel', -1.6, 13.8, 0.45, 30); await s.waitNpcNear('officer2', -2.4, 13.2, 0.45, 30); await s.waitNpcNear('ruiz', -1.6, 12.6, 0.45, 30); await s.wait(1.0);
        s.sfx('car_door', CAR_SND); s.despawn('daniel'); await s.wait(0.9);
        s.sfx('car_door', CAR_SND); s.despawn('ruiz'); await s.wait(0.6);
        await s.walk('officer2', 'cr_pe', { timeout: 30 }); s.sfx('car_door', CAR_SND); s.despawn('officer2');
        await s.wait(1.2); cr.brake(false);
        // pull-out: forward along the lot, east, then up to the road (a predefined path, no reversing flip)
        await cr.drive([CR_PARK, [0, 15.5], [0, 19.5], [-3.5, 23.5], [-9, 26.4]], { speed: 3.2, lights: true, reverse: true });
        cr.drive([[-9, 26.4], [4, 26.5], [45, 26.4]], { speed: 8, lights: true }).then(() => { cr.hide(); g.world.lighting.setPolice(false); });
        await s.wait(6);
      });
      setTime(g, '02:40');
    }
  },
  // ───────────────────────────── FINAL SEQUENCE: TARA'S MESSAGE ─────────────────────────────
  {
    id: 'final', time: '02:51', gap: 0, title: "Tara's message", checkpoint: false,
    async run(s, g) {
      // The cruiser is gone. Silence, then something happens out on Route 9. Never explained.
      g.audio.setMusic(0.2); await s.wait(3.5);
      g.lighting.flicker(1.2, 0.5);
      s.sfx('skid', { pos: { x: -40, y: 1, z: 30 }, outdoor: true }); s.sfx('crash', { pos: { x: -40, y: 1, z: 30 }, outdoor: true, delay: 1.7 });
      s.sfx('siren', { pos: { x: -30, y: 1, z: 28 }, outdoor: true, delay: 5.5 });
      await s.say('final_crash');
      await s.wait(4);
      await s.fade(true, 2.5); g.hud.show(false); g.audio.setMusic(0); g.world.setRain(0.4, 0.2); g.audio.setWeather(0.4, 0.2);
      await s.wait(2.5);
      const msgs = FINAL_MESSAGES.map((m) => (m.image ? { ...m, image: s.photoCard({ figureAlpha: 0.55 }) } : m));
      s.sfx('text_buzz'); await s.wait(1.2);
      const done = g.phoneUI.open(msgs, { header: 'Tara', footer: '...', canClose: false, reveal: g.fast ? 0 : 2.6 });
      s.sfx('text_buzz', { delay: 2.5 });
      await s.wait(msgs.length * 2.6 + 3); g.phoneUI.canClose = true; if (g.phoneUI.foot) g.phoneUI.foot.textContent = 'E: close';
      await done; await s.fade(true, 1);
      g.menu.showEnd('NIGHT SHIFT', ['10:01 PM  ·  10/14/2019', 'Nobody came in.'], () => g.toMainMenu());
    }
  }
];

/** Non-blocking atmosphere beats that fire as the story clock ramps past `at` (only while the player is free). */
export const AMBIENT = [
  { id: 'amb_flicker1', at: '22:08', run: (s, g) => g.lighting.flicker(1.0, 0.4) },
  { id: 'amb_carpass1', at: '22:21', run: (s, g) => g.audio.carPass({ far: true, dir: 1 }) },
  { id: 'amb_wind1', at: '22:45', run: (s, g) => { g.audio.setWeather(0.15, 0.4); g.world.setRain(0.15, 0.4); } },
  { id: 'amb_fridge', at: '23:20', run: (s, g) => g.audio.play('fridge_odd', { pos: { x: -6.5, y: 1, z: 2 } }) },
  { id: 'amb_thump', at: '23:40', run: (s, g) => g.audio.play('thud', { pos: { x: -2.4, y: 1, z: -3.8 } }) },
  { id: 'amb_dip', at: '00:02', run: (s, g) => g.lighting.flicker(1.6, 0.7) },
  { id: 'amb_carpass2', at: '00:40', run: (s, g) => g.audio.carPass({ far: true, dir: -1 }) },
  { id: 'amb_creak', at: '00:50', run: (s, g) => g.audio.play('creak', { pos: { x: 5, y: 1, z: -3.5 } }) },
  { id: 'amb_flicker2', at: '01:12', run: (s, g) => g.lighting.flicker(1.2, 0.6) },
  { id: 'amb_carpass3', at: '01:45', run: (s, g) => g.audio.carPass({ far: true, dir: 1 }) },
  { id: 'amb_thunder', at: '01:50', run: (s, g) => g.audio.play('thunder') }
];

import './styles/main.css';
import './styles/menus.css';
import './styles/game.css';
import './styles/mobile.css';
import { Game } from './game/Game.js';
import { playIntro } from './ui/Intro.js';
import { prefetchAssets } from './systems/Prefetch.js';

// Startup order: intro -> main loading -> platform question (first run) -> menu.
// While the intro plays only the network is busy (prefetch); the heavy synchronous world build starts when the intro ends or is skipped,
// so the animation never stutters. Skipping the intro just starts loading sooner.
const game = new Game();
window.__game = game; // debug / test hook (see tools/playthrough.mjs)
let introOver = false;
const intro = playIntro(game.settings).catch(() => 'error');
intro.then(() => { introOver = true; });
prefetchAssets(() => introOver);
intro.then(() => game.init()).catch((e) => {
  console.error('[boot] fatal', e);
  const t = document.getElementById('loading-text'); if (t) t.textContent = 'Failed to start: ' + (e && e.message ? e.message : e);
  game.errors.push('boot: ' + (e && e.stack || e));
});

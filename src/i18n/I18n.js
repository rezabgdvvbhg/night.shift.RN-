import { FA_UI, FA_PATTERNS } from './fa_ui.js';
import { FA_DIALOGUE } from './fa_dialogue.js';

/**
 * Three independent language choices (Settings): game language (menus, HUD, prompts, notes), subtitle language, voice language.
 * Each is 'en' or 'fa'. English text in the source stays the single source of truth; Persian is looked up by exact string
 * (UI) or by dialogue-line id (subtitles). An untranslated string simply stays English — it never breaks anything.
 */
class I18nImpl {
  constructor() { this.ui = 'en'; this.sub = 'en'; this.voice = 'en'; this.orig = new WeakMap(); this.busy = false; this.misses = new Set(); }
  init(settings) {
    this.settings = settings; this.ui = settings.uiLang === 'fa' ? 'fa' : 'en'; this.sub = settings.subLang === 'fa' ? 'fa' : 'en'; this.voice = settings.voiceLang === 'fa' ? 'fa' : 'en';
    this.applyRoot();
    this.mo = new MutationObserver((recs) => { if (this.busy || this.ui !== 'fa') return; this.busy = true; try { for (const r of recs) { if (r.type === 'characterData') this.node(r.target); else if (r.type === 'childList') r.addedNodes.forEach((n) => this.walk(n)); else if (r.type === 'attributes') this.attrs(r.target); } } finally { this.busy = false; } });
    this.mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder', 'aria-label'] });
    this.rescan();
  }
  set(kind, v) { v = v === 'fa' ? 'fa' : 'en'; this[kind] = v; if (this.settings) { this.settings[{ ui: 'uiLang', sub: 'subLang', voice: 'voiceLang' }[kind]] = v; } this.applyRoot(); if (kind === 'ui') this.rescan(); }
  applyRoot() { const h = document.documentElement; h.classList.toggle('lang-fa', this.ui === 'fa'); h.classList.toggle('sub-fa', this.sub === 'fa'); h.lang = this.ui === 'fa' ? 'fa' : 'en'; }
  /** Translate one UI string (exact match, then patterns). Returns the input when there is no Persian. */
  t(s) {
    if (this.ui !== 'fa' || typeof s !== 'string') return s;
    return this.lookup(s);
  }
  lookup(s) {
    const k = s.trim(); if (!k) return s;
    let r = FA_UI[k]; if (r === undefined) { for (const [re, fn] of FA_PATTERNS) { const m = k.match(re); if (m) { r = fn(...m.slice(1).map((x) => FA_UI[x] ?? x)); break; } } }
    if (r === undefined) { if (/[A-Za-z]{3,}/.test(k)) this.misses.add(k); return s; }
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0]; return lead + r + trail;
  }
  /** Subtitle / dialogue-line text in the subtitle language. */
  line(l) { return this.sub === 'fa' ? (FA_DIALOGUE[l.audio] ?? FA_UI[l.text] ?? l.text) : l.text; }
  choice(text) { return this.sub === 'fa' ? (FA_UI[text] ?? text) : text; }
  speaker(name) { return this.sub === 'fa' ? (FA_UI[name] ?? name) : name; }
  node(n) {
    if (n.nodeType !== 3) return; const p = n.parentNode; if (!p || /^(SCRIPT|STYLE|CANVAS)$/.test(p.nodeName) || p.closest?.('#subtitle-root')) return;   // subtitles follow the subtitle language, not the UI language
    const cur = n.nodeValue; const o = this.orig.get(n);
    if (o && cur === o.fa) return;            // already our translation
    const fa = this.lookup(cur); if (fa !== cur) { this.orig.set(n, { en: cur, fa }); n.nodeValue = fa; }
  }
  attrs(e) { for (const a of ['title', 'placeholder', 'aria-label']) { const v = e.getAttribute?.(a); if (v) { const t = this.lookup(v); if (t !== v) e.setAttribute(a, t); } } }
  walk(root) {
    if (root.nodeType === 3) return this.node(root); if (root.nodeType !== 1) return;
    this.attrs(root); const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT); let n = w.currentNode === root ? w.nextNode() : w.currentNode;
    while (n) { if (n.nodeType === 3) this.node(n); else this.attrs(n); n = w.nextNode(); }
  }
  rescan() {
    this.busy = true;
    try {
      if (this.ui === 'fa') this.walk(document.body);
      else { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; const all = []; while ((n = w.nextNode())) all.push(n); for (const t of all) { const o = this.orig.get(t); if (o && t.nodeValue === o.fa) { t.nodeValue = o.en; this.orig.delete(t); } } this.restoreAttrs(); }
    } finally { this.busy = false; }
  }
  restoreAttrs() { /* title/placeholder strings are rebuilt by their owners on next open; nothing cached */ }
}
export const I18n = new I18nImpl();
export const FA_LINES = FA_DIALOGUE;
if (typeof window !== 'undefined') window.__i18n = I18n;

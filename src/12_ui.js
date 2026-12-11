/* ============================================================
   JIZURA — editor UI
   ============================================================ */
(() => {
'use strict';
if (!document.getElementById('app')) return;          // engine-only pages (tests)
const $ = id => document.getElementById(id);
const LS_KEY = 'jizura.project.v1';
const HUD_CHARS = '0123456789:./-_()【】・No.LYRICRECUNTITLEDXYlinebpminterlude—─／ ';
const ICON = {
  dice: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="2" width="12" height="12" rx="2"/><circle cx="5.5" cy="5.5" r="1" fill="currentColor"/><circle cx="10.5" cy="10.5" r="1" fill="currentColor"/><circle cx="10.5" cy="5.5" r="1" fill="currentColor"/><circle cx="5.5" cy="10.5" r="1" fill="currentColor"/></svg>',
  lock: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg>',
  pen: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 13l1-3.5L11 2.5l2.5 2.5L6.5 12z"/><path d="M9.5 4l2.5 2.5"/></svg>',
  tap: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="8" cy="8" r="2.2" fill="currentColor"/><circle cx="8" cy="8" r="5.5"/></svg>',
  range: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 3v10M13 3v10"/><path d="M5.5 8h5M8.5 5.5L11 8l-2.5 2.5"/></svg>',
  trash: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 4.5h10"/><path d="M6 4.5V3h4v1.5"/><path d="M4.5 4.5l.6 8.5h5.8l.6-8.5"/><path d="M6.8 6.5v4.5M9.2 6.5v4.5"/></svg>',
};

const S = { project: null, plan: null, audio: null, renderer: new J.Renderer(), playing: false, t: 0, t0: 0, loop: 'all', loopHold: null, need: true, exporting: null, tap: null, slow: false, lineEls: [], curLine: -2, editSection: 0, tlDrag: false };
J.onFontReady = () => { S.need = true; };   // 字体文件下载完成后让画布重绘一次（此前画的是回退字体）
const LOOP_CYCLE = ['all', 'line', 'cut', false];
const LOOP_COPY = {
  all:  { ja: 'ループ', en: 'Loop', titleJa: '全体を繰り返し', titleEn: 'Loop the whole piece' },
  line: { ja: '行ループ', en: 'Line loop', titleJa: 'この行を繰り返し', titleEn: 'Loop this line' },
  cut:  { ja: 'カットループ', en: 'Cut loop', titleJa: 'このカットを繰り返し', titleEn: 'Loop this cut' },
  off:  { ja: 'ループ', en: 'Loop', titleJa: '繰り返しなし', titleEn: 'No loop' },
};
const isEn = () => document.documentElement.lang === 'en';
/* [JZ-CUSTOM] 本 fork 追加 UI の文言をページ言語ごとに出す。
   上流の app/i18n_*.py は「日本語の原文」を置換する仕組みなので、新規文言はここで 4 言語を持ち、
   日本語 / English / 繁體中文 / 简体中文 の各版がそれぞれの言語で表示されるようにする。
   引数は (日本語, English, 繁體中文, 简体中文)。 */
const jzLang = () => document.documentElement.lang || 'ja';
function jzT(ja, en, hant, hans) {
  const l = jzLang();
  return l === 'en' ? en : l === 'zh-Hant' ? hant : l === 'zh-Hans' ? hans : ja;
}
/* [JZ-CUSTOM] 简体中文版试用：统一随机按钮的命名与提示（只改文案，不改功能）。
   这些按钮的原文在日文/英文/繁体版里共用同一串，无法只靠 i18n 词典区分范围，
   所以在简中版启动时按 id 覆写；想调整命名只需要改这一处。 */
function applyZhHansRollCopy() {
  if (jzLang() !== 'zh-Hans') return;
  const set = (id, text, title) => {
    const el = $(id); if (!el) return;
    if (text != null) el.textContent = text;
    if (title != null) el.title = title;
  };
  const omakaseTitle = '整套随机：风格、氛围、特效、配色、字体与编排都会改变（快捷键 R）；编辑分段时只作用于本段';
  const paletteTitle = '换配色：只换强调色与两个错位色，背景和主色不变';
  set('btnOmakaseTop', '随机一版', omakaseTitle);
  set('btnOmakase', '随机一版', omakaseTitle);
  set('btnOmakaseBig', '随机一版');
  set('btnShuffle', '随机编排', '设置（风格、氛围、特效、配色、字体、部件开关）不变，只重抽整片的布局与动作；锁定的行保留');
  set('btnSeed', '换种子', '换一个编排种子：只重抽当前编辑范围（全片或本段）的布局与动作，不改风格与配色');
  set('eStyle', '换风格', '换风格：只抽一个风格预设（会关闭自定义配色）');
  set('ePalette', '换配色', paletteTitle);
  set('eMood', '换氛围', '换氛围：更换特效数值和启用的手法');
  set('eCut', '换编排', '换编排：重抽当前编辑范围（全片或本段）的布局与动作');
  set('btnRandPalette', '换配色', paletteTitle);
  // [JZ-CUSTOM] 第7条：导出页的「fps」标签在简中写作「帧率」（日文/英文/繁体仍为 fps）
  for (const id of ['eFps', 'outFps']) {
    const el = $(id), lab = el && el.closest('label');
    if (!lab) continue;
    for (const n of lab.childNodes) {
      if (n.nodeType === 3 && /fps/i.test(n.nodeValue)) { n.nodeValue = n.nodeValue.replace(/fps/ig, '帧率'); break; }
    }
  }
}
/* [JZ-CUSTOM] 第4条：特効ページの各コントロールに、ページ言語でマウス説明を付ける。
   HTML 側の title は日本語だけなので、起動時にここで 4 言語へ上書きする。 */
function applyJzFxTips() {
  const T = {
    unify: jzT('パートごとの色と形をそろえ、同じ歌詞は同じ見せ方にします（総合スイッチ）', 'Unify palettes and shapes per part so repeated lyrics look the same (master switch)', '統一各零件的顏色與形狀，同一句歌詞用同一種呈現（總開關）', '统一各零件的颜色与形状，同一句歌词用同一种呈现（总开关）'),
    typeset: jzT('文字整列：字間・助詞・英字の大きさを整え、0.2 秒早く出します。専用のスライダーはない総合スイッチです', 'Typeset: evens out tracking, small particles and Latin sizes, and shows text 0.2 s early. A master switch with no sub-sliders.', '文字整列：調整字距、助詞與英文字大小，並提前 0.2 秒出現。這是總開關，沒有專屬滑桿。', '文字整列：调整字距、助词与英文字号，并提前 0.2 秒出现。这是总开关，没有单独的子滑杆。'),
    hideNo: jzT('レイアウトや装飾が添える「No.01」「#03」のような数字を描きません（歌詞に含まれる数字はそのまま）', 'Hide decorative numbers such as “No.01” added by layouts and decorations (numbers in the lyrics stay)', '隱藏版面與裝飾附加的「No.01」等數字（歌詞中的數字保留）', '隐藏版面与装饰附加的「No.01」等数字（歌词中的数字保留）'),
    hideTime: jzT('レイアウトや装飾が添える「00:12.34」のような時刻を描きません（歌詞に含まれる時刻はそのまま）', 'Hide decorative clock times such as “00:12.34” added by layouts and decorations (times in the lyrics stay)', '隱藏版面與裝飾附加的「00:12.34」等時刻（歌詞中的時刻保留）', '隐藏版面与装饰附加的「00:12.34」等时刻（歌词中的时刻保留）'),
    flash: jzT('サビや行末の「!」などで、画面全体を一瞬白く光らせます', 'Flash the whole frame white on choruses and line-end “!”', '在副歌或行尾「!」時讓整個畫面閃白', '在副歌或行尾「!」时让整个画面闪白'),
    koma: jzT('動きを何枚/秒で描くか（出力fpsとは別）', 'How many drawings per second motion uses (separate from the output frame rate)', '動作每秒繪製幾張（與輸出影格率無關）', '动态每秒绘制几张（与输出帧率无关）'),
    hud: jzT('HUD（画面の隅の小さな枠・数字・ラベル）を出すか。スタイル次第／常に表示／表示しない', 'Show HUD (small corner frames, numbers, labels): per style / always / never', '是否顯示 HUD（畫面角落的小框、數字、標籤）：依風格／總是／不顯示', '是否显示 HUD（画面角落的小框、数字、标签）：随风格／始终显示／不显示'),
    seed: jzT('同じシードなら同じ構成になります。編集中の範囲（全片または本段）の値です', 'The same seed gives the same composition. This value belongs to the current edit scope (whole video or this section).', '相同種子會生成相同編排。此值屬於目前編輯範圍（全片或本段）。', '相同的种子会生成相同编排。此值属于当前编辑范围（全片或本段）。'),
    seedBtn: jzT('編集中の範囲（全片または本段）の構成シードを引き直します', 'Reroll the composition seed for the current edit scope (whole video or this section)', '重新抽取目前編輯範圍（全片或本段）的編排種子', '重新抽取当前编辑范围（全片或本段）的编排种子'),
  };
  const onLabel = (cls, text) => document.querySelectorAll('.' + cls).forEach(el => { const lab = el.closest('label'); if (lab) lab.title = text; });
  onLabel('unify-toggle', T.unify);
  onLabel('typeset-toggle', T.typeset);
  const setLab = (id, text) => { const el = $(id); if (!el) return; const lab = el.closest('label'); if (lab) lab.title = text; el.title = text; };
  setLab('fxHideNo', T.hideNo);
  setLab('fxHideTime', T.hideTime);
  setLab('fxFlash', T.flash);
  setLab('fxKoma', T.koma);
  setLab('fxHud', T.hud);
  setLab('seed', T.seed);
  const sb = $('btnSeed'); if (sb) sb.title = T.seedBtn;
}
function cutAround(t) {
  const c = J.cutAt(S.plan, t);
  if (c) return c;
  const cs = S.plan.cuts;
  let ans = null;
  for (let i = 0; i < cs.length; i++) { if (cs[i].start <= t) ans = cs[i]; else break; }
  return ans;
}
function loopRange(t) {
  const T = t != null ? t : S.t;
  const endAll = S.plan.duration;
  if (S.loop === 'cut') {
    const cut = cutAround(T);
    return cut ? { start: cut.start, end: cut.end } : { start: 0, end: endAll };
  }
  if (S.loop === 'line') {
    const cut = cutAround(T);
    if (!cut || cut.line < 0) return cut ? { start: cut.start, end: cut.end } : { start: 0, end: endAll };
    const same = S.plan.cuts.filter(c => c.line === cut.line && ((S.plan.lines[cut.line] && S.plan.lines[cut.line].interlude) ? true : (c.layout !== 'interlude' && c.layout !== 'title')));
    if (!same.length) return { start: cut.start, end: cut.end };
    return { start: same[0].start, end: same[same.length - 1].end };
  }
  return { start: 0, end: endAll };
}
function refreshLoopHold(t) {
  S.loopHold = (S.loop === 'line' || S.loop === 'cut') ? loopRange(t != null ? t : S.t) : null;
}
function activeLoopRange() {
  if ((S.loop === 'line' || S.loop === 'cut') && S.loopHold) return S.loopHold;
  return loopRange(S.t);
}
function syncLoopBtn() {
  const b = $('btnLoop'); if (!b) return;
  const key = S.loop || 'off';
  const copy = LOOP_COPY[key] || LOOP_COPY.off;
  const en = isEn();
  b.textContent = en ? copy.en : copy.ja;
  b.title = en ? copy.titleEn : copy.titleJa;
  b.setAttribute('aria-pressed', String(!!S.loop));
  b.dataset.mode = key;
  refreshLoopHold();
}

/* WebAudio player (works inside sandboxed pages where blob media may be blocked) */
const AP = {
  ctx: null, src: null, startAt: 0, base: 0, rate: 1, gain: null, vol: 0.8, muted: false,
  play(buffer, offset, rate = 1) {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.stop();
    if (!this.gain) { this.gain = this.ctx.createGain(); this.gain.connect(this.ctx.destination); this.applyVol(); }
    const s = this.ctx.createBufferSource(); s.buffer = buffer; s.connect(this.gain);
    const off = Math.max(0, Math.min(offset, buffer.duration - 0.01));
    this.rate = rate > 0 ? rate : 1; s.playbackRate.value = this.rate;
    s.start(0, off); this.src = s; this.startAt = this.ctx.currentTime; this.base = off;
  },
  stop() { if (this.src) { try { this.src.stop(); } catch (e) {} try { this.src.disconnect(); } catch (e) {} this.src = null; } },
  time() { return this.ctx ? this.base + (this.ctx.currentTime - this.startAt) * this.rate : 0; },
  /* preview volume only (exports keep the original level) */
  setVol(v, muted) { if (v != null) this.vol = Math.max(0, Math.min(1, v)); if (muted != null) this.muted = !!muted; this.applyVol(); },
  applyVol() { if (!this.gain) return; const v = this.muted ? 0 : this.vol * this.vol; try { this.gain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.015); } catch (e) { this.gain.gain.value = v; } },
};
/* プレビュー音量: remembered per browser */
function initVolume() {
  const el = $('vol'), mb = $('btnMute'); if (!el || !mb) return;
  let v = 0.8, m = false;
  try { const o = JSON.parse(localStorage.getItem('jizura.previewVolume') || 'null'); if (o) { v = +o.v; m = !!o.m; } } catch (e) {}
  if (!(v >= 0 && v <= 1)) v = 0.8;
  const show = () => { el.value = Math.round(AP.vol * 100); mb.textContent = AP.muted || AP.vol === 0 ? '消音' : '音量'; mb.setAttribute('aria-pressed', String(AP.muted)); el.title = '音量 ' + Math.round(AP.vol * 100) + '%'; };
  const save = () => { try { localStorage.setItem('jizura.previewVolume', JSON.stringify({ v: AP.vol, m: AP.muted })); } catch (e) {} };
  AP.setVol(v, m); show();
  el.addEventListener('input', () => { AP.setVol(el.value / 100, false); show(); save(); });
  mb.addEventListener('click', () => { AP.setVol(null, !AP.muted); show(); save(); });
}

/* ---------------- project persistence ---------------- */
function mergeProject(p) {
  const d = J.defaultProject();
  const o = Object.assign(d, p || {});
  o.fx = Object.assign(J.defaultProject().fx, (p && p.fx) || {});
  o.timing = Object.assign(J.defaultProject().timing, (p && p.timing) || {});
  const en = J.defaultProject().enabled;
  for (const g of Object.keys(en)) en[g] = Object.assign(en[g], ((p && p.enabled) || {})[g] || {});
  o.enabled = en;
  o.overrides = (p && p.overrides) || {};
  o.locks = { tech: {}, params: {} };
  // project files are untrusted: only plain keys may be locked, and only on (never a value we did not write)
  for (const [g, on] of Object.entries((p && p.locks && p.locks.tech) || {})) if (on === true && /^[\w-]+$/.test(g)) o.locks.tech[g] = true;
  for (const [k, on] of Object.entries((p && p.locks && p.locks.params) || {})) if (on === true && /^[\w-]+$/.test(k)) o.locks.params[k] = true;
  delete o.appVersion;
  // project files are untrusted: colours must be colours, font keys plain keys (they end up in the page's HTML / CSS)
  o.colors = { enabled: !!(p && p.colors && p.colors.enabled) };
  for (const [k, v] of Object.entries((p && p.colors) || {})) {
    if (k === 'enabled') continue;
    if (typeof v === 'boolean') o.colors[k] = v;
    else if (typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v)) o.colors[k] = v;
  }
  o.userFonts = (Array.isArray(p && p.userFonts) ? p.userFonts : []).filter(uf => uf && J.SAFE_FONT_KEY.test(uf.key))
    .map(uf => ({ key: uf.key, label: String(uf.label || uf.key).slice(0, 80), family: J.safeFamily(uf.family || uf.key.slice(5)), weight: J.clamp(parseInt(uf.weight, 10) || 400, 100, 900) }));
  for (const uf of o.userFonts) if (!J.FONTS[uf.key]) J.addUserFont(uf.key, uf.label, uf.family, uf.weight);
  migrateOrder(o, p);
  o.themeId = p && typeof p.themeId === 'string' && J.THEMES && J.THEMES[p.themeId] ? p.themeId : null;
  // [JZ-CUSTOM] 第1条：おまかせで使うスタイルの複数選択（空 / null = すべて）。知らない key は捨てる
  o.themeStyles = Array.isArray(p && p.themeStyles) ? p.themeStyles.filter(k => typeof k === 'string' && J.STYLES && J.STYLES[k]).slice(0, 64) : null;
  o.fonts = {};
  for (const [role, k] of Object.entries((p && p.fonts) || {})) if (typeof k === 'string' && J.FONTS[k] && /^[\w-]+$/.test(role)) o.fonts[role] = k;
  // [JZ-CUSTOM] 分段：外部ファイルの sections を検証（行番号は 1 以上の整数、patch はオブジェクトのみ、行番号は重複なし）
  const seenSec = new Set();
  o.sections = (Array.isArray(p && p.sections) ? p.sections : [])
    .filter(s => s && Number.isInteger(+s.line) && +s.line > 0 && !seenSec.has(+s.line) && seenSec.add(+s.line))
    .map(s => { const r = { line: +s.line, patch: (s.patch && typeof s.patch === 'object') ? s.patch : {} }; if (Number.isFinite(+s.seed) && s.seed != null) r.seed = +s.seed; return r; })
    .sort((a, b) => a.line - b.line);
  return o;
}
/* v0.10: untagged lines of an LRC text now stay where they are written — move per-line settings of older projects along */
function migrateOrder(o, p) {
  const was = p && p.timingOrder; o.timingOrder = 2;
  if (!p || was === 2) return;
  const map = J.parseOrderV1(o.lyrics || ''); if (!map) return;
  const mv = obj => { const r = {}; for (const [k, v] of Object.entries(obj || {})) { const i = +k; r[Number.isInteger(i) && map[i] != null ? map[i] : k] = v; } return r; };
  o.timing.lineTimes = mv(o.timing.lineTimes); o.overrides = mv(o.overrides);
  const R = o.exportRange;
  if (R && Number.isInteger(R.from) && Number.isInteger(R.to)) {
    const idx = []; for (let i = R.from; i <= R.to && i < map.length; i++) idx.push(map[i]);
    o.exportRange = idx.length ? { from: Math.min(...idx), to: Math.max(...idx) } : null;
  }
}
/* [JZ-CUSTOM] 第2条：角标を出所ごとに細分する。
   「追」追加分 /「追2」追加分2 /「和」和風 /「文」文字PV系 /「動」キネティック /「恐」ホラー、
   さらに各家綜合の部品を「節拍 / 排版 / 空間 / 字PV / 抒情」に分ける（同じ項目に複数の角标が付く）。
   どの角标にもマウスを乗せると意味が出る。 */
const SET_UI = {
  horror: { badge: jzT('ホ', 'Hor', '恐', '恐'), name: jzT('ホラー系', 'Horror set', '恐怖系', '恐怖系') },
  typo: { badge: jzT('文', 'Typo', '文', '文'), name: jzT('文字PV系', 'Text-PV set', '文字PV系', '文字PV系') },
  kinetic: { badge: jzT('キ', 'Kin', '動', '动'), name: jzT('キネティック系', 'Kinetic set', '動態系', '动态系') },
  extra2: { badge: jzT('追2', 'Add2', '追2', '追2'), name: jzT('追加分2', 'Extra 2', '追加分2', '追加分2') },
};
/* 各家綜合（派生版から取り込んだ部品）の出所。part は d.pack、style は d.src で判定する */
const SRC_UI = {
  beat: { badge: jzT('ビート', 'Beat', '節拍', '节拍'), name: jzT('ビート系（拍に合わせて文字を打つ）', 'Beat-based (words land on the beat)', '節拍系（文字踩在拍點上）', '节拍系（文字踩在拍点上）') },
  type2: { badge: jzT('タイポ', 'Type', '排版', '排版'), name: jzT('排版系（組版・大小差で見せる）', 'Typesetting (layout and scale contrast)', '排版系（版式與大小對比）', '排版系（版式与大小对比）') },
  space: { badge: jzT('スペース', 'Space', '空間', '空间'), name: jzT('空間系（奥行き・回転・立体）', 'Spatial (depth, rotation, 3D)', '空間系（景深、旋轉、立體）', '空间系（景深、旋转、立体）') },
  mojipv: { badge: jzT('文字PV', 'TextPV', '字PV', '字PV'), name: jzT('文字PV系（文字そのものが映像）', 'Text-PV (the words are the picture)', '字PV系（文字本身就是畫面）', '字PV系（文字本身就是画面）') },
  ballad: { badge: jzT('バラード', 'Ballad', '抒情', '抒情'), name: jzT('抒情系（ゆっくり柔らかい動き）', 'Ballad (slow, gentle motion)', '抒情系（緩慢柔和的動作）', '抒情系（缓慢柔和的动作）') },
};
function setBadges(d) {
  if (!d) return '';
  const out = [];
  if (d.extra) out.push(`<span class="set-badge ex" title="${escapeHtml(jzT('最初の公開版のあとに追加された手法・スタイル', 'Added after the first public release', '最初公開版之後追加的手法與風格', '最初公开版之后追加的手法与风格'))}">${jzT('追加', 'Add', '追加', '追')}</span>`);
  if (d.x2 && d.set !== 'extra2') out.push(`<span class="set-badge set-extra2" title="${escapeHtml(SET_UI.extra2.name)}">${SET_UI.extra2.badge}</span>`);
  if (d.wa) out.push(`<span class="set-badge" title="${escapeHtml(jzT('和風の演出・意匠', 'Japanese-motif look', '和風的演出與意匠', '和风的演出与意匠'))}">${jzT('和', 'Wa', '和', '和')}</span>`);
  if (d.set && SET_UI[d.set]) out.push(`<span class="set-badge set-${d.set}" title="${escapeHtml(SET_UI[d.set].name)}">${SET_UI[d.set].badge}</span>`);
  const src = d.src || (d.set === 'merged' && SRC_UI[d.pack] ? d.pack : null);
  if (src && SRC_UI[src]) out.push(`<span class="set-badge src-${src}" title="${escapeHtml(SRC_UI[src].name)}">${SRC_UI[src].badge}</span>`);
  return out.join('');
}
/* [JZ-CUSTOM] 第4条：手法のタグ絞り込みに「出所」タグを追加する。
   角标（setBadges）と同じ定義を再利用し、追 / 追2 / 和 / 文 / 動 / 恐 / 節拍 / 排版 / 空間 / 字PV / 抒情 で絞れるようにする。 */
const SRC_TAGS = [
  { key: '@ex', cls: 'ex', badge: jzT('追', 'Add', '追', '追'), short: jzT('追加分', 'Extra', '追加分', '追加分'), name: jzT('最初の公開版のあとに追加された手法・スタイル', 'Added after the first public release', '最初公開版之後追加的手法與風格', '最初公开版之后追加的手法与风格') },
  { key: '@x2', cls: 'set-extra2', badge: SET_UI.extra2.badge, short: SET_UI.extra2.name, name: SET_UI.extra2.name },
  { key: '@wa', cls: '', badge: jzT('和', 'Wa', '和', '和'), short: jzT('和風', 'Japanese', '和風', '和风'), name: jzT('和風の演出・意匠', 'Japanese-motif look', '和風的演出與意匠', '和风的演出与意匠') },
  { key: '@set:horror', cls: 'set-horror', badge: SET_UI.horror.badge, short: SET_UI.horror.name, name: SET_UI.horror.name },
  { key: '@set:typo', cls: 'set-typo', badge: SET_UI.typo.badge, short: SET_UI.typo.name, name: SET_UI.typo.name },
  { key: '@set:kinetic', cls: 'set-kinetic', badge: SET_UI.kinetic.badge, short: SET_UI.kinetic.name, name: SET_UI.kinetic.name },
  { key: '@src:beat', cls: 'src-beat', badge: SRC_UI.beat.badge, short: jzT('ビート系', 'Beat', '節拍系', '节拍系'), name: SRC_UI.beat.name },
  { key: '@src:type2', cls: 'src-type2', badge: SRC_UI.type2.badge, short: jzT('排版系', 'Typeset', '排版系', '排版系'), name: SRC_UI.type2.name },
  { key: '@src:space', cls: 'src-space', badge: SRC_UI.space.badge, short: jzT('空間系', 'Spatial', '空間系', '空间系'), name: SRC_UI.space.name },
  { key: '@src:mojipv', cls: 'src-mojipv', badge: SRC_UI.mojipv.badge, short: jzT('文字PV系', 'Text-PV', '字PV系', '字PV系'), name: SRC_UI.mojipv.name },
  { key: '@src:ballad', cls: 'src-ballad', badge: SRC_UI.ballad.badge, short: jzT('抒情系', 'Ballad', '抒情系', '抒情系'), name: SRC_UI.ballad.name },
];
/* 1 つの手法が持つ出所タグのキー一覧（角标の判定と同じ条件） */
function sourceKeysOf(d) {
  const out = [];
  if (!d) return out;
  if (d.extra) out.push('@ex');
  if (d.x2 && d.set !== 'extra2') out.push('@x2');
  if (d.wa) out.push('@wa');
  if (d.set && SET_UI[d.set]) out.push('@set:' + d.set);
  const src = d.src || (d.set === 'merged' && SRC_UI[d.pack] ? d.pack : null);
  if (src && SRC_UI[src]) out.push('@src:' + src);
  return out;
}
function loadLocal() { try { const s = localStorage.getItem(LS_KEY); if (s) return mergeProject(JSON.parse(s)); } catch (e) {} return mergeProject(null); }
let saveTimer = 0;
function autosave() { clearTimeout(saveTimer); saveTimer = setTimeout(flushSave, 700); }
function flushSave() { clearTimeout(saveTimer); try { localStorage.setItem(LS_KEY, JSON.stringify(S.project)); } catch (e) {} }
window.addEventListener('pagehide', () => { if (S.project) flushSave(); });

/* ---------------- 分段（セクション） ---------------- */
/* [JZ-CUSTOM] 編集対象の切り替え: 0 = 全片（project を直接編集）/ 1.. = その段の patch を編集する。
   表示は editProj()（patch を結合したビュー）から読み、書き込みは setGlobal / setFx / setEnabled / setColor / setFont を通す。 */
function secList() { if (!Array.isArray(S.project.sections)) S.project.sections = []; return S.project.sections; }
function curSec() { const i = S.editSection | 0; return i > 0 ? secList()[i - 1] || null : null; }
function secPatch(create) { const s = curSec(); if (!s) return null; if (create && !s.patch) s.patch = {}; return s.patch; }
function editProj() { const i = S.editSection | 0; return i > 0 ? J.sectionProject(S.project, i) : S.project; }
function setGlobal(k, v) {
  const p = secPatch(true);
  if (!p) { if (v == null) delete S.project[k]; else S.project[k] = v; return; }
  if (v == null) delete p[k]; else p[k] = v;
}
function setFx(k, v) {
  const p = secPatch(true);
  if (!p) { S.project.fx[k] = v; return; }
  p.fx = Object.assign({}, p.fx || {}, { [k]: v });
}
function setEnabled(g, k, on) {
  const p = secPatch(true);
  if (!p) { (S.project.enabled[g] || (S.project.enabled[g] = {}))[k] = on; return; }
  p.enabled = p.enabled || {}; p.enabled[g] = Object.assign({}, p.enabled[g] || {}, { [k]: on });
}
function setColor(k, v) {
  const p = secPatch(true);
  if (!p) { S.project.colors[k] = v; return; }
  p.colors = Object.assign({}, p.colors || {}, { [k]: v });
}
function setFont(role, v) {
  const p = secPatch(true);
  if (!p) { if (v) S.project.fonts[role] = v; else delete S.project.fonts[role]; return; }
  p.fonts = Object.assign({}, p.fonts || {}); if (v) p.fonts[role] = v; else delete p.fonts[role];
}
/* 段番号の表示名（0 = 全片 = 第 1 段、1.. = 第 2 段 …） */
function secName(i) {
  // [JZ-CUSTOM] 第2条再修正：0 は「全片」（曲全体の基本設定）、1 以上は実際の段番号をそのまま表示する。
  // 以前は全片を第1段と数えていたため、最初の段が「第2段」と表示され「第1段がない」と見えていた。
  return (i | 0) <= 0
    ? jzT('全体', 'Whole video', '全片', '全片')
    : jzT(`第${(i | 0)}段`, `Section ${(i | 0)}`, `第${(i | 0)}段`, `第${(i | 0)}段`);
}
/* おまかせ / 雰囲気の結果を、いま編集中の対象（全片 or 段）へ書き込む */
function applyLook(r) {
  const i = S.editSection | 0;
  for (const k of Object.keys(r || {})) {
    if (k === 'overrides') { if (!i) S.project.overrides = r.overrides || {}; continue; }   // 行ごとの設定は全片だけ
    if (k === 'seed') { if (!i) S.project.seed = r.seed; else { const s = curSec(); if (s) s.seed = r.seed; } continue; }
    setGlobal(k, r[k]);
  }
}
/* 構成の再抽選（全片＝seed、段＝その段の seed）— 実行前に確認する */
function rerollSeed() {
  if (S.exporting || S.tap) return Promise.resolve(false);
  return confirmRandom('seed').then(ok => { if (!ok) return false; rerollSeedNow(); return true; });
}
function rerollSeedNow() {
  remember();
  const v = (Math.random() * 1e9) | 0;
  if (S.editSection > 0) { const s = curSec(); if (s) s.seed = v; }
  else S.project.seed = v;
  syncSeedField();
}
/* シード欄：編集中の対象（全片／段）の値を表示し、段には「本段／継承全片」の印を添える */
function syncSeedField() {
  const inp = $('seed'); if (!inp) return;
  const sec = S.editSection > 0 ? curSec() : null;
  const own = !!(sec && sec.seed != null);
  inp.value = sec ? (own ? sec.seed : S.project.seed) : S.project.seed;
  const tag = $('seedScope'); if (!tag) return;
  tag.hidden = !sec;
  if (!sec) return;
  tag.dataset.scope = own ? 'own' : 'inherit';
  tag.textContent = own ? jzT('この段', 'This section', '本段', '本段') : jzT('全片を継承', 'Whole piece', '繼承全片', '继承全片');
  tag.title = own
    ? jzT('この段だけのシードです。変更はこの段にだけ影響します', 'This section has its own seed; changes affect only this section', '本段的獨立種子；改動只影響這一段', '本段的独立种子；改动只影响这一段')
    : jzT('この段専用のシードはまだありません（全片のシードを使用中）。「新しいシード」でこの段だけのシードを作れます', 'No seed for this section yet (using the whole-piece seed). “New seed” creates one for this section only.', '本段尚無獨立種子（正在使用全片種子）。按「換種子」可為本段單獨生成', '本段尚无独立种子（正在使用全片种子）。按「换种子」可为本段单独生成');
}
/* ---------------- 分段 UI ---------------- */
const SEC_LOOK_KEYS = ['style', 'mood', 'colors', 'fonts', 'fx', 'enabled', 'extra', 'wa', 'horror', 'typo', 'kinetic', 'extra2', 'merged', 'unify', 'typeset', 'centerFree', 'centerDir'];
/* patch を project に深く結合する（「保留后段」で先頭段に取り込むとき用） */
function mergePatchInto(project, patch) {
  for (const k of Object.keys(patch || {})) {
    const v = patch[k];
    if (k === 'fx' || k === 'colors' || k === 'fonts') project[k] = Object.assign({}, project[k] || {}, v || {});
    else if (k === 'enabled') {
      const en = {}; for (const g of J.GROUP_KEYS) en[g] = Object.assign({}, (project.enabled || {})[g] || {}, (v && v[g]) || {});
      project.enabled = en;
    } else if (k !== 'overrides' && k !== 'seed') project[k] = v;
  }
}
/* おまかせ結果を「全片」または「段の patch」へ書き込む */
function writeLookTo(targetIdx, r) {
  if (targetIdx > 0) {
    const sec = secList()[targetIdx - 1]; if (!sec) return;
    sec.patch = sec.patch || {};
    for (const k of SEC_LOOK_KEYS) if (r[k] !== undefined) sec.patch[k] = r[k];
    sec.seed = r.seed;
  } else {
    for (const k of SEC_LOOK_KEYS) if (r[k] !== undefined) S.project[k] = r[k];
    S.project.seed = r.seed;
  }
}
/* [JZ-CUSTOM] 編集対象の段が占める行の範囲（{ from, to }、両端含む）。0 = 全片。
   段の区切り行から次の区切りの直前まで。行が無いときは from > to になる。 */
function sectionRange(idx) {
  const n = S.plan ? S.plan.lines.length : 0;
  idx = idx | 0;
  if (idx <= 0) return { from: 0, to: n - 1 };
  const secs = J.sectionsOf(S.project);
  const sec = secs[idx - 1];
  if (!sec) return { from: 0, to: n - 1 };
  const from = Math.max(0, sec.line | 0);
  const next = secs[idx];
  const to = next ? Math.min(n - 1, (next.line | 0) - 1) : n - 1;
  return { from, to };
}
/* 段チップと行リストの区切りだけを、行リストを作り直さずに同期する（行クリック時の軽い切り替え用） */
function syncSectionMarks() {
  const bar = $('secBar');
  if (bar) bar.querySelectorAll('.sec-chip').forEach(b => b.classList.toggle('on', +b.dataset.i === S.editSection));
  document.querySelectorAll('#lineList .sec-sep').forEach(li => li.classList.toggle('on', +li.dataset.sec === S.editSection));
}
/* 編集対象を切り替える（0 = 全片 / 1.. = 段）。
   [JZ-CUSTOM] 第8条：段の先頭へスクロールし、再生位置もその段の先頭へ移す（プレビューも追随）。 */
function enterSection(i) {
  const secs = J.sectionsOf(S.project);
  i = Math.max(0, Math.min(i | 0, secs.length));
  S.editSection = i;
  syncUI(); renderLines(); drawTimeline();
  // 左欄をその段の区切りまでスクロール（全片なら行リスト先頭）
  const target = i > 0
    ? document.querySelector(`#lineList .sec-sep[data-sec="${i}"]`)
    : $('lineList');
  if (target && target.scrollIntoView) {
    try { target.scrollIntoView({ block: i > 0 ? 'center' : 'start', behavior: 'smooth' }); } catch (e) { target.scrollIntoView(); }
  }
  // 再生位置を段の先頭行へ
  const r = sectionRange(i);
  const ln = S.plan && S.plan.lines[r.from];
  if (i === 0) seek(0);
  else if (ln) seek(ln.start + 0.001);
  S.need = true;
  toast(jzT(`編集中：${secName(i)}`, `Editing: ${secName(i)}`, `正在編輯：${secName(i)}`, `正在编辑：${secName(i)}`));
}
/* 行クリック時：その行が属する段へ「正在编辑」を切り替える（行リストは作り直さない） */
function focusRowSection(lineIdx) {
  const g = J.sectionIndexAt(S.project, lineIdx);
  if (g === S.editSection) return;
  S.editSection = g;
  syncSectionMarks();
  syncSeedField();
  // 行リストは作り直さず、ロックバーの件数だけを今の段に合わせる
  drawLockBar();
  // 右欄の各コントロールを、その段の設定値へ合わせる（行リストには触れない）
  syncUI();
  drawTimeline();
}
/* [JZ-CUSTOM] 第5条：タイムラインをクリックしたとき、左の行リストもその行へ追随させる（双方向ジャンプ）。
   段が変わるときは編集対象もその段へ合わせ、行を一瞬ハイライトして位置を知らせる。 */
let revealRowTimer = 0;
function revealRowAtPlayhead() {
  if (!S.plan || !S.lineEls) return;
  const i = lineAtPlayhead();
  if (i < 0 || !S.lineEls[i]) return;
  focusRowSection(i);
  const li = S.lineEls[i];
  try { li.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  catch (err) { li.scrollIntoView(); }
  li.classList.remove('is-revealed');
  void li.offsetWidth;                                  // アニメーションを毎回やり直す
  li.classList.add('is-revealed');
  clearTimeout(revealRowTimer);
  revealRowTimer = setTimeout(() => li.classList.remove('is-revealed'), 1200);
}
/* 左側の行リスト上部に出す「正在编辑：全片 / 第 N 段」バー */
function drawSectionBar() {
  const ol = $('lineList'); if (!ol || !S.project) return;
  const secs = J.sectionsOf(S.project);
  let bar = $('secBar');
  const head = $('lineHead') || ol.parentNode;
  if (!secs.length) {
    if (bar) {
      // 段が無くなったら、段バーの中に置いていた一括ロックを外へ戻してからバーを消す
      const lock = $('lockBar');
      if (lock && lock.parentNode === bar) head.appendChild(lock);
      bar.remove();
    }
    return;
  }
  if (!bar) { bar = document.createElement('div'); bar.id = 'secBar'; bar.className = 'sec-bar'; head.appendChild(bar); }
  // innerHTML で中のロックバーが document から外れるので、先に参照を確保しておく
  const lock = $('lockBar');
  // ラベルは鉛筆 1 文字に縮め、その分を段チップに使う（狭い左欄でも全段を見せる）
  bar.innerHTML = `<span class="sec-bar-l" title="${jzT('編集中', 'Editing', '正在編輯', '正在编辑')}">✎</span><div class="sec-chips"></div>`;
  const chips = bar.querySelector('.sec-chips');
  // [JZ-CUSTOM] 第2条：先頭は全片（曲全体の基本設定）として残し、実際の段は第1段から数える
  chips.innerHTML = `<button type="button" class="sec-chip${S.editSection === 0 ? ' on' : ''}" data-i="0" title="${jzT('全体の基本設定（最初の段より前も含む）', 'Base settings for the whole song', '全片的基礎設定（含第一段之前的部份）', '全片的基础设置（含第一段之前的部分）')}">${jzT('全体', 'Whole', '全片', '全片')}</button>` +
    secs.map((s, k) => `<button type="button" class="sec-chip${S.editSection === k + 1 ? ' on' : ''}" data-i="${k + 1}" title="${secName(k + 1)}">${jzT(`第${k + 1}段`, `Sec ${k + 1}`, `第${k + 1}段`, `第${k + 1}段`)}</button>`).join('');
  chips.querySelectorAll('.sec-chip').forEach(b => b.addEventListener('click', () => enterSection(+b.dataset.i)));
  // 一括ロックは段チップと同じ行の右端へ（第1条の手描きレイアウト）
  if (lock) bar.appendChild(lock);
}
/* 行リストに出す「第 N 段」の区切り。クリックでその段を編集（削除はタイムラインの右键メニュー） */
function appendSectionSep(ol, groupIdx, lineIdx) {
  const li = document.createElement('li');
  li.className = 'sec-sep' + (S.editSection === groupIdx ? ' on' : '');
  li.dataset.sec = String(groupIdx);
  li.title = jzT('クリックでこの段を編集（再生位置もこの段の先頭へ）', 'Click to edit this section (playhead jumps to its start)', '點擊編輯此段（播放頭跳到段首）', '点击编辑此段（播放头跳到段首）');
  li.innerHTML = `<span class="sec-sep-name">${secName(groupIdx)}</span>
    <span class="sec-sep-at">${jzT(`第${lineIdx + 1}行から`, `from line ${lineIdx + 1}`, `第 ${lineIdx + 1} 行起`, `第 ${lineIdx + 1} 行起`)}</span>
    <button type="button" class="sec-sep-edit">${jzT('この段を編集', 'Edit this section', '編輯此段', '编辑此段')}</button>`;
  li.querySelector('.sec-sep-edit').addEventListener('click', e => { e.stopPropagation(); enterSection(groupIdx); });
  li.addEventListener('click', e => { if (e.target.closest('button')) return; enterSection(groupIdx); });
  ol.appendChild(li);
}
/* 汎用モーダル：押したボタンの value を返す。外側クリック/Esc は cancelValue、時間切れは timeoutValue。
   ランダム実行の確認と、全解除時の「自動ロックも解除するか」の 5 秒カウントダウンに使う */
function jzModal(o) {
  return new Promise(resolve => {
    if (document.querySelector('.jz-modal-back')) { resolve(o.cancelValue ?? null); return; }
    const back = document.createElement('div');
    back.className = 'jz-modal-back';
    const btns = (o.buttons || []).map(b =>
      `<button type="button" data-v="${escapeHtml(String(b.v))}"${b.kind ? ` data-act="${b.kind}"` : ''}>${b.label}</button>`).join('');
    back.innerHTML = `<div class="jz-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(o.title || '')}">
      <div class="jz-modal-title">${o.title || ''}</div>
      <div class="jz-modal-sub">${o.body || ''}</div>
      ${o.note ? `<div class="jz-modal-note" id="jzModalNote">${o.note}</div>` : ''}
      <div class="jz-modal-btns">${btns}</div></div>`;
    document.body.appendChild(back);
    let done = false, timer = 0, left = o.timeout || 0;
    const note = back.querySelector('#jzModalNote');
    const finish = v => {
      if (done) return; done = true;
      if (timer) clearInterval(timer);
      back.remove(); document.removeEventListener('keydown', onKey, true);
      resolve(v);
    };
    const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); finish(o.cancelValue ?? null); } };
    document.addEventListener('keydown', onKey, true);
    back.addEventListener('pointerdown', e => { if (e.target === back) finish(o.cancelValue ?? null); });
    back.querySelectorAll('button').forEach(b => b.addEventListener('click', () => finish(b.dataset.v)));
    if (left > 0) {
      if (note && o.timeoutText) note.textContent = o.timeoutText(left);
      timer = setInterval(() => {
        left--;
        if (note && o.timeoutText) note.textContent = o.timeoutText(Math.max(0, left));
        if (left <= 0) finish(o.timeoutValue ?? o.cancelValue ?? null);
      }, 1000);
    }
    const f = back.querySelector('button[data-act="cancel"]') || back.querySelector('button');
    if (f) f.focus();
  });
}
/* 手動で行を編集したら、その行を自動ロックして再抽選から守る（lockAuto で「自動」と分かるようにする） */
let autoLockNoticed = false;
function autoLockLine(i) {
  if (S.exporting || S.tap || i == null || i < 0) return;
  const ln = S.plan && S.plan.lines[i]; if (!ln) return;
  const cur = (S.project.overrides || {})[i] || {};
  if (cur.lock) return;
  setOv(i, { lock: true, lockAuto: true, lockedSeed: ln.seed, lockedCuts: J.lineSnapshot(S.plan, i) || undefined });
  refreshLockUI(i);
  if (!autoLockNoticed) {
    autoLockNoticed = true;
    toast(jzT('手動で編集した行を自動ロックしました（再抽選では変わりません）',
      'Edited rows are auto-locked, so randomizing will not change them',
      '手動編輯過的行已自動鎖定（隨機不會更動）',
      '手动编辑过的行已自动锁定（随机不会改动）'));
  }
}
/* 行のロック表示（行内アイコンと上部の一括ボタン）だけを更新する */
function refreshLockUI(i) {
  const li = S.lineEls && S.lineEls[i];
  const b = li && li.querySelector('.lock');
  if (b) b.setAttribute('aria-pressed', 'true');
  drawLockBar();
}
/* [JZ-CUSTOM] 第9条：ロックの数え上げは「いま編集中の範囲」だけ。
   全片（0）なら全文、段ならその段の行だけを数える。 */
function lockCounts() {
  const r = sectionRange(S.editSection);
  const n = S.plan ? Math.max(0, r.to - r.from + 1) : 0;
  let locked = 0, auto = 0;
  if (S.plan) for (let i = r.from; i <= r.to; i++) {
    const o = (S.project.overrides || {})[i];
    if (o && o.lock) { locked++; if (o.lockAuto) auto++; }
  }
  return { n, locked, auto, all: n > 0 && locked >= n, from: r.from, to: r.to };
}
/* 行リスト上部の「すべてロック / すべて解除」ボタン。段を編集しているときはその段だけが対象 */
function drawLockBar() {
  const ol = $('lineList'); if (!ol || !S.plan) return;
  let bar = $('lockBar');
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'lockBar'; bar.className = 'lock-bar';
  }
  // [JZ-CUSTOM] 第1条：段バーがあるときは同じ行の右端、無いときは行見出しの下に置く
  const head = $('lineHead') || ol.parentNode, secBar = $('secBar');
  const target = secBar || head;
  if (bar.parentNode !== target) target.appendChild(bar);
  const { n, locked, all } = lockCounts();
  // [JZ-CUSTOM] 第1条：段チップと同じ行に収めるため、ボタン文言は短く（詳細は title）
  const scope = S.editSection > 0 ? jzT('この段', 'this section', '本段', '本段') : jzT('全体', 'all', '全片', '全片');
  const label = all
    ? jzT(`${scope}を解除 ${locked}/${n}`, `Unlock ${scope} ${locked}/${n}`, `${scope}解鎖 ${locked}/${n}`, `${scope}解锁 ${locked}/${n}`)
    : jzT(`${scope}をロック ${locked}/${n}`, `Lock ${scope} ${locked}/${n}`, `${scope}上鎖 ${locked}/${n}`, `${scope}上锁 ${locked}/${n}`);
  const title = all
    ? jzT(`${scope}を解除します。自動ロックされた行は確認します`, `Unlock ${scope}; auto-locked rows ask first`, `解除${scope}；自動鎖定的行會先詢問`, `解锁${scope}；自动锁定的行会先询问`)
    : jzT(`${scope}をロックして再抽選から守ります`, `Lock ${scope} so randomizing keeps them`, `鎖定${scope}，避免被隨機更動`, `锁定${scope}，避免被随机改动`);
  bar.innerHTML = `<button type="button" id="btnLockAll" class="lock-chip${all ? ' all' : ''}" aria-pressed="${all}" title="${escapeHtml(title)}"${n ? '' : ' disabled'}>${ICON.lock}<span>${escapeHtml(label)}</span></button>`;
  bar.querySelector('#btnLockAll').addEventListener('click', toggleAllLocks);
}
/* 一括ロック／解除。解除時、自動ロックが残っていれば 5 秒カウントダウンで「一緒に解除するか」を聞く（既定は残す）。
   [JZ-CUSTOM] 第9条：対象は「いま編集中の範囲」だけ（全片なら全文、段ならその段）。 */
function toggleAllLocks() {
  if (!S.plan || S.exporting || !S.plan.lines.length) return;
  const { from, to } = sectionRange(S.editSection);
  if (to < from) return;
  const rows = [];
  for (let i = from; i <= to; i++) rows.push({ i, o: (S.project.overrides || {})[i] || {} });
  const { all, auto } = lockCounts();
  const scope = S.editSection > 0 ? jzT('この段', 'this section', '本段', '本段') : jzT('全行', 'all rows', '全部行', '全部行');
  if (!all) {
    remember();
    rows.forEach(({ i, o }) => {
      if (o.lock) return;
      setOv(i, { lock: true, lockAuto: undefined, lockedSeed: S.plan.lines[i].seed, lockedCuts: J.lineSnapshot(S.plan, i) || undefined });
    });
    replan(); commit(); renderLines();
    toast(jzT(`${scope}をロックしました`, `${scope} locked`, `已鎖定${scope}`, `已锁定${scope}`));
    return;
  }
  if (!auto) { unlockRows(rows, false); return; }
  jzModal({
    title: jzT(`${scope}を解除しますか？`, `Unlock ${scope}?`, `解除${scope}？`, `解锁${scope}？`),
    body: jzT('手動編集で自動ロックされた行が ' + auto + ' 行あります。これらも一緒に解除しますか？',
      auto + ' rows were auto-locked after manual edits. Unlock them too?',
      '有 ' + auto + ' 行是手動編輯後自動鎖定的，要一起解除嗎？',
      '有 ' + auto + ' 行是手动编辑后自动锁定的，要一起解锁吗？'),
    note: jzT('5 秒後に「自動ロックを残す」を選びます', 'After 5s: keep the auto locks', '5 秒後將保留自動鎖定', '5 秒后将保留自动锁定'),
    timeout: 5,
    timeoutValue: 'keep',
    timeoutText: s => jzT(`${s} 秒後に自動ロックを残します`, `Auto locks stay in ${s}s`, `${s} 秒後保留自動鎖定`, `${s} 秒后保留自动锁定`),
    buttons: [
      { v: 'keep', label: jzT('自動ロックを残す', 'Keep auto locks', '保留自動鎖定', '保留自动锁定'), kind: 'cancel' },
      { v: 'all', label: jzT('すべて解除', 'Unlock all', '全部解鎖', '全部解锁'), kind: 'primary' },
    ],
    cancelValue: 'keep',
  }).then(v => unlockRows(rows, v === 'all'));
}
function unlockRows(rows, all) {
  remember();
  let unlocked = 0, kept = 0;
  rows.forEach(({ i, o }) => {
    if (!o.lock) return;
    if (!all && o.lockAuto) { kept++; return; }
    setOv(i, { lock: false, lockAuto: undefined, lockedSeed: undefined, lockedCuts: undefined });
    unlocked++;
  });
  replan(); commit(); renderLines();
  if (kept) toast(jzT(`${unlocked} 行を解除し、自動ロック ${kept} 行を残しました`, `Unlocked ${unlocked}; kept ${kept} auto-locked rows`, `已解除 ${unlocked} 行，保留 ${kept} 行自動鎖定`, `已解锁 ${unlocked} 行，保留 ${kept} 行自动锁定`));
  else toast(jzT(`${unlocked} 行を解除しました`, `Unlocked ${unlocked} rows`, `已解除 ${unlocked} 行`, `已解锁 ${unlocked} 行`));
}
/* タイムライン右クリック：最も近い行の頭に分段標を挿す（メニューから呼ばれる） */
function insertSectionTarget(t) {
  if (!S.plan || !S.plan.lines.length) return -1;
  let best = -1, bd = Infinity;
  for (const ln of S.plan.lines) {
    if (ln.index <= 0) continue;                       // 先頭行には置けない（先頭段は全片）
    const d = Math.abs(ln.start - t);
    if (d < bd) { bd = d; best = ln.index; }
  }
  return best;
}
function insertSectionAt(t) {
  if (S.exporting) return;
  const lines = S.plan.lines;
  if (!lines.length) return;
  const best = insertSectionTarget(t);
  if (best < 0) return;
  const arr = secList();
  if (arr.some(s => s.line === best)) { toast(jzT('この行はすでに段の先頭です', 'This line already starts a section', '這一行已經是分段起點', '这一行已经是分段起点')); return; }
  remember();
  arr.push({ line: best, patch: {} });
  arr.sort((a, b) => a.line - b.line);
  const groupIdx = J.sectionIndexAt(S.project, best);
  S.editSection = groupIdx;
  syncUI(); renderLines(); drawTimeline(); replan(); commit();
  toast(jzT(`第${best + 1}行に段を挿入しました（編集中：${secName(groupIdx)}。右クリックで編集・削除できます）`,
    `Section inserted at line ${best + 1} (editing: ${secName(groupIdx)}; right-click the timeline to edit or delete it)`,
    `已於第 ${best + 1} 行插入分段（正在編輯：${secName(groupIdx)}；右鍵時間軸可編輯／刪除分段）`,
    `已在第 ${best + 1} 行插入分段（正在编辑：${secName(groupIdx)}；右键时间轴可编辑/删除分段）`));
}
/* 分段の削除：4 つの選択（保留前段 / 保留后段 / 重新抽取 / 取消）。
   ボタンを押さずに外側をクリックした場合も「取消」。 */
function confirmDeleteSection(groupIdx) {
  const arr = secList();
  const sec = arr[groupIdx - 1];
  if (!sec) return;
  const back = document.createElement('div');
  back.className = 'jz-modal-back';
  const title = jzT('段の区切りを削除しますか？',
    'Delete this section divider?',
    '刪除分段標？',
    '删除分段标？');
  const sub = jzT(`「${secName(groupIdx)}」は前の段と1つにまとまります。歌詞とカットは削除されません。まとめた範囲で使うスタイルを選んでください。`,
    `${secName(groupIdx)} will merge with the previous section. Lyrics and cuts are not deleted. Choose which look the merged range should use.`,
    `${secName(groupIdx)} 將與前一段合併；歌詞與分鏡不會被刪除。請選擇合併後使用的風格。`,
    `${secName(groupIdx)} 将与前一段合并；歌词和分镜不会被删除。请选择合并后使用的风格。`);
  back.innerHTML = `<div class="jz-modal" role="dialog" aria-modal="true" aria-label="${jzT('段の区切りを削除', 'Delete section divider', '刪除分段標', '删除分段标')}">
    <div class="jz-modal-title">${title}</div>
    <div class="jz-modal-sub">${sub}</div>
    <div class="jz-modal-btns">
      <button type="button" data-act="prev">${jzT('前の段を残す', 'Earlier look', '保留前段風格', '保留前段风格')}</button>
      <button type="button" data-act="next">${jzT('後の段を残す', 'Later look', '保留後段風格', '保留后段风格')}</button>
      <button type="button" data-act="reroll">${jzT('スタイル抽選', 'Reroll look', '重新抽取風格', '重新抽取风格')}</button>
      <button type="button" data-act="cancel">${jzT('キャンセル', 'Cancel', '取消', '取消')}</button>
    </div></div>`;
  document.body.appendChild(back);
  let done = false;
  const close = () => {
    if (done) return; done = true;
    back.remove(); document.removeEventListener('keydown', onKey, true);
  };
  const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
  document.addEventListener('keydown', onKey, true);
  // 外側（吹き出しの外）を押したら取消
  back.addEventListener('pointerdown', e => { if (e.target === back) close(); });
  back.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    const act = b.dataset.act;
    if (act === 'cancel') { close(); return; }
    close();
    applyDeleteSection(groupIdx, act);
  }));
  const first = back.querySelector('button'); if (first) first.focus();
}
/* 削除の実行（prev = 前段の設定を残す / next = 後段 / reroll = 統合して再抽取） */
function applyDeleteSection(groupIdx, act) {
  const arr = secList();
  const sec = arr[groupIdx - 1]; if (!sec) return;
  const target = groupIdx - 1;                          // 統合先の段番号
  remember();
  if (act === 'next') {
    // 後段の設定を統合先へ移す
    const patch = Object.assign({}, sec.patch || {});
    if (target > 0) { const tgt = arr[target - 1]; if (tgt) tgt.patch = patch; }
    else mergePatchInto(S.project, patch);
  } else if (act === 'reroll') {
    // どちらも残さず、統合した範囲を新しく抽選し直す
    arr.splice(groupIdx - 1, 1);
    const base = J.sectionProject(S.project, target);
    const r = J.omakase(base, Math.random);
    writeLookTo(target, r);
    S.editSection = target;
    S.project.sections = arr;
    syncUI(); renderLines(); drawTimeline(); replan(); commit();
    toast(jzT('区切りを削除し、まとめた範囲を抽選し直しました', 'Divider removed; the merged range was rerolled', '已刪除分段標，合併後已重新抽取風格', '已删除分段标，合并后已重新抽取风格'));
    return;
  }
  arr.splice(groupIdx - 1, 1);                          // prev / next は標を消すだけ（統合先の設定が残る）
  S.project.sections = arr;
  if (S.editSection >= groupIdx) S.editSection = Math.max(0, S.editSection - 1);
  if (S.editSection > arr.length) S.editSection = 0;
  syncUI(); renderLines(); drawTimeline(); replan(); commit();
  toast(act === 'prev'
    ? jzT('区切りを削除しました（まとめた範囲は前の段のスタイル）', 'Divider deleted (the merged range keeps the earlier look)', '已刪除分段標，合併後保留前段風格', '已删除分段标，合并后保留前段风格')
    : jzT('区切りを削除しました（まとめた範囲は後の段のスタイル）', 'Divider deleted (the merged range keeps the later look)', '已刪除分段標，合併後保留後段風格', '已删除分段标，合并后保留后段风格'));
}

/* ---------------- 右键菜单（タイムライン） ---------------- */
/* [JZ-CUSTOM] 汎用の右键メニュー。外側クリック / Esc / ホイール / ウィンドウ外れで閉じる。
   items: [{ label, act, danger?, disabled? } | { sep: true }] */
let ctxMenuEl = null;
function ctxOutside(e) { if (ctxMenuEl && !ctxMenuEl.contains(e.target)) closeCtxMenu(); }
function ctxKey(e) { if (e.key === 'Escape') closeCtxMenu(); }
function closeCtxMenu() {
  if (ctxMenuEl) { ctxMenuEl.remove(); ctxMenuEl = null; }
  document.removeEventListener('pointerdown', ctxOutside, true);
  document.removeEventListener('keydown', ctxKey, true);
  window.removeEventListener('wheel', closeCtxMenu, true);
  window.removeEventListener('resize', closeCtxMenu);
  window.removeEventListener('blur', closeCtxMenu);
}
function openCtxMenu(x, y, items) {
  closeCtxMenu();
  const m = document.createElement('div');
  m.className = 'jz-ctx';
  m.setAttribute('role', 'menu');
  for (const it of items) {
    if (!it) continue;
    if (it.sep) { const s = document.createElement('div'); s.className = 'jz-ctx-sep'; m.appendChild(s); continue; }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'jz-ctx-item' + (it.danger ? ' danger' : '');
    b.setAttribute('role', 'menuitem');
    b.textContent = it.label;
    if (it.disabled) b.disabled = true;
    if (it.hint) b.title = it.hint;
    b.addEventListener('click', () => { if (b.disabled) return; closeCtxMenu(); it.act && it.act(); });
    m.appendChild(b);
  }
  document.body.appendChild(m);
  const r = m.getBoundingClientRect();
  m.style.left = Math.max(4, Math.min(x, innerWidth - r.width - 6)) + 'px';
  m.style.top = Math.max(4, Math.min(y, innerHeight - r.height - 6)) + 'px';
  ctxMenuEl = m;
  // 同じ操作の pointerdown で閉じないよう、次のタスクでリスナーを付ける
  setTimeout(() => {
    if (!ctxMenuEl) return;
    document.addEventListener('pointerdown', ctxOutside, true);
    document.addEventListener('keydown', ctxKey, true);
    window.addEventListener('wheel', closeCtxMenu, true);
    window.addEventListener('resize', closeCtxMenu);
    window.addEventListener('blur', closeCtxMenu);
  }, 0);
}

/* ---------------- planning ---------------- */
function audioLike() {
  const T = S.project.timing;
  if (S.audio) {
    const a = Object.assign({}, S.audio);
    if (T.bpm > 0) a.beats = J.beatGrid(T.bpm, T.beatOffset || 0, S.audio.duration);
    return a;
  }
  if (T.bpm > 0) return { beats: J.beatGrid(T.bpm, T.beatOffset || 0, 600) };
  return null;
}
/* 自動判定のとき、判定結果を言語欄の横に出す */
function langNote() {
  const el = $('langNote'); if (!el) return;
  el.textContent = (S.project.lang || 'auto') === 'auto' ? '→ ' + J.LANG_LABEL[J.resolveLang(S.project)] : '';
  if (langNote.last !== undefined && langNote.last !== J.lang) { try { renderFontRoles(); } catch (e) {} }   // font menus show the language's faces
  langNote.last = J.lang;
}
/* [JZ-CUSTOM] 間奏前の空白を検出して、まとめて間奏にするか尋ねる */
const GAP_COPY = {
  ja: { head: '間奏の前に空白があります：', q: 'まとめて間奏にしますか？（OK＝間奏にする／キャンセル＝そのまま）', line: (a, b, d) => `[${a} - ${b}] ${d} 秒` },
  en: { head: 'Gaps before interludes were found:', q: 'Turn them all into interludes? (OK = yes / Cancel = keep as is)', line: (a, b, d) => `[${a} - ${b}] ${d}s` },
  'zh-Hans': { head: '识别到以下间断：', q: '是否一键设为间奏？（确定＝设为间奏／取消＝保持原样）', line: (a, b, d) => `[${a} - ${b}] 共 ${d} 秒` },
  'zh-Hant': { head: '識別到以下間斷：', q: '是否一鍵設為間奏？（確定＝設為間奏／取消＝保持原樣）', line: (a, b, d) => `[${a} - ${b}] 共 ${d} 秒` },
};
let gapPromptSig = '';
function maybePromptGaps() {
  const gs = (S.plan && S.plan.interGaps) || [];
  if (!gs.length) { gapPromptSig = ''; return; }
  const sig = gs.map(g => g.from.toFixed(1) + '>' + g.to.toFixed(1)).join('|');
  if (sig === gapPromptSig) return;          // 同じ間隔で何度も聞かない
  gapPromptSig = sig;
  if (S.project.gapFill === false) return;   // すでに「そのまま」を選んでいる
  const t = GAP_COPY[document.documentElement.lang] || GAP_COPY.ja;
  const list = gs.map(g => t.line(J.fmtTime(g.from), J.fmtTime(g.to), (g.to - g.from).toFixed(1))).join('\n');
  if (!window.confirm(t.head + '\n' + list + '\n\n' + t.q)) {
    S.project.gapFill = false;               // 保持原样（間奏前の空白は黒いまま）
    setTimeout(() => { replan(); autosave(); }, 0);
  }
}
/* [JZ-CUSTOM] 歌詞の行が増えたとき、既存の行を先にロックしてから新しい行を足す。
   行番号がずれるので、行のテキストを見て行ごとの設定を新しい行番号へ移す。 */
let lastLyricKeys = null;
function guardLyrics() {
  const p = J.parseLyrics(S.project.lyrics || '');
  const keys = p.lines.map(l => l.interlude ? '\u0000' : l.text);
  const old = lastLyricKeys;
  lastLyricKeys = keys;
  if (!old || !S.plan || keys.length <= old.length) return;
  const map = {}; let j = 0;
  for (let i = 0; i < old.length; i++) {
    if (old[i] === '\u0000') continue;                       // 間奏行は対象外
    for (let k = j; k < keys.length; k++) if (keys[k] === old[i]) { map[i] = k; j = k + 1; break; }
  }
  const next = {};
  for (const [k, v] of Object.entries(S.project.overrides || {})) {
    const ni = map[+k]; if (ni == null) continue;
    const ln = S.plan.lines[+k];
    const o = Object.assign({}, v);
    if (ln && !ln.interlude) { o.lock = true; o.lockedSeed = ln.seed; o.lockedCuts = J.lineSnapshot(S.plan, +k) || o.lockedCuts; }
    next[ni] = o;
  }
  for (let i = 0; i < old.length; i++) {
    const ni = map[i], ln = S.plan.lines[i];
    if (ni == null || next[ni] || !ln || ln.interlude) continue;
    const snap = J.lineSnapshot(S.plan, i);
    if (snap) next[ni] = { lock: true, lockedSeed: ln.seed, lockedCuts: snap };
  }
  S.project.overrides = next;
}
/* [JZ-CUSTOM] 長い空白に「[间奏]」行を自動で挿し、行一覧から普通の行と同じように編集できるようにする。
   行が増えるので、直後の guardLyrics が既存行を自動ロックする。 */
function lrcTime(t) {
  const m = Math.floor(t / 60), s = t - m * 60;
  return '[' + String(m).padStart(2, '0') + ':' + (s < 10 ? '0' : '') + s.toFixed(2) + ']';
}
function ensureInterludeRows() {
  // [JZ-CUSTOM] 時間軸で行首/行尾をドラッグしている間は絶対に歌詞を書き換えない。
  // ドラッグ中は毎フレーム replan() が走るため、ここで挿入すると 1 フレームごとに
  // 間奏行が増え続け、guardLyrics のロック/行設定の付け替えまで連鎖して工程が壊れていた。
  if (S.tlDrag) return false;
  const ta = document.getElementById('lyrics');
  if (ta && document.activeElement === ta) return false;   // 入力中は挿入しない（カーソルを奪わない）
  const gaps = (S.plan && S.plan.fillGaps) || [];
  if (!gaps.length) return false;
  const rows = String(S.project.lyrics || '').replace(/\r/g, '').split('\n');
  let changed = false;
  // 後ろから挿入して、前の行の位置がずれないようにする
  for (const g of gaps.slice().sort((a, b) => b.start - a.start)) {
    let idx = rows.length, dup = false;
    for (let i = 0; i < rows.length; i++) {
      const m = rows[i].match(/^\[(\d+):(\d+(?:\.\d+)?)\]/);
      if (!m) continue;
      const t = +m[1] * 60 + parseFloat(m[2]);
      if (Math.abs(t - g.start) < 0.08) { dup = true; break; }   // 同じ位置に既に行があれば増やさない
      if (t > g.start + 0.05) { idx = i; break; }
    }
    if (dup) continue;
    // 空白全体を 1 行で覆う（秒数を書いておく）。4 秒の既定値のままだと、
    // 残った空白が次の replan でまた「長い空白」と判定され、行が増え続ける。
    rows.splice(idx, 0, lrcTime(g.start) + '[间奏 ' + (g.end - g.start).toFixed(2) + ']');
    changed = true;
  }
  if (changed) {
    S.project.lyrics = rows.join('\n');
    const ta2 = document.getElementById('lyrics');
    if (ta2) ta2.value = S.project.lyrics;      // 入力中でないことは上で確認済み
  }
  return changed;
}
function replan() {
  guardLyrics();
  S.plan = J.plan(S.project, audioLike());
  if (ensureInterludeRows()) {          // 空白を間奏行にしたら、行数が変わるのでロックをかけ直して再計算
    guardLyrics();
    S.plan = J.plan(S.project, audioLike());
  }
  // lines locked in older projects (seed only): take a snapshot now, so from here on they stay exactly as they are
  for (const [i, o] of Object.entries(S.project.overrides || {})) if (o && o.lock && !Array.isArray(o.lockedCuts)) { const snap = J.lineSnapshot(S.plan, +i); if (snap) o.lockedCuts = snap; }
  langNote();
  if (S.t > S.plan.duration) S.t = 0;
  refreshLoopHold();
  renderLines(); sizeViewport(); drawTimeline(); updateTimeUI();
  lastCutIdx = -2;
  if (typeof cutPick !== 'undefined' && cutPick.g) fillCutPick();
  S.need = true; autosave(); ensureFonts(); drawSwatch(); showNow();
  clearTimeout(warmTimer); warmTimer = setTimeout(warm, 450);
}
/* pre-decompose glyphs used by piece animations while the editor is idle, so playback does not hitch */
let warmTimer = 0, warmJob = 0;
function warm() {
  const job = ++warmJob;
  const cuts = S.plan.cuts.filter(c => c.enter === 'assemble' || ['explode', 'fall', 'drift'].includes(c.exit));
  const src = $('view');
  const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
  const ctx = cv.getContext('2d');
  let i = 0;
  const idle = window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(() => f(null), 40);
  const step = (deadline) => {
    if (job !== warmJob || S.exporting) return;
    do {
      const c = cuts[i++]; if (!c) break;
      const ts = [];
      if (c.enter === 'assemble') ts.push(c.start + Math.min(c.inDur * 0.3, c.dur * 0.2));
      if (c.outDur > 0) ts.push(c.end - c.outDur * 0.5);
      for (const t of ts) { try { S.renderer.frame(ctx, S.plan, t, { scale: cv.width / S.plan.W, fast: true, noHud: true, noGhost: true }); } catch (e) {} }
    } while (i < cuts.length && deadline && deadline.timeRemaining() > 10);
    if (i < cuts.length) idle(step);
  };
  idle(step);
}
let replanTimer = 0;
const replanSoon = (ms = 220) => { clearTimeout(replanTimer); replanTimer = setTimeout(replan, ms); };
let fontKey = '';
let thumbFonts = null;
async function ensureFonts() {
  const txt = S.project.lyrics + (S.project.title || '') + (S.project.artist || '') + HUD_CHARS;
  const keys = J.fontsOfPlan(S.plan);                       // only the faces this plan draws with
  const key = txt + '|' + keys.join(',') + '|' + Object.keys(J.FONTS).length + '|' + J.lang;   // the lyric language changes the faces
  if (key === fontKey) return;
  fontKey = key;
  showMsg('フォントを読み込み中…');
  try { await J.ensureFonts(txt, keys); } catch (e) {}
  showMsg(null); S.need = true; drawStyleGrid(); loadThumbFonts();
}
// style thumbnails need two glyphs of every style's display face — fetched only once the style grid is actually shown
function loadThumbFonts() {
  if (thumbFonts || !$('styleGrid').offsetParent) return;
  thumbFonts = J.ensureFonts('字面', [...new Set(J.STYLE_ORDER.map(k => J.STYLES[k].fonts.display[0]))]).then(() => drawStyleGrid()).catch(() => {});
}
function showMsg(m) { const el = $('viewMsg'); if (!m) { el.hidden = true; return; } el.textContent = m; el.hidden = false; }

/* ---------------- viewport & drawing ---------------- */
// 固定表示: on wide & tall windows the page itself doesn't scroll (see style.css html.fixed-ok)
const FIXED_MQ = window.matchMedia ? window.matchMedia('(min-width: 1181px) and (min-height: 620px)') : null;
document.documentElement.classList.add('fixed-ok');
function fixedLayout() { return !!(FIXED_MQ && FIXED_MQ.matches) && document.documentElement.classList.contains('fixed-ok'); }
function sizeViewport() {
  const vp = $('viewport'), c = $('view');
  const ar = S.plan.W / S.plan.H;
  let cssW = vp.clientWidth || 800, cssH = cssW / ar;
  // fixed workspace: the viewport gets whatever height is left under the header / above the transport and timeline
  const maxH = fixedLayout() ? Math.max(160, vp.clientHeight - 2) : Math.max(220, window.innerHeight * 0.68);
  if (cssH > maxH) { cssH = maxH; cssW = cssH * ar; }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const pw = Math.round(Math.min(S.plan.W, cssW * dpr)), ph = Math.round(pw / ar);
  if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
  c.style.width = cssW + 'px'; c.style.height = cssH + 'px';
  S.need = true;
}
// preview only: dotted outline of the centre that 中央を空ける keeps free (never in exports)
function drawCenterGuide(ctx, k) {
  const P = S.plan, z = P.zones; if (!z) return;
  const r = z[0].side === 'left' ? [z[0].w, 0, P.W - z[0].w - z[1].w, P.H] : [0, z[0].h, P.W, P.H - z[0].h - z[1].h];
  ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.setLineDash([14, 10]); ctx.lineWidth = 2 / k * 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.strokeRect(r[0] + 4, r[1] + 4, r[2] - 8, r[3] - 8);
  ctx.setLineDash([]); ctx.restore();
}
function draw() {
  const c = $('view'), ctx = c.getContext('2d');
  const t0 = performance.now();
  S.renderer.frame(ctx, S.plan, S.t, { scale: c.width / S.plan.W, fast: S.playing && S.slow });
  if (S.plan.centerFree) drawCenterGuide(ctx, c.width / S.plan.W);
  const dt = performance.now() - t0;
  S.slow = S.playing ? (dt > 30 ? true : dt < 14 ? false : S.slow) : false;
  updateTimeUI(); drawTimeline(); updateCutInfo();
}
function tick(now) {
  requestAnimationFrame(tick);
  if (S.exporting) return;
  if (S.playing) {
    // rAF timestamps can precede the moment play()/seek() stamped t0 → clamp so t never goes negative
    let t = Math.max(0, S.audio ? AP.time() : (now - S.t0) / 1000 * playRate());
    const range = activeLoopRange();
    if (t >= range.end - 1e-3) {
      if (S.loop && !S.tap) { seek(range.start); t = range.start; }
      else { pause(); t = Math.min(t, S.plan.duration - 1e-3); if (S.tap) stopTap(); }
    }
    S.t = t; S.need = true;
    followTlPlayhead();
  }
  if (S.need) { S.need = false; draw(); }
}
function updateTimeUI() {
  $('timeNow').textContent = J.fmtTime(S.t);
  $('timeDur').textContent = J.fmtTime(S.plan.duration);
  if (!S.scrubbing) $('scrub').value = String(Math.round(S.t / Math.max(0.001, S.plan.duration) * 10000));
}
// タップ同期の速さ (0.5× / 0.75×): only while tapping — the song's own time is what gets stored
const playRate = () => (S.tap && S.tap.rate > 0 ? S.tap.rate : 1);
function play() {
  TL.follow = true;                 // 再生を始めたら自動追従に戻す
  refreshLoopHold();
  if (S.audio) AP.play(S.audio.buffer, S.t, playRate());
  else S.t0 = performance.now() - S.t * 1000 / playRate();
  S.playing = true; $('btnPlay').textContent = '❚❚'; $('btnPlay').setAttribute('aria-label', '一時停止');
}
function pause() {
  S.playing = false; AP.stop();
  $('btnPlay').textContent = '▶'; $('btnPlay').setAttribute('aria-label', '再生'); S.need = true;
}
function seek(t) {
  S.t = J.clamp(t, 0, Math.max(0, S.plan.duration - 1e-3));
  if (S.audio) { if (S.playing) AP.play(S.audio.buffer, S.t, playRate()); }
  else S.t0 = performance.now() - S.t * 1000 / playRate();
  refreshLoopHold();
  S.need = true;
}

/* ---------------- timeline ---------------- */
// zoomable view: [TL.off, TL.off + D / TL.z] seconds; line starts are draggable handles in the top band
const layoutHue = k => (J.LAYOUT_ORDER.indexOf(k) * 37 + 30) % 360;
// [JZ-CUSTOM] follow: 再生中に表示範囲を自動で追いかけるか。手動で横移動/スクロールバーを動かしたら false にし、
// 再生ボタン・シークなど「自分で位置を決めた」操作で true に戻す（剪映と同じ：手動移動が自動追従より優先）。
const TL = { z: 1, off: 0, hover: -1, drag: -1, hoverEnd: -1, dragEnd: -1, hoverKey: '', follow: true };
function tlView() {
  const D = Math.max(0.001, S.plan.duration), vd = D / TL.z;
  TL.off = J.clamp(TL.off, 0, Math.max(0, D - vd));
  return { D, vd, off: TL.off };
}
// [JZ-CUSTOM] 缩放上限：最多把全曲放大到「2 秒占满整屏」
function tlMaxZ() { return Math.max(1, (S.plan && S.plan.duration ? S.plan.duration : 1) / 2); }
function tlZoom(f, tc) { tlZoomTo(TL.z * f, tc); }
// 缩放到指定倍率；tc 为锚点时间（默认播放头，Ctrl+滚轮时传指针位置）
function tlZoomTo(z, tc) {
  const { D, vd } = tlView();
  z = J.clamp(z, 1, tlMaxZ());
  const c = tc == null ? S.t : tc, frac = (c - TL.off) / vd;
  TL.z = z; TL.off = c - frac * (D / z); tlView(); syncTlZoomUI(); drawTimeline();
}
// [JZ-CUSTOM] 缩放滑杆同步：对数刻度（1..maxZ 映射到 0..1000），与剪映右上角的滑杆等价
function syncTlZoomUI() {
  const el = $('tlZoom'); if (!el) return;
  const maxZ = tlMaxZ();
  const v = maxZ <= 1.0001 ? 0 : Math.round(Math.log(TL.z) / Math.log(maxZ) * 1000);
  if (el.value !== String(v)) el.value = String(v);
}
// 指针是否落在底部横向滚动条上（只在放大后可拖）
function tlBarAt(ev) {
  if (!(TL.z > 1)) return false;
  const r = $('timeline').getBoundingClientRect();
  return ev.clientY - r.top >= r.height - 10;
}
// while playing zoomed in: redraw (which scrolls the view) once the playhead leaves the visible part
function followTlPlayhead() {
  if (!TL.follow || !(TL.z > 1) || TL.drag >= 0) return;
  const { vd, off } = tlView();
  if (S.t < off || S.t > off + vd * 0.92) drawTimeline();
}
function drawTimeline() {
  const c = $('timeline'), dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(10, Math.round(c.clientWidth * dpr)), h = Math.max(10, Math.round(c.clientHeight * dpr));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  let { D, vd, off } = tlView();
  // follow the playhead while playing (zoomed in) — 手動で動かした後は追従しない（TL.follow）
  if (TL.follow && TL.z > 1 && S.playing && TL.drag < 0 && (S.t < off || S.t > off + vd * 0.92)) { TL.off = S.t - vd * 0.1; ({ D, vd, off } = tlView()); }
  const x = c.getContext('2d'), X = t => (t - off) / vd * w, T = px => off + px / w * vd;
  x.fillStyle = '#131316'; x.fillRect(0, 0, w, h);
  if (S.audio && S.audio.peaks) {
    const pk = S.audio.peaks, n = pk.length, sd = S.audio.duration;
    x.fillStyle = '#2b2b33';
    for (let i = 0; i < w; i += 2) { const t = T(i); if (t > sd) break; if (t < 0) continue; const v = pk[Math.min(n - 1, Math.floor(t / sd * n))]; const hh = v * h * 0.8; x.fillRect(i, h * 0.6 - hh / 2, 1.5, hh); }
  }
  const beats = S.plan.beats || [];
  x.fillStyle = '#3a3a44';
  for (const b of beats) { if (b < off) continue; if (b > off + vd) break; x.fillRect(Math.round(X(b)), h - 6 * dpr, 1, 6 * dpr); }
  const top = h * 0.3, bot = h - 8 * dpr;
  const R = exportRange();
  if (R) { x.fillStyle = 'rgba(245,165,12,0.10)'; x.fillRect(X(R.t0), 0, X(R.t1) - X(R.t0), h); }
  // [JZ-CUSTOM] 時間軸に穴を描かない：各カットの表示は次のカットの開始（最後は動画の終わり）まで延ばす。
  // 実際の cut.end は変えないので、書き出しの尺やアニメーションのタイミングには影響しない。
  // 延長した部分（行と行のあいだの余白）は薄い色で塗り、実カットとの境界が分かるようにする。
  const cuts = S.plan.cuts;
  for (let ci = 0; ci < cuts.length; ci++) {
    const cut = cuts[ci];
    const shownStart = ci === 0 ? Math.min(cut.start, 0) : cut.start;                       // 先頭は 0 秒から
    const shownEnd = ci + 1 < cuts.length ? cuts[ci + 1].start : Math.max(cut.end, S.plan.duration);   // 末尾は曲の終わりまで
    const x0 = X(shownStart), x1 = X(shownEnd), xe = Math.max(x0, Math.min(X(cut.end), x1));
    if (x1 < 0 || x0 > w) continue;
    const hue = layoutHue(cut.layout);
    if (xe > x0) { x.fillStyle = `hsla(${hue},70%,58%,0.28)`; x.fillRect(x0, top, Math.max(1, xe - x0 - 1), bot - top); }
    if (x1 > xe) { x.fillStyle = `hsla(${hue},55%,50%,0.13)`; x.fillRect(xe, top, Math.max(1, x1 - xe), bot - top); }
    x.fillStyle = `hsla(${hue},80%,62%,0.95)`; x.fillRect(x0, top, Math.max(1, 2 * dpr), bot - top);
    if (xe - x0 > 34 * dpr) {
      x.fillStyle = 'rgba(236,231,225,0.85)'; x.font = `${10 * dpr}px ${getComputedStyle(document.body).getPropertyValue('--mono') || 'monospace'}`;
      x.save(); x.beginPath(); x.rect(x0, top, xe - x0 - 3, bot - top); x.clip();
      x.fillText(TL.z > 3 && cut.text ? cut.text : ((J.LAYOUTS[cut.layout] || {}).name || cut.layout), x0 + 5 * dpr, top + 13 * dpr); x.restore();
    }
  }
  x.font = `${10 * dpr}px monospace`;
  const LT = S.project.timing.lineTimes || {};
  for (const ln of S.plan.lines) {
    const lx = X(ln.start);
    if (lx < -20 * dpr || lx > w + 2) continue;
    const on = ln.index === TL.drag || ln.index === TL.hover, man = LT[ln.index] != null;
    x.fillStyle = on ? '#f5a50c' : man ? '#6fb7c8' : '#5d5a63'; x.fillRect(lx - (on ? dpr : 0), 0, on ? 2 * dpr : 1, top);
    // handle
    x.beginPath(); x.moveTo(lx - 5 * dpr, 0); x.lineTo(lx + 5 * dpr, 0); x.lineTo(lx, 7 * dpr); x.closePath(); x.fill();
    x.fillStyle = on ? '#f5a50c' : '#8e8a94'; x.fillText(String(ln.index + 1).padStart(2, '0') + (ln.interlude ? ' 間奏' : ''), lx + 4 * dpr, 17 * dpr);
  }
  // [JZ-CUSTOM] 行の終わり（歌詞の長さ）を調整するハンドル：点線＋四角。ドラッグで歌詞を伸縮できる
  for (const ln of S.plan.lines) {
    if (ln.interlude || !(ln.visEnd > ln.start + 0.15)) continue;
    const nxt = ln.index < S.plan.lines.length - 1 ? S.plan.lines[ln.index + 1].start : S.plan.duration;
    if (nxt - ln.visEnd < 0.02) continue;                    // 次の行まで伸びている行には終端ハンドルを出さない
    const xe = X(ln.visEnd);
    if (xe < -20 * dpr || xe > w + 2) continue;
    const on = ln.index === TL.dragEnd || ln.index === TL.hoverEnd;
    x.save(); x.setLineDash([3 * dpr, 3 * dpr]);
    x.strokeStyle = on ? '#ffd07a' : 'rgba(126,224,168,0.85)'; x.lineWidth = dpr;
    x.beginPath(); x.moveTo(xe, 0); x.lineTo(xe, top); x.stroke(); x.restore();
    x.fillStyle = on ? '#ffd07a' : '#7ee0a8'; x.fillRect(xe - 2.5 * dpr, 0, 5 * dpr, 4 * dpr);
  }
  // [JZ-CUSTOM] 分段の境界：縦の破線＋段番号の旗（右クリックで挿入、行リストの「第 N 段」で編集）
  J.sectionsOf(S.project).forEach((s, k) => {
    const ln = S.plan.lines[s.line]; if (!ln) return;
    const sx = X(ln.start); if (sx < -20 * dpr || sx > w + 2) return;
    x.save(); x.setLineDash([4 * dpr, 4 * dpr]); x.strokeStyle = 'rgba(126,224,168,0.9)'; x.lineWidth = 1.5 * dpr;
    x.beginPath(); x.moveTo(sx, 0); x.lineTo(sx, h - 8 * dpr); x.stroke(); x.restore();
    const label = secName(k + 1);
    x.font = `${10 * dpr}px monospace`;
    const tw = x.measureText(label).width + 8 * dpr;
    x.fillStyle = S.editSection === k + 1 ? '#7ee0a8' : 'rgba(126,224,168,0.68)';
    x.fillRect(sx + 2 * dpr, 18 * dpr, tw, 14 * dpr);
    x.fillStyle = '#10231a'; x.fillText(label, sx + 6 * dpr, 28 * dpr);
  });
  // [JZ-CUSTOM] 剪映式底部横向滚动条：放大后出现，长条可拖动来左右平移（等同 Alt+滚轮）
  if (TL.z > 1) {
    const barY = h - 7 * dpr, barH = 5 * dpr;
    x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(0, barY, w, barH);
    x.fillStyle = TL.barDrag ? '#ffd07a' : 'rgba(245,165,12,0.8)';
    x.fillRect(off / D * w, barY, Math.max(18 * dpr, vd / D * w), barH);
  }
  if (S.loop === 'line' || S.loop === 'cut') {
    const r = activeLoopRange();
    x.fillStyle = 'rgba(245,165,12,0.16)';
    x.fillRect(X(r.start), 0, Math.max(2 * dpr, X(r.end) - X(r.start)), h);
  }
  const px = X(S.t);
  x.fillStyle = '#f5a50c'; x.fillRect(Math.round(px) - dpr, 0, 2 * dpr, h);
  syncTlZoomUI();                                          // [JZ-CUSTOM] 滑杆跟随当前缩放倍率
}
function tlTime(ev) {
  const r = $('timeline').getBoundingClientRect(), { vd, off } = tlView();
  return off + J.clamp((ev.clientX - r.left) / r.width, 0, 1) * vd;
}
function timelineSeek(ev) { TL.follow = true; seek(tlTime(ev)); }   // 時間軸をクリック/ドラッグしたら追従を再開

/* [JZ-CUSTOM] 行の開始ハンドル（上段）と、行の終わり＝歌詞の長さを変えるハンドル。
   近いほうを返す（start: 行の開始 / end: 歌詞の終わり） */
function tlNear(ev) {
  const c = $('timeline'), r = c.getBoundingClientRect(), { vd, off } = tlView();
  if (ev.clientY - r.top > r.height * 0.45) return null;
  const x = ev.clientX - r.left;
  let best = null, bd = 8;
  for (const ln of S.plan.lines) {
    const ds = Math.abs((ln.start - off) / vd * r.width - x);
    if (ds < bd) { bd = ds; best = { kind: 'start', i: ln.index }; }
    if (!ln.interlude && ln.visEnd > ln.start + 0.15) {
      const nxt = ln.index < S.plan.lines.length - 1 ? S.plan.lines[ln.index + 1].start : S.plan.duration;
      if (nxt - ln.visEnd >= 0.02) {
        const de = Math.abs((ln.visEnd - off) / vd * r.width - x);
        if (de < bd) { bd = de; best = { kind: 'end', i: ln.index }; }
      }
    }
  }
  return best;
}
/* 行の終わりをドラッグ：歌詞の表示尺を ov.end に固定する（次の行の頭より先へは伸ばせない） */
function tlEndTo(i, ev) {
  const L = S.plan.lines, ln = L[i];
  if (!ln) return;
  const next = i < L.length - 1 ? L[i + 1].start : S.plan.duration;
  const t = +J.clamp(tlTime(ev), ln.start + 0.3, Math.max(ln.start + 0.3, next)).toFixed(3);
  const o = Object.assign({}, S.project.overrides[i] || {});
  o.end = t;
  S.project.overrides[i] = o;
  replan(); seek(Math.min(t, S.plan.duration));
}
function tlDragTo(i, ev) {
  let t = tlTime(ev);
  if (!ev.shiftKey && S.plan.beats && S.plan.beats.length) {       // snap to the nearest beat (Shift: free)
    let bt = null, bd = 0.12; for (const b of S.plan.beats) { const d = Math.abs(b - t); if (d < bd) { bd = d; bt = b; } if (b > t + 0.2) break; }
    if (bt != null) t = bt;
  }
  const L = S.plan.lines, lo = i > 0 ? L[i - 1].start + 0.2 : 0, hi = i < L.length - 1 ? L[i + 1].start - 0.2 : S.plan.duration - 0.2;
  t = +J.clamp(t, lo, Math.max(lo, hi)).toFixed(3);
  if (!S.project.timing.lineTimes) S.project.timing.lineTimes = {};
  // pin the neighbours too, so moving one boundary never shifts the lines after it
  L.forEach(ln => { if (S.project.timing.lineTimes[ln.index] == null) S.project.timing.lineTimes[ln.index] = +ln.start.toFixed(3); });
  S.project.timing.lineTimes[i] = t;
  replan(); seek(t + 0.001);
}

/* ---------------- keep the playing line in view (the list scrolls inside its column) ---------------- */
let listTouched = 0;
function followLine(li) {
  if (!S.playing || li < 0 || !fixedLayout()) return;
  if (performance.now() - listTouched < 2500) return;                       // the user is scrolling the list
  const el = S.lineEls[li], col = el && el.closest('.col-left');
  if (!el || !col || col.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  const tp = $('tapPanel'), pad = tp && !tp.hidden ? tp.offsetHeight + 12 : 8;   // 固定表示中のタップboxの下に隠れないように
  const r = el.getBoundingClientRect(), c = col.getBoundingClientRect();
  if (r.top >= c.top + pad && r.bottom <= c.bottom - 8) return;
  col.scrollTo({ top: col.scrollTop + (r.top - c.top) - Math.max(c.height * 0.3, pad + 24), behavior: 'smooth' });
}
function bindFollow() {
  const col = document.querySelector('.col-left'); if (!col) return;
  const touch = () => { listTouched = performance.now(); };
  col.addEventListener('wheel', touch, { passive: true }); col.addEventListener('touchmove', touch, { passive: true }); col.addEventListener('pointerdown', touch);
}

/* ---------------- cut info ---------------- */
const CHIP_GROUPS = [
  ['layout', 'l', 'レイアウト'], ['enter', 'e', '登場'], ['hold', 'h', '保持'], ['exit', 'x', '退場'],
  ['decor', '', '装飾'], ['treat', 't', '加工'], ['bg', 'b', '背景'], ['cam', 'c', 'カメラ'], ['trans', 'c', 'つなぎ'],
];
const cutPick = { g: null, line: -1, k: -1 };
// [JZ-CUSTOM] 間奏カットの「レイアウト」候補（プランナーの params.variant に対応）
const INTER_VARIANTS = { quiet: '静か', counter: '残り秒数', rings: 'リング' };
let lastCutIdx = -2;

function lyricCutK(cut) {
  if (!cut || cut.line < 0) return -1;
  // [JZ-CUSTOM] 間奏のカットもカット単位の指定（下のカット情報バー）を効かせる。
  // 間奏の行には通常カットが無いので、その行の中での間奏カットの順番を k として使う。
  const ln = S.plan.lines[cut.line];
  if (ln && ln.interlude) {
    let k = 0;
    for (const c of S.plan.cuts) { if (c.line !== cut.line) continue; if (c.index === cut.index) return k; k++; }
    return -1;
  }
  let k = 0;
  for (const c of S.plan.cuts) {
    if (c.line !== cut.line) continue;
    if (!J.LAYOUTS[c.layout] || J.LAYOUTS[c.layout].special) continue;
    if (c.index === cut.index) return k;
    k++;
  }
  return -1;
}
function cutQuietSlot(line, k) {
  const o = (S.project.overrides || {})[line] || {};
  return (o.cutQuiet && (o.cutQuiet[k] || o.cutQuiet[String(k)])) || {};
}
function markCutQuiet(i, k, groups, on) {
  if (i == null || i < 0 || k == null || k < 0) return;
  const cur = Object.assign({}, S.project.overrides[i] || {});
  const cutQuiet = Object.assign({}, cur.cutQuiet || {});
  const q = Object.assign({}, cutQuiet[k] || cutQuiet[String(k)] || {});
  delete cutQuiet[String(k)];
  groups.forEach(g => { if (on) q[g] = true; else delete q[g]; });
  if (Object.keys(q).length) cutQuiet[k] = q; else delete cutQuiet[k];
  if (Object.keys(cutQuiet).length) cur.cutQuiet = cutQuiet; else delete cur.cutQuiet;
  if (Object.keys(cur).length) S.project.overrides[i] = cur; else delete S.project.overrides[i];
}
function cutTechSlot(line, k) {
  const o = (S.project.overrides || {})[line] || {};
  const t = (o.cutTech && (o.cutTech[k] || o.cutTech[String(k)])) || {};
  const lay = o.cutLayouts && (o.cutLayouts[k] || o.cutLayouts[String(k)]);
  return lay && t.layout == null ? Object.assign({ layout: lay }, t) : t;
}
function cutGroupVal(cut, g) {
  // [JZ-CUSTOM] 間奏の「レイアウト」は画面の内容（静か/残り秒数/リング）を指す
  if (g === 'layout' && cut.layout === 'interlude') return (cut.params && cut.params.variant) || 'quiet';
  if (g === 'layout') return cut.layout || '';
  if (g === 'enter') return cut.enter || '';
  if (g === 'hold') return cut.hold || '';
  if (g === 'exit') return cut.exit || '';
  if (g === 'treat') return cut.treat || 'none';
  if (g === 'bg') return cut.bg || 'none';
  if (g === 'cam') return cut.cam || 'push';
  if (g === 'trans') return cut.trans || '';
  if (g === 'decor') return (cut.decor && cut.decor[0] && cut.decor[0].id) || '';
  return '';
}
function groupName(g, k) {
  if (!k) return 'なし';
  if (g === 'layout' && INTER_VARIANTS[k]) return INTER_VARIANTS[k];   // 間奏の画面
  const tbl = J.registry(g);
  return (tbl && tbl[k] && tbl[k].name) || k;
}
function pickEnabledTech(g, opts) {
  opts = opts || {};
  const tbl = J.registry(g) || {};
  // [JZ-CUSTOM] その行が属する段の設定で候補を絞る
  const P = opts.li != null ? J.sectionProject(S.project, J.sectionIndexAt(S.project, opts.li)) : editProj();
  const en = (P.enabled || {})[g] || {};
  let keys = J.order(g).filter(key => {
    const def = tbl[key];
    if (!def || def.special) return false;
    if (en[key] === false) return false;
    return !J.randomOk || J.randomOk(P, g, key);
  });
  if (!keys.length) keys = J.order(g).filter(key => tbl[key] && !tbl[key].special && en[key] !== false);
  if (g === 'layout' && opts.n != null) {
    const fit = keys.filter(key => !J.LAYOUTS[key].fits || J.LAYOUTS[key].fits(opts.n));
    if (fit.length) keys = fit;
  }
  if (opts.allowNone && !keys.includes('none')) keys = ['none'].concat(keys);
  if (opts.avoid && keys.length > 1) keys = keys.filter(key => key !== opts.avoid);
  if (!keys.length) return '';
  return keys[(Math.random() * keys.length) | 0];
}
function rerollCurrentCut(kind) {
  if (S.exporting || S.tap) return;
  const cut = J.cutAt(S.plan, S.t);
  const k = lyricCutK(cut);
  if (!cut || k < 0) { toast('この位置のカットは抽選できません'); return; }
  remember();
  const n = [...String(cut.text || '').replace(/\s+/g, '')].length;
  const t0 = S.t;
  // [JZ-CUSTOM] 間奏カットは「画面の内容」を別のものに切り替える（通常レイアウトは文字が無いので使わない）
  if (cut.layout === 'interlude') {
    const vs = Object.keys(INTER_VARIANTS).filter(v => v !== cutGroupVal(cut, 'layout'));
    setCutTech(cut.line, k, 'layout', vs[(Math.random() * vs.length) | 0]);
    closeCutPick(); replan(); autoLockLine(cut.line); commit(); seek(t0);
    toast('間奏をシャッフル');
    return;
  }
  const groups = kind === 'omakase'
    ? CHIP_GROUPS.map(x => x[0])
    : ['layout', 'enter', 'hold', 'exit', 'cam', 'trans'];
  groups.forEach(g => {
    const allowNone = g === 'decor' || g === 'trans';
    const key = pickEnabledTech(g, { li: cut.line, avoid: kind === 'omakase' ? cutGroupVal(cut, g) : null, allowNone, n });
    if (key) setCutTech(cut.line, k, g, key);
  });
  markCutQuiet(cut.line, k, groups, true);
  closeCutPick();
  replan();
  autoLockLine(cut.line);
  commit();
  seek(t0);
  toast(kind === 'omakase' ? 'このカットをおまかせ' : 'このカットをシャッフル');
}
function updateCutInfo() {
  const cut = J.cutAt(S.plan, S.t);
  const idx = cut ? cut.index : -1;
  const li = cut ? cut.line : -1;
  if (li !== S.curLine) { S.lineEls.forEach((el, i) => el.classList.toggle('cur', i === li)); S.curLine = li; followLine(li); }
  if (idx === lastCutIdx) return;
  lastCutIdx = idx;
  // the cut playing now is marked in the line list
  document.querySelectorAll('.cut-lay.playing').forEach(x => x.classList.remove('playing'));
  if (cut && S.lineEls[li]) { const kk = lyricCutK(cut), cs = kk >= 0 && S.lineEls[li].querySelector(`.cut-lay[data-k="${kk}"]`); if (cs) cs.classList.add('playing'); }
  const el = $('cutInfo');
  if (!cut) { el.innerHTML = '<span class="hint">この位置にカットはありません</span>'; closeCutPick(); return; }
  if (S.mode !== 'pro') {          // かんたん／スマホは本家と同じ静的なチップ表示
    closeCutPick();
    const chip = (cls, k, v) => `<span class="chip ${cls}"><b>${k}</b>${v}</span>`;
    const n = (tbl, k) => (tbl[k] ? tbl[k].name : k);
    el.innerHTML = [
      `<span class="chip mono">#${String(cut.index + 1).padStart(2, '0')}</span>`,
      chip('l', 'レイアウト', n(J.LAYOUTS, cut.layout)), chip('e', '登場', n(J.ENTER, cut.enter)), chip('h', '保持', n(J.HOLD, cut.hold)), chip('x', '退場', n(J.EXIT, cut.exit)),
      cut.decor && cut.decor.length ? chip('', '装飾', cut.decor.map(d => n(J.DECOR, d.id)).join('・')) : '',
      cut.treat && cut.treat !== 'none' ? chip('t', '加工', n(J.TREAT, cut.treat)) : '',
      cut.bg && cut.bg !== 'none' ? chip('b', '背景', n(J.BG, cut.bg)) : '',
      cut.cam && cut.cam !== 'push' ? chip('c', 'カメラ', n(J.CAMERA, cut.cam)) : '',
      cut.trans ? chip('c', 'つなぎ', n(J.TRANS, cut.trans)) : '',
    ].join('');
    return;
  }
  const k = lyricCutK(cut);
  const slot = k >= 0 ? cutTechSlot(cut.line, k) : {};
  const quiet = k >= 0 ? cutQuietSlot(cut.line, k) : {};
  const bits = [`<span class="chip mono">#${String(cut.index + 1).padStart(2, '0')}</span>`];
  CHIP_GROUPS.forEach(([g, cls, label]) => {
    const forced = slot[g] != null && slot[g] !== '' && !quiet[g];
    const noEdit = k < 0 || (g === 'trans' && cut.layout === 'interlude');   // 間奏はカット間のつなぎを使わない
    bits.push(`<button type="button" class="chip ${cls}${forced ? ' is-forced' : ''}" data-g="${g}" aria-pressed="${cutPick.g === g ? 'true' : 'false'}" ${noEdit ? 'disabled' : ''}><b>${label}</b>${escapeHtml(groupName(g, cutGroupVal(cut, g)))}</button>`);
  });
  const zhRoll = jzLang() === 'zh-Hans';   // 简中版的随机按钮命名（试用）
  bits.push(`<button type="button" class="ghost small cut-roll" data-roll="shuffle" ${k < 0 ? 'disabled' : ''} title="${zhRoll ? '重抽这个分镜：只重抽这个镜头的布局与动作' : 'このカットだけ構成を再抽選'}">${zhRoll ? '重抽这个分镜' : 'シャッフル'}</button>`);
  bits.push(`<button type="button" class="ghost small cut-roll accent" data-roll="omakase" ${k < 0 ? 'disabled' : ''} title="${zhRoll ? '随机这个分镜：把这个镜头的整套外观随机化' : 'このカットだけ手法をランダムに'}">${zhRoll ? '随机这个分镜' : 'おまかせ'}</button>`);
  el.innerHTML = bits.join('');
  if (k >= 0) {
    el.querySelectorAll('button.chip[data-g]').forEach(b => b.addEventListener('click', () => toggleCutPick(b.dataset.g, cut, k)));
    el.querySelectorAll('button.cut-roll').forEach(b => b.addEventListener('click', () => rerollCurrentCut(b.dataset.roll)));
  }
  followCutPick(cut, k);
}
function followCutPick(cut, k) {
  if (S.mode !== 'pro' || !cutPick.g) return;
  const p = $('cutPick');
  if (!cut || k < 0) {
    cutPick.g = null; cutPick.line = -1; cutPick.k = -1;
    if (p) p.hidden = true;
    return;
  }
  cutPick.line = cut.line;
  cutPick.k = k;
  if (p) p.hidden = false;
  fillCutPick();
}
function closeCutPick() {
  cutPick.g = null; cutPick.line = -1; cutPick.k = -1;
  const p = $('cutPick'); if (p) p.hidden = true;
  lastCutIdx = -2;
}
function toggleCutPick(g, cut, k) {
  if (S.mode !== 'pro') return;
  if (cutPick.g === g && cutPick.line === cut.line && cutPick.k === k) { closeCutPick(); updateCutInfo(); return; }
  cutPick.g = g; cutPick.line = cut.line; cutPick.k = k;
  $('cutPick').hidden = false;
  fillCutPick();
  lastCutIdx = -2; updateCutInfo();
}
function fillCutPick() {
  const g = cutPick.g, grid = $('cutPickGrid');
  if (!g || !grid) return;
  const meta = CHIP_GROUPS.find(x => x[0] === g);
  const cut = J.cutAt(S.plan, S.t);
  $('cutPickTitle').textContent = (meta ? meta[2] : g) + (cut ? ' · #' + String(cut.index + 1).padStart(2, '0') : '');
  const cur = cut ? cutGroupVal(cut, g) : '';
  const forced = cutTechSlot(cutPick.line, cutPick.k)[g];
  const onKey = forced || cur;
  grid.innerHTML = '';
  if (g === 'decor' || g === 'trans') {
    const none = document.createElement('button');
    none.type = 'button';
    none.className = 'tcard' + (forced === 'none' ? ' is-on' : '');
    none.innerHTML = '<span class="tcard-name" style="padding:16px 6px"><span>なし</span></span>';
    none.addEventListener('click', () => { setCutTech(cutPick.line, cutPick.k, g, 'none'); replan(); autoLockLine(cutPick.line); });
    grid.appendChild(none);
  }
  const [W, H] = J.designSize(S.project.aspect || '16:9');
  const th = 80, tw = Math.max(72, Math.round(th * W / H));
  // [JZ-CUSTOM] 間奏カットの「レイアウト」は通常レイアウトではなく 静か/残り秒数/リング を出す
  if (g === 'layout' && cut && cut.layout === 'interlude') {
    Object.keys(INTER_VARIANTS).forEach(key => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tcard' + (key === onKey ? ' is-on' : '');
      b.innerHTML = `<span class="tcard-name" style="padding:16px 6px"><span>${INTER_VARIANTS[key]}</span></span>`;
      b.addEventListener('click', () => { setCutTech(cutPick.line, cutPick.k, 'layout', key); replan(); autoLockLine(cutPick.line); fillCutPick(); });
      grid.appendChild(b);
    });
    return;
  }
  const items = J.order(g).filter(key => J.registry(g)[key] && !J.registry(g)[key].special);
  items.forEach(key => {
    const def = J.registry(g)[key];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tcard' + (key === onKey ? ' is-on' : '');
    b.title = key;
    b.innerHTML = `<canvas width="${tw}" height="${th}" data-g="${g}" data-k="${key}"></canvas><span class="tcard-name"><span>${escapeHtml(def.name)}</span>${setBadges(def)}</span>`;
    b.addEventListener('click', () => {
      setCutTech(cutPick.line, cutPick.k, g, key);
      replan();
      autoLockLine(cutPick.line);
    });
    grid.appendChild(b);
  });
  queueThumbs(grid);
}

/* ---------------- line list ---------------- */
/* [JZ-CUSTOM] 行の中の「通常カット」（間奏などの特殊レイアウトを除く）を順番に返す */
function lineShotCuts(i) {
  return S.plan ? S.plan.cuts.filter(c => c.line === i && J.LAYOUTS[c.layout] && !J.LAYOUTS[c.layout].special) : [];
}
/* [JZ-CUSTOM] 行を構成するカット（間奏の行も含む。間奏は特殊レイアウトだけを持つ） */
function rowCuts(i) {
  if (!S.plan) return [];
  const ln = S.plan.lines[i];
  return S.plan.cuts.filter(c => c.line === i && (ln && ln.interlude ? true : (J.LAYOUTS[c.layout] && !J.LAYOUTS[c.layout].special)));
}
/* カット番号をキーにした設定（cutLayouts / cutQuiet / cutTech）を、増減後の番号へ付け替える */
function shiftCutIndexed(obj, fn) {
  if (!obj || typeof obj !== 'object') return undefined;
  const out = {};
  let any = false;
  for (const [kk, v] of Object.entries(obj)) {
    if (!/^\d+$/.test(kk)) continue;
    const nj = fn(+kk);
    if (nj == null) continue;
    out[nj] = v; any = true;
  }
  return any ? out : undefined;
}
/* [JZ-CUSTOM] ロック中でも手動の増減を優先する。ロックは再抽選よけなので、
   スナップショット（lockedCuts）のカット一覧も同じ形にそろえて、増減がすぐ反映されるようにする */
function spliceCutSnapshot(list, at, remove) {
  if (!Array.isArray(list) || !list.length) return undefined;
  const out = list.map(c => Object.assign({}, c));
  if (remove >= 0) { out.splice(Math.min(remove, out.length - 1), 1); return out; }
  const src = out[Math.min(at - 1, out.length - 1)];
  out.splice(Math.min(at, out.length), 0, Object.assign({}, src));
  return out;
}
/* ➕: このカットの後ろに1つ足す。行の長さは変えず、このカットより後ろの時間だけを配り直す */
function insertCutAfter(i, k) {
  if (S.exporting) return;
  const cuts = rowCuts(i), n = cuts.length, ln = S.plan.lines[i];
  if (!n || !ln) return;
  if (n >= 12) { toast('カットは12個までです'); return; }
  const o = S.project.overrides[i] || {};
  // 前のカット（末尾以外なら、このカットの終わりまで）の境目を固定する
  const ct = {};
  const pinTo = k === n - 1 ? k : k + 1;
  for (let j = 1; j <= pinTo; j++) if (cuts[j]) ct[j] = +(cuts[j].start - ln.start).toFixed(3);
  const shift = obj => shiftCutIndexed(obj, j => (j >= k + 1 ? j + 1 : j));
  remember();
  const patch = { cuts: n + 1, single: undefined, cutTime: ct,
    cutLayouts: shift(o.cutLayouts), cutQuiet: shift(o.cutQuiet), cutTech: shift(o.cutTech) };
  const lc = spliceCutSnapshot(o.lockedCuts, k + 1, -1);
  if (lc) patch.lockedCuts = lc;
  setOv(i, patch);
  replan(); autoLockLine(i); commit(); seek(cuts[k].start + 0.001);
}
/* 🗑: このカットを消す。行の長さは変えず後ろを詰める（最後の1つなら前のカットが吸収） */
function deleteCutAt(i, k) {
  if (S.exporting) return;
  const cuts = rowCuts(i), n = cuts.length, ln = S.plan.lines[i];
  if (!n || !ln) return;
  if (n <= 1) { toast('この行はカットが1つだけなので削除できません'); return; }
  const o = S.project.overrides[i] || {};
  const ct = {};
  for (let j = 1; j <= Math.min(k, n - 2); j++) if (cuts[j]) ct[j] = +(cuts[j].start - ln.start).toFixed(3);
  const shift = obj => shiftCutIndexed(obj, j => (j === k ? null : (j > k ? j - 1 : j)));
  remember();
  const patch = { cuts: n - 1, single: undefined, cutTime: Object.keys(ct).length ? ct : undefined,
    cutLayouts: shift(o.cutLayouts), cutQuiet: shift(o.cutQuiet), cutTech: shift(o.cutTech) };
  const lc = spliceCutSnapshot(o.lockedCuts, 0, k);
  if (lc) { if (lc.length === 1) lc[0].utext = ln.text; patch.lockedCuts = lc; }   // 1カットに戻したら行全体の歌詞を見せる
  setOv(i, patch);
  replan(); autoLockLine(i); commit(); seek(Math.max(ln.start, cuts[k].start - 0.001));
}
function renderLines() {
  const ol = $('lineList'); ol.innerHTML = ''; S.lineEls = []; S.curLine = -2;
  drawLockBar();
  const ov = S.project.overrides, R = exportRangeLines();
  const layoutNames = '<option value="">自動</option>' + J.LAYOUT_ORDER.map(k => `<option value="${k}">${J.LAYOUTS[k].name}</option>`).join('');
  const layoutOpts = '<option value="">レイアウト：自動</option>' + J.LAYOUT_ORDER.map(k => `<option value="${k}">レイアウト：${J.LAYOUTS[k].name}</option>`).join('');
  // layout menus hold only their current choice until they are used: a long song has hundreds of them
  // (with ~180 options each, building them all made every replan slow)
  // [JZ-CUSTOM] 行の指定（.lay）は「レイアウト：」付き、カットごとの指定は名前だけ
  const lazyLay = (sel, v, opts = layoutOpts, pre = 'レイアウト：') => {
    sel.innerHTML = `<option value="">${pre}自動</option>` + (v && J.LAYOUTS[v] ? `<option value="${v}">${pre}${J.LAYOUTS[v].name}</option>` : '');
    sel.value = v || '';
    const fill = () => { if (sel.dataset.full) return; const cur = sel.value; sel.innerHTML = opts; sel.value = cur; sel.dataset.full = '1'; };
    for (const ev of ['pointerdown', 'mousedown', 'focus', 'keydown', 'touchstart']) sel.addEventListener(ev, fill, { capture: true, passive: true });
  };
  const cutOpts = '<option value="">カット 自動</option>' + [1, 2, 3, 4, 5, 6].map(n => `<option value="${n}">カット ${n}</option>`).join('');
  const secStart = new Map();                       // [JZ-CUSTOM] 分段の開始行 → 段番号
  J.sectionsOf(S.project).forEach((s, k) => secStart.set(s.line, k + 1));
  S.plan.lines.forEach((ln, i) => {
    if (secStart.has(i)) appendSectionSep(ol, secStart.get(i), i);
    const o = ov[i] || {};
    const li = document.createElement('li'); li.className = 'ln' + (ln.interlude ? ' is-inter' : '') + (R && i >= R.from && i <= R.to ? ' in-range' : '');
    const manual = S.project.timing.lineTimes && S.project.timing.lineTimes[i] != null;
    const label = ln.interlude ? `〔間奏${ln.secs ? ' ' + ln.secs + '秒' : ''}〕` : ln.text;
    // [JZ-CUSTOM] 歌詞の行は「歌詞（見出し）→ 1カット1行（開始時刻＋レイアウト＋➕🗑）」で並べる。
    // 行の開始時刻は最初のカットの行に置く（＝最初のカットの開始時刻でもある）。間奏の行は従来どおり。
    const timeHtml = `<input class="time mono" type="number" step="0.01" min="0" value="${ln.start.toFixed(2)}" title="開始（秒）${manual ? '・手動' : '・自動'}" aria-label="${i + 1}行目の開始秒" style="${manual ? 'border-color:var(--cyan)' : ''}">`;
    li.innerHTML = `<span class="no">${String(i + 1).padStart(2, '0')}</span>
      <span class="txt full" title="${escapeHtml(label)}">${escapeHtml(label)}</span>
      <div class="meta"><span class="cuts"></span>
      <span class="tools">
        <select class="ncut" aria-label="${i + 1}行目のカット数">${cutOpts}</select>
        ${ln.interlude
          ? `<select class="lay pro-only" title="間奏の画面" aria-label="${i + 1}行目（間奏）の画面"><option value="">レイアウト：自動</option><option value="quiet">レイアウト：静か</option><option value="counter">レイアウト：残り秒数</option><option value="rings">レイアウト：リング</option></select>`
          : `<select class="lay pro-only" aria-label="レイアウト指定"></select>`}
        <span class="toolrest">
        <button class="icon ghost edit" title="この行の歌詞を直す" aria-label="${i + 1}行目の歌詞を直す">${ICON.pen}</button>
        <button class="icon ghost tapfrom" title="この行からタップで同期し直す" aria-label="${i + 1}行目からタップ">${ICON.tap}</button>
        <button class="icon ghost rng" title="書き出す範囲にする（Shift+クリックで範囲を広げる）" aria-pressed="${R && i >= R.from && i <= R.to ? 'true' : 'false'}" aria-label="${i + 1}行目を書き出す範囲に">${ICON.range}</button>
        <button class="icon ghost dice" title="この行を再抽選（再生位置の行は D キー）">${ICON.dice}</button>
        <button class="icon ghost lock" title="この行の構成をロック（再生位置の行は L キー）" aria-pressed="${o.lock ? 'true' : 'false'}">${ICON.lock}</button>
        </span>
      </span></div>`;
    const q = sel => li.querySelector(sel);
    if (q('.lay') && !ln.interlude) lazyLay(q('.lay'), o.layout || '');
    if (q('.lay') && ln.interlude) q('.lay').value = o.variant || '';
    if (q('.ncut')) {
      q('.ncut').value = o.cuts ? String(o.cuts) : '';
      // [JZ-CUSTOM] 「自動」のままでも、実際に決まったカット数が分かるようにする
      const shown = rowCuts(i).length;
      if (!o.cuts && shown && q('.ncut').options[0]) q('.ncut').options[0].textContent = `カット 自動（${shown}）`;
    }
    const bindLineStart = inp => inp.addEventListener('change', e => {
      const v = parseFloat(e.target.value);
      if (!S.project.timing.lineTimes) S.project.timing.lineTimes = {};
      if (isFinite(v)) {
        // keep the order: a typed time stays between the fixed times (typed or LRC) of the lines around it
        const lt = S.project.timing.lineTimes, L = S.plan.lines;
        const fix = j => (lt[j] != null && isFinite(+lt[j])) ? +lt[j] : (L[j] && L[j].lrc != null ? L[j].lrc : null);
        let lo = 0, hi = Infinity;
        for (let j = i - 1; j >= 0; j--) { const f = fix(j); if (f != null) { lo = f + 0.05; break; } }
        for (let j = i + 1; j < L.length; j++) { const f = fix(j); if (f != null) { hi = f - 0.05; break; } }
        let w = Math.max(0, v);
        if (hi >= lo && (w < lo || w > hi)) { w = J.clamp(w, lo, hi); toast(`前後の行と順番が入れ替わらないよう ${w.toFixed(2)} 秒にしました`); }
        lt[i] = +w.toFixed(3);
      } else delete S.project.timing.lineTimes[i];
      replan();
      autoLockLine(i); commit();
    });
    // [JZ-CUSTOM] 行のどこかをクリックしたら、その行の頭へ移動して行ループにする（直したあとすぐ確認できる）
    li.addEventListener('click', e => {
      if (S.exporting || e.target.closest('button, select, input, textarea, a')) return;
      // [JZ-CUSTOM] 第8条：その行が属する段へ「正在编辑」を合わせる（行リストは作り直さず、行ループも途切れさせない）
      focusRowSection(i);
      // [JZ-CUSTOM] 一時的な行ループ。元のモードを覚えておき、行以外をクリックしたら戻す
      if (S.loop !== 'line' && S.loopBefore == null) S.loopBefore = S.loop;
      S.loop = 'line';
      seek(ln.start + 0.001);
      syncLoopBtn();
      S.need = true;
    });
    q('.txt').addEventListener('dblclick', () => editLine(li, ln));
    q('.edit').addEventListener('click', () => editLine(li, ln));
    if (q('.lay')) q('.lay').addEventListener('change', e => {
      remember();
      if (ln.interlude) setOv(i, { variant: e.target.value || undefined });   // 間奏は「画面の内容」だけを切り替える
      else setOv(i, { layout: e.target.value || undefined });
      replan(); autoLockLine(i); commit();
    });
    if (q('.ncut')) q('.ncut').addEventListener('change', e => { remember(); setOv(i, { cuts: +e.target.value || undefined, single: undefined }); replan(); autoLockLine(i); commit(); seek(ln.start + 0.001); });
    q('.tapfrom').addEventListener('click', () => startTap(i));
    q('.rng').addEventListener('click', e => setExportRange(i, e.shiftKey));
    if (q('.dice')) q('.dice').addEventListener('click', () => rerollLine(i));
    if (q('.lock')) q('.lock').addEventListener('click', () => toggleLineLock(i));
    const cutsEl = q('.cuts');
    const shotCuts = rowCuts(i);
    shotCuts.forEach((c, k) => {
      // [JZ-CUSTOM] 1カット = 1行: 開始時刻 / レイアウト / ➕（この後ろに1つ足す）/ 🗑（この1つを消す）
      const forced = o.cutLayouts && o.cutLayouts[k];
      const row = document.createElement('div');
      row.className = 'cut-row';
      let tIn = null;
      if (k === 0) {
        row.insertAdjacentHTML('beforeend', timeHtml);
        tIn = row.querySelector('.time');
        bindLineStart(tIn);
      } else {
        tIn = document.createElement('input');
        const own = o.cutTime && o.cutTime[k] != null;
        tIn.type = 'number'; tIn.step = '0.01'; tIn.min = '0'; tIn.className = 'cut-time pro-only mono' + (own ? ' is-forced' : '');
        tIn.value = c.start.toFixed(2); tIn.title = own ? 'このカットの開始時刻（手動）。空にすると自動に戻ります' : 'このカットの開始時刻（自動）。数値を入れると固定します';
        tIn.setAttribute('aria-label', `${i + 1}行目 カット${k + 1}の開始時刻`);
        tIn.addEventListener('change', e => {
          const v = parseFloat(e.target.value);
          const ct = Object.assign({}, (S.project.overrides[i] || {}).cutTime || {});
          if (isFinite(v) && e.target.value !== '') ct[k] = +Math.max(0, v - ln.start).toFixed(3); else delete ct[k];
          setOv(i, { cutTime: Object.keys(ct).length ? ct : undefined }); replan(); autoLockLine(i); commit(); seek(Math.max(0, (isFinite(v) ? v : c.start)) + 0.001);
        });
        row.appendChild(tIn);
      }
      const sel = document.createElement('select');
      if (ln.interlude) {
        // [JZ-CUSTOM] 間奏も通常の行と同じく、1カットずつ画面（静か／残り秒数／リング）を選べる
        const forcedV = o.cutTech && o.cutTech[k] && o.cutTech[k].layout;
        sel.className = 'cut-lay pro-only' + (forcedV ? ' is-forced' : '');
        sel.innerHTML = '<option value="quiet">静か</option><option value="counter">残り秒数</option><option value="rings">リング</option>';
        sel.value = forcedV || (c.params && c.params.variant) || o.variant || 'quiet';
        sel.title = '間奏の画面';
        sel.setAttribute('aria-label', '間奏の画面');
        sel.addEventListener('pointerdown', () => seek(c.start + Math.min(c.dur * 0.5, 0.2)));
        sel.addEventListener('change', e => { setCutTech(i, k, 'layout', e.target.value); replan(); autoLockLine(i); seek(c.start + Math.min(c.dur * 0.5, 0.2)); });
        sel.dataset.k = String(k);
      } else {
        sel.className = 'cut-lay pro-only' + (forced ? ' is-forced' : '');
        lazyLay(sel, forced || c.layout, layoutNames, '');
        sel.title = `${c.text}｜${J.ENTER[c.enter].name} → ${J.EXIT[c.exit].name}`;
        sel.setAttribute('aria-label', `${i + 1}行目 カット${k + 1}のレイアウト`);
        sel.style.borderColor = `hsla(${layoutHue(c.layout)},70%,58%,0.7)`;
        sel.addEventListener('pointerdown', () => seek(c.start + Math.min(c.dur * 0.5, c.inDur + 0.05)));
        sel.addEventListener('change', e => { setCutLayout(i, k, e.target.value); replan(); autoLockLine(i); seek(c.start + Math.min(c.dur * 0.5, c.inDur + 0.05)); });
        sel.dataset.k = String(k);
      }
      row.appendChild(sel);
      const add = document.createElement('button');
      add.type = 'button'; add.className = 'icon ghost cutadd pro-only';
      add.title = 'このカットの後にカットを足す（行の長さは変わりません）';
      add.setAttribute('aria-label', `${i + 1}行目 カット${k + 1}の後にカットを足す`);
      add.textContent = '+';
      add.disabled = shotCuts.length >= 12;
      add.addEventListener('click', () => insertCutAfter(i, k));
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'icon ghost cutdel pro-only';
      del.title = 'このカットを削除（行の長さは変わりません）';
      del.setAttribute('aria-label', `${i + 1}行目 カット${k + 1}を削除`);
      del.innerHTML = ICON.trash;
      del.disabled = shotCuts.length <= 1;
      del.addEventListener('click', () => deleteCutAt(i, k));
      row.append(add, del);
      cutsEl.appendChild(row);
    });
    // スマホ: a row is one line of text; tapping it opens its tools (and jumps there)
    if (S.openLine === i) li.classList.add('open');
    li.addEventListener('click', e => {
      if (S.mode !== 'mobile' || e.target.closest('button, select, input, .cuts')) return;
      const was = li.classList.contains('open');
      S.lineEls.forEach(x => x.classList.remove('open'));
      if (!was) { li.classList.add('open'); S.openLine = i; } else S.openLine = -1;
    });
    ol.appendChild(li); S.lineEls.push(li);
  });
  $('linesInfo').textContent = `${S.plan.lines.length}行 / ${S.plan.cuts.length}カット`;
  syncRangeUI();
}

/* ---------------- 行から歌詞を直す ---------------- */
// the lyrics text is the source: a plan line knows the row it came from (ln.src); LRC time tags on that row are kept
const LRC_PREFIX = /^\s*(?:\[\d+:\d+(?:[.:]\d+)?\])*/;
function editLine(li, ln) {
  if (ln.src == null || li.querySelector('.txt-edit')) return;
  const rows = S.project.lyrics.replace(/\r/g, '').split('\n'), row = rows[ln.src] || '';
  const pre = (row.match(LRC_PREFIX) || [''])[0], body = row.slice(pre.length).trim();
  const txt = li.querySelector('.txt'), inp = document.createElement('input');
  inp.type = 'text'; inp.className = 'txt-edit' + (ln.interlude ? '' : ' full'); inp.value = body; inp.setAttribute('aria-label', `${ln.index + 1}行目の歌詞`);
  inp.title = '記法（/ 区切り・*強調*・行末の ! ・| 注釈・[間奏 8]）もそのまま使えます。Enter で確定、Esc で取り消し';
  txt.replaceWith(inp); inp.focus(); inp.select();
  let done = false;
  const finish = ok => {
    if (done) return; done = true;
    const v = inp.value.trim();
    if (ok && v && v !== body) {
      rows[ln.src] = pre + v;
      S.project.lyrics = rows.join('\n'); $('lyrics').value = S.project.lyrics;
      replan(); flushSave(); toast(`${ln.index + 1}行目の歌詞を直しました`);
    } else renderLines();
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); finish(false); } });
  inp.addEventListener('blur', () => finish(true));
}

/* ---------------- 歌詞・タイミングの取り消し（Ctrl+Z） ---------------- */
// separate from the ◀ ▶ history of looks: lyric edits, dragged / typed / tapped line times
/* ---------------- 元に戻す / やり直し（操作ツリー） ----------------
   [JZ-CUSTOM] すべての操作を「状態ノード」として記録する。
   ノード＝その時点のプロジェクト全体（歌詞・時刻・行ごとの設定・テーマ・色・効果など）。
   新しい操作は今いるノードの子になるので、途中で別の操作をしても根まで戻れる。
   取り消し＝親ノードへ、やり直し＝直前にいた子ノードへ。200 段・400 ノードまで（メモリ内だけ）。 */
const ED = { nodes: {}, root: null, cur: null, seq: 0, count: 0, pending: '', applying: false };
const ED_DEPTH = 200, ED_NODES = 400;
const edState = () => JSON.stringify(S.project);
function edInit() {
  const s = edState();
  const n = { id: 0, state: s, parent: null, children: [], last: null, depth: 0, seq: 0 };
  ED.nodes = { 0: n }; ED.root = n; ED.cur = n; ED.seq = 0; ED.count = 1; ED.pending = s;
  updateEditBtns();
}
/* 到達できないノードを捨て、総数を上限に収める（古い葉から） */
function edTrim() {
  const keep = {}; const stack = [ED.root];
  while (stack.length) { const x = stack.pop(); if (!x || keep[x.id]) continue; keep[x.id] = x; for (const id of x.children) stack.push(ED.nodes[id]); }
  const list = Object.values(keep).sort((a, b) => a.seq - b.seq);
  while (list.length > ED_NODES) {
    const i = list.findIndex(x => !x.children.length && x !== ED.cur);
    if (i < 0) break;
    const [x] = list.splice(i, 1); delete keep[x.id];
    if (x.parent) { x.parent.children = x.parent.children.filter(id => id !== x.id); if (x.parent.last === x) x.parent.last = null; }
  }
  ED.nodes = keep; ED.count = list.length;
}
/* 今の状態を子ノードとして記録する（同じ状態の子があればそれを再利用） */
function edAddChild(parent, state) {
  const hit = parent.children.map(id => ED.nodes[id]).find(c => c && c.state === state);
  if (hit) { ED.cur = hit; parent.last = hit; ED.pending = state; updateEditBtns(); return hit; }
  const n = { id: ++ED.seq, state, parent, children: [], last: null, depth: parent.depth + 1, seq: ED.seq };
  parent.children.push(n.id); parent.last = n; ED.nodes[n.id] = n; ED.count++;
  ED.cur = n; ED.pending = state;
  if (n.depth > ED_DEPTH) {                       // 200 段を超えたら根を切り上げる
    let cut = n; while (cut.depth > n.depth - ED_DEPTH) cut = cut.parent;
    cut.parent = null; ED.root = cut;
  }
  edTrim(); updateEditBtns();
  return n;
}
/* [JZ-CUSTOM] 明示的な操作（クリック・スイッチ・選択など）はその場で 1 ノードとして記録する。
   これまでは 350ms タイマーが「状態が 2 回続けて同じ」になるまで待っていたため、
   素早く続けた操作が 1 つにまとめられ、少し前までしか戻れなかった（自動保存の間隔と重なって見えた）。 */
function edRecordNow() {
  if (!ED.cur || ED.applying || S.exporting || S.tap) return;
  const s = edState();
  if (s !== ED.cur.state) edAddChild(ED.cur, s);
  ED.pending = s;
}
/* 350ms 落ち着いたら 1 操作として記録（スライダーを動かしている間は記録しない） */
function edTick() {
  if (!ED.cur || ED.applying || S.exporting || S.tap) return;
  const s = edState();
  if (s === ED.pending && s !== ED.cur.state) edAddChild(ED.cur, s);
  ED.pending = s;
}
function edApply(state) {
  ED.applying = true;
  try {
    S.project = JSON.parse(state);
    S.editSection = 0;                           // 分段も含めて置き換わるので「全片」に戻す
    lastLyricKeys = null; fontKey = '';
    if ($('lyrics')) $('lyrics').value = S.project.lyrics || '';
    syncUI(); replan(); flushSave();
    seek(Math.min(S.t, S.plan && S.plan.duration ? S.plan.duration : S.t));
  } catch (e) {}
  ED.pending = state; ED.applying = false; updateEditBtns();
}
function edGo(d) {
  if (!ED.cur || S.exporting || S.tap) return;
  if (d < 0) {
    if (!ED.cur.parent) return;
    const leave = edState();
    let child = ED.cur;
    if (leave !== ED.cur.state) child = edAddChild(ED.cur, leave);   // 今の状態を子に残す（やり直し用）
    ED.cur.last = child;
    ED.cur = ED.cur.parent;
    edApply(ED.cur.state);
  } else {
    const to = ED.cur.last;
    if (!to) return;
    ED.cur = to;
    edApply(to.state);
  }
  toast(d < 0 ? '元に戻しました' : 'やり直しました');
}
function updateEditBtns() { const u = $('btnUndoEdit'); if (u) u.disabled = !ED.cur || !ED.cur.parent; }
// LRC を読み込む: replaces the lyrics (and everything tied to line numbers, like 歌詞を消す); undoable
function loadLrc(text, sub) {
  if (S.tap || S.exporting) return;
  const P = S.project;
  pause();
  P.lyrics = String(text).replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').trim(); P.timing.lineTimes = {}; P.overrides = {}; P.exportRange = null;
  $('lyrics').value = P.lyrics;
  replan(); flushSave(); updateEditBtns(); seek(0);
  const n = J.parseLyrics(P.lyrics).lines.filter(l => l.lrc != null).length;
  if (sub) toast(`字幕ファイルを読み込みました（${sub.lines} 行・間奏 ${sub.gaps} か所・「元に戻す」で戻せます）`);
  else toast(`LRC を読み込みました（時刻付き ${n} 行・「元に戻す」で戻せます）`);
}
function saveLrc() {
  const R = exportRangeLines(), r = exportRange();
  const txt = J.lrcText(S.project, S.plan.lines, R ? { from: R.from, to: R.to, t0: r.t0 } : null);
  J.saveFile(baseName() + rangeSuffix() + '.lrc', new Blob([txt], { type: 'text/plain;charset=utf-8' }));
}
// 歌詞を消す: lyrics + everything tied to line numbers (times, per-line settings, export range); undoable
function clearLyrics() {
  if (S.tap || S.exporting) return;
  const P = S.project;
  if (!P.lyrics.trim() && !Object.keys(P.timing.lineTimes || {}).length) { $('lyrics').focus(); return; }
  pause();
  P.lyrics = ''; P.timing.lineTimes = {}; P.overrides = {}; P.exportRange = null; $('lyrics').value = '';
  replan(); flushSave(); updateEditBtns(); seek(0);
  toast('歌詞を消しました（「元に戻す」か Ctrl+Z で戻せます）');
}
// 初期化: back to a blank project — song (also the copy kept in this browser), settings and both histories go
let audioNameDefault = '';
async function resetAll() {
  if (S.exporting) return;
  if (S.tap) stopTap();
  pause();
  audioSeq++;                                  // a song still being analysed must not come back after the reset
  S.project = mergeProject(null); S.project.lyrics = ''; S.editSection = 0; lastLyricKeys = null;
  S.audio = null; if ($('audioFile')) $('audioFile').value = '';
  if (J.forgetSong) await J.forgetSong();
  $('audioName').textContent = audioNameDefault;
  H.list = []; H.i = -1;
  TL.z = 1; TL.off = 0;
  $('lyrics').value = ''; fontKey = '';
  syncUI(); replan(); commit(); flushSave(); seek(0);
  edInit();
  toast('初期化しました');
}

/* ---------------- 書き出す範囲（選んだ行だけ） ---------------- */
function exportRangeLines() {
  const r = S.project.exportRange, n = S.plan ? S.plan.lines.length : 0;
  if (!r || !n || !(r.from >= 0)) return null;
  const from = Math.min(n - 1, r.from | 0), to = Math.min(n - 1, Math.max(from, r.to | 0));
  return { from, to };
}
function exportRange() {
  const R = exportRangeLines(); if (!R) return null;
  const L = S.plan.lines, a = L[R.from], b = L[R.to], last = R.to === L.length - 1;
  const t0 = Math.max(0, a.start - 0.25);
  const t1 = last ? S.plan.duration : Math.min(L[R.to + 1].start, (b.interlude ? b.end : b.visEnd) + 0.35);
  return { t0, t1 };
}
function rangeSuffix() { const R = exportRangeLines(); if (!R) return ''; const f = n => String(n + 1).padStart(2, '0'); return '_L' + f(R.from) + (R.to > R.from ? '-' + f(R.to) : ''); }
function setExportRange(i, extend) {
  const R = exportRangeLines();
  if (extend && R) S.project.exportRange = { from: Math.min(R.from, i), to: Math.max(R.to, i) };
  else if (R && R.from === i && R.to === i) S.project.exportRange = null;          // click again: back to the whole song
  else S.project.exportRange = { from: i, to: i };
  flushSave(); renderLines();
  const R2 = exportRangeLines();
  toast(R2 ? `書き出す範囲：${R2.from + 1}${R2.to > R2.from ? '〜' + (R2.to + 1) : ''}行目` : '書き出す範囲：全体');
}
function syncRangeUI() {
  const R = exportRangeLines(), n = S.plan.lines.length;
  const opts = (sel, first) => `<option value="-1">${first}</option>` + S.plan.lines.map((ln, i) => `<option value="${i}">${String(i + 1).padStart(2, '0')} ${escapeHtml((ln.interlude ? '〔間奏〕' : ln.text).slice(0, 14))}</option>`).join('');
  document.querySelectorAll('.rngFrom').forEach(el => { el.innerHTML = opts(el, '全体'); el.value = R ? String(R.from) : '-1'; });
  document.querySelectorAll('.rngTo').forEach(el => { el.innerHTML = opts(el, '—'); el.value = R ? String(R.to) : '-1'; el.disabled = !R; });
  const r = exportRange();
  document.querySelectorAll('.rngInfo').forEach(el => { el.textContent = r ? `${J.fmtTime(r.t0)} 〜 ${J.fmtTime(r.t1)}（${(r.t1 - r.t0).toFixed(1)}秒）` : `全体（${S.plan.duration.toFixed(1)}秒）`; });
}
function bindRangeUI() {
  document.querySelectorAll('.rngFrom').forEach(el => el.addEventListener('change', () => {
    const v = +el.value, R = exportRangeLines();
    S.project.exportRange = v < 0 ? null : { from: v, to: R ? Math.max(v, R.to) : v };
    flushSave(); renderLines();
  }));
  document.querySelectorAll('.rngTo').forEach(el => el.addEventListener('change', () => {
    const v = +el.value, R = exportRangeLines(); if (!R) return;
    S.project.exportRange = v < 0 ? { from: R.from, to: R.from } : { from: Math.min(R.from, v), to: Math.max(R.from, v) };
    flushSave(); renderLines();
  }));
}
/* この行を再抽選 / ロック: each is one step of 前の案 / 次の案, so a reroll can be taken back */
function rerollLine(i) {
  const ln = S.plan.lines[i]; if (!ln || S.exporting || S.tap) return;
  const cur = (S.project.overrides || {})[i] || {};
  remember();
  setOv(i, { seed: (cur.seed | 0) + 1, lock: false, lockedSeed: undefined, lockedCuts: undefined });
  replan(); autoLockLine(i); commit(); seek(S.plan.lines[i].start + 0.001);
}
function toggleLineLock(i) {
  const ln = S.plan.lines[i]; if (!ln || S.exporting || S.tap) return;
  const cur = (S.project.overrides || {})[i] || {};
  remember();
  if (cur.lock) setOv(i, { lock: false, lockAuto: undefined, lockedSeed: undefined, lockedCuts: undefined });
  else setOv(i, { lock: true, lockAuto: undefined, lockedSeed: ln.seed, lockedCuts: J.lineSnapshot(S.plan, i) || undefined });
  replan(); commit(); refreshLockUI(i);
}
// the lyric line under the playhead (-1: title card or none)
function lineAtPlayhead() { const c = J.cutAt(S.plan, S.t); return c && c.line >= 0 ? c.line : -1; }
function setOv(i, patch) {
  const cur = Object.assign({}, S.project.overrides[i] || {}, patch);
  for (const k of Object.keys(cur)) if (cur[k] === undefined || cur[k] === false || cur[k] === '') delete cur[k];
  if (Object.keys(cur).length) S.project.overrides[i] = cur; else delete S.project.overrides[i];
}
function setCutLayout(i, k, layout) { setCutTech(i, k, 'layout', layout); }
function setCutTech(i, k, group, key) {
  if (i == null || i < 0 || k == null || k < 0) return;
  const cur = Object.assign({}, S.project.overrides[i] || {});
  const cutTech = Object.assign({}, cur.cutTech || {});
  const slot = Object.assign({}, cutTech[k] || cutTech[String(k)] || {});
  delete cutTech[String(k)];
  if (!key) delete slot[group];
  else slot[group] = key;
  if (Object.keys(slot).length) cutTech[k] = slot;
  else delete cutTech[k];
  if (Object.keys(cutTech).length) cur.cutTech = cutTech; else delete cur.cutTech;
  const cutQuiet = Object.assign({}, cur.cutQuiet || {});
  const q = Object.assign({}, cutQuiet[k] || cutQuiet[String(k)] || {});
  delete cutQuiet[String(k)];
  delete q[group];
  if (Object.keys(q).length) cutQuiet[k] = q; else delete cutQuiet[k];
  if (Object.keys(cutQuiet).length) cur.cutQuiet = cutQuiet; else delete cur.cutQuiet;
  if (group === 'layout') {
    const cutLayouts = Object.assign({}, cur.cutLayouts || {});
    if (!key) delete cutLayouts[k]; else cutLayouts[k] = key;
    if (Object.keys(cutLayouts).length) cur.cutLayouts = cutLayouts; else delete cur.cutLayouts;
  }
  if (Object.keys(cur).length) S.project.overrides[i] = cur; else delete S.project.overrides[i];
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

/* ---------------- style tab ---------------- */
function drawStyleGrid() {
  const g = $('styleGrid');
  if (!g.children.length) {
    J.STYLE_ORDER.forEach(k => {
      const b = document.createElement('button'); b.className = 'stile'; b.dataset.k = k;
      b.title = J.STYLES[k].desc;
      b.innerHTML = `<canvas width="192" height="108"></canvas><span>${J.STYLES[k].name}</span><span class="badges">${setBadges(J.STYLES[k])}</span>`;
      b.addEventListener('click', () => { remember(); setGlobal('style', k); setColor('enabled', false); syncUI(); replan(); commit(); });
      g.appendChild(b);
    });
  }
  const P = editProj();
  [...g.children].forEach(b => {
    const k = b.dataset.k, st = J.STYLES[k], sc = st.schemes[0], cv = b.querySelector('canvas'), x = cv.getContext('2d');
    b.setAttribute('aria-pressed', P.style === k ? 'true' : 'false');
    const off = !J.randomOk(P, 'style', k);
    b.classList.toggle('set-off', off);
    b.title = st.desc + (off ? (st.extra && P.extra !== true ? '（追加分がオフのため、おまかせでは選ばれません）' : st.set && !J.setOn(P, st.set) ? '（このセットがオフのため、おまかせでは選ばれません）' : '（和風の演出がオフのため、おまかせでは選ばれません）') : '');
    x.fillStyle = sc.bg; x.fillRect(0, 0, 192, 108);
    st.schemes.slice(1, 4).forEach((s2, i) => { x.fillStyle = s2.bg; x.fillRect(192 - 14 * (i + 1), 0, 14, 10); });
    const f = st.fonts.display[0];
    x.font = J.fontCSS(f, 46); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = sc.ghostB; x.fillText('字面', 96 - 3, 54 - 1);
    x.fillStyle = sc.ghostA; x.fillText('字面', 96 + 3, 54 + 2);
    x.fillStyle = sc.fg; x.fillText('字面', 96, 54);
    x.fillStyle = sc.accent; x.fillRect(12, 90, 30, 4);
    x.font = J.fontCSS('mono', 9); x.textAlign = 'left'; x.fillStyle = sc.sub; x.fillText(k.toUpperCase(), 48, 93);
  });
}
/* 字体语言标签：标注实际绘制这个字体时使用的字形体系。
   - local（合并进来的 ZML 字体）：繁体字形，直接标「繁」
   - 有语言映射（中文页面把日文字体换成中文字体）：标映射后的语言
   - 纯拉丁字体（IBM Plex Mono）：标 Eng
   - 其余保留日文字体：标「日」 */
function fontLangTag(k) {
  const f = J.FONTS[k]; if (!f) return '';
  const g = J.faceOf ? J.faceOf(k) : f;
  if (f.local) return f.lang === 'zh-Hans' ? '（简）' : f.lang === 'eng' ? '（Eng）' : '（繁）';
  if (g.label && g.label !== f.label) return J.lang === 'zh-Hant' ? '（繁）' : J.lang === 'ko' ? '（韩）' : '（简）';
  if (f.lang === 'eng') return '（Eng）';
  return '（日）';
}
function fontSelectOptions(sel) {
  return '<option value="">スタイルの既定</option>' + Object.entries(J.FONTS).map(([k, f]) => {
    const g = J.faceOf ? J.faceOf(k) : f, alt = g.label && g.label !== f.label ? ' → ' + g.label : '';   // the face actually used for the lyric language
    return `<option value="${escapeHtml(k)}" ${sel === k ? 'selected' : ''}>${escapeHtml(f.label + alt + fontLangTag(k))}</option>`;
  }).join('');
}
function renderFontRoles() {
  const box = $('fontRoles'); box.innerHTML = '';
  [['display', '見出し'], ['serif', '明朝枠'], ['body', '小さな文字']].forEach(([role, label]) => {
    const row = document.createElement('div'); row.className = 'font-row';
    row.innerHTML = `<span class="muted">${label}</span><select aria-label="${label}のフォント">${fontSelectOptions(editProj().fonts[role])}</select>`;
    row.querySelector('select').addEventListener('change', e => { setFont(role, e.target.value || ''); fontKey = ''; replan(); });
    box.appendChild(row);
  });
}
const BASE_KEYS = [['bg', '背景'], ['fg', '文字'], ['sub', '補助']];
const ACCENT_KEYS = [['accent', 'アクセント'], ['ghostA', 'ズレ色A'], ['ghostB', 'ズレ色B']];
function renderColors() {
  const P = editProj();
  const st = J.STYLES[P.style] || J.STYLES.noir, sc = st.schemes[0];
  const c = P.colors;
  $('colorOn').checked = !!c.enabled;
  $('accentOn').checked = !!c.accentOn;
  const fill = (rowId, keys, flag) => {
    const row = $(rowId); row.innerHTML = '';
    keys.forEach(([k, label]) => {
      const l = document.createElement('label');
      const v = (c[flag] && c[k]) || c[k] || sc[k];
      l.innerHTML = `${label}<input type="color" value="${toColorInput(v)}">`;
      l.querySelector('input').addEventListener('input', e => {
        setColor(k, e.target.value.toUpperCase());
        if (!c[flag]) { setColor(flag, true); $(flag === 'enabled' ? 'colorOn' : 'accentOn').checked = true; }
        replanSoon(60); drawSwatch();
      });
      row.appendChild(l);
    });
  };
  fill('colorRow', BASE_KEYS, 'enabled');
  fill('colorRowAccent', ACCENT_KEYS, 'accentOn');
  drawSwatch();
}
const toColorInput = v => { const h = String(v || '#000000'); return /^#[0-9a-f]{6}$/i.test(h) ? h.toLowerCase() : J.toHex(...J.hex(h)).toLowerCase(); };
function swatchHTML(cols) { return cols.filter(c => /^#[0-9a-f]{3,8}$/i.test(String(c))).map(c => `<i style="background:${c}" title="${c}"></i>`).join(''); }
function drawSwatch() {
  const sc = S.plan ? S.plan.style.schemes[0] : null; if (!sc) return;
  $('paletteSwatch').innerHTML = swatchHTML([sc.accent, sc.ghostA, sc.ghostB]);
}
function randomPalette() {
  remember();
  const P = editProj();
  const c = P.colors;
  const sc0 = J.STYLES[P.style].schemes[0];
  const bg = c.enabled && c.bg ? c.bg : sc0.bg;
  let p, guard = 0;
  do { p = J.randomPalette(bg); } while (guard++ < 6 && p.ghostA === c.ghostA && p.ghostB === c.ghostB);
  setColor('accent', p.accent); setColor('ghostA', p.ghostA); setColor('ghostB', p.ghostB); setColor('accentOn', true);
  renderColors(); replan(); commit();
  toast('配色：アクセント・ズレ色A/Bを変更', [p.accent, p.ghostA, p.ghostB]);
}

/* ---------------- history of looks (◀ ▶) ---------------- */
// only the "look" is tracked — lyrics, timing and output settings are never rolled back
const HKEYS = ['style', 'mood', 'seed', 'fx', 'enabled', 'fonts', 'colors', 'overrides', 'locks', 'sections'];
const H = { list: [], i: -1 };
const lookSnap = () => JSON.stringify(Object.fromEntries(HKEYS.map(k => [k, S.project[k] ?? null])));
function remember() {            // call before changing the look: makes sure the current look is on the stack
  const s = lookSnap();
  if (H.i >= 0 && H.list[H.i] === s) return;
  H.list = H.list.slice(0, H.i + 1); H.list.push(s); H.i = H.list.length - 1;
}
function commit() {              // call after changing the look
  const s = lookSnap();
  if (H.list[H.i] !== s) { H.list = H.list.slice(0, H.i + 1); H.list.push(s); H.i = H.list.length - 1; }
  if (H.list.length > 80) { H.list.splice(0, H.list.length - 80); H.i = H.list.length - 1; }
  updateHist();
  edRecordNow();                 // [JZ-CUSTOM] この操作を即座に取り消し履歴へ（連続操作でも 1 つずつ戻せる）
}
function histGo(d) {
  if (S.exporting) return;
  remember();                    // hand edits made since the last step become a stop of their own
  const j = H.i + d; if (j < 0 || j >= H.list.length) return;
  H.i = j;
  Object.assign(S.project, JSON.parse(H.list[j]));
  if (S.editSection > J.sectionsOf(S.project).length) S.editSection = 0;   // 段が消えたら全片に戻す
  fontKey = ''; syncUI(); replan(); updateHist();
  toast(`${j + 1} / ${H.list.length} 案目`);
  restartPreview();
}
function updateHist() {
  const canB = H.i > 0, canF = H.i < H.list.length - 1;
  ['btnPrev', 'btnPrev2'].forEach(id => { $(id).disabled = !canB; });
  ['btnNext', 'btnNext2'].forEach(id => { $(id).disabled = !canF; });
  $('histPos').textContent = H.list.length > 1 ? `${H.i + 1} / ${H.list.length}` : '';
}

/* ---------------- locks (what Randomize / Shuffle must not touch) ----------------
   project.locks = { tech: { group: true }, params: { key: true } }
   tech:   freezes that group's ON/OFF selection, i.e. the candidate count the panel shows (120/140, 28/28).
           Randomize re-picks which techniques are candidates, so freezing the pool is what keeps the count —
           this does not pin one technique in place.
   params: freezes the current value of the effects sliders, on-twos and flash.
   Neither goes into J.plan: they only bracket the places that rewrite the look (Randomize, mood reroll). */
const LOCK_TITLE_ON = 'おまかせ／シャッフルで変えないようにロック';
const TECH_LOCK_ON = 'おまかせでON／OFFを変えないようにロック';
const LOCK_TITLE_OFF = 'ロック中。クリックで解除';
function locksOf() {
  const P = S.project;
  if (!P.locks) P.locks = { tech: {}, params: {} };
  if (!P.locks.tech) P.locks.tech = {};
  if (!P.locks.params) P.locks.params = {};
  return P.locks;
}
function lockOn(k) { return !!locksOf().params[k]; }
function lockName(k) {
  const f = FX.find(x => x[0] === k);
  return f ? f[1] : k;
}
function groupLabel(g) { const m = GROUPS.find(x => x[0] === g); return m ? m[1] : g; }
function toggleTechLock(g) {
  const L = locksOf();
  remember();
  if (L.tech[g]) { delete L.tech[g]; toast('ロック解除：' + groupLabel(g)); }
  else { L.tech[g] = true; toast('ロック：' + groupLabel(g)); }
  commit(); autosave(); renderTech();
}
function toggleParamLock(k) {
  const L = locksOf();
  remember();
  if (L.params[k]) { delete L.params[k]; toast('ロック解除：' + lockName(k)); }
  else { L.params[k] = true; toast('ロック：' + lockName(k)); }
  commit(); autosave(); renderFx();
}
function lockedEnabled() {                        // ON/OFF selection of every locked group, as it is now
  const P = editProj(), out = {};
  for (const g of Object.keys(locksOf().tech)) if (P.enabled && P.enabled[g]) out[g] = Object.assign({}, P.enabled[g]);
  return out;
}
function restoreEnabled(keep) {                   // put the locked groups back after Randomize
  for (const g of Object.keys(keep || {})) for (const k of Object.keys(keep[g])) setEnabled(g, k, keep[g][k]);
}
function lockedParams() {                         // current value of every locked effect / set switch
  const out = {}, L = locksOf(), F = editProj().fx;
  for (const k of Object.keys(L.params)) {
    if (!L.params[k]) continue;
    if (k === 'koma') out[k] = J.komaOf(F);                      // on-twos: freeze the effective value even when unset
    else if (k === 'flash') out[k] = !!F.flash;
    else if (F[k] != null) out[k] = F[k];
  }
  return out;
}
function restoreParams(keep) {
  for (const k of Object.keys(keep || {})) setFx(k, keep[k]);
}
function lockBtn(k, anchor) {                     // lock button for effects that are not sliders (on-twos, flash)
  const p = anchor.parentElement;
  let b = p.querySelector(':scope > .lk[data-lk="' + k + '"]');
  if (!b) {
    b = document.createElement('button');
    b.type = 'button'; b.className = 'icon ghost lk pro-only'; b.dataset.lk = k;
    b.innerHTML = ICON.lock;
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); toggleParamLock(k); });
    anchor.insertAdjacentElement('afterend', b);
  }
  const on = !!locksOf().params[k];
  b.setAttribute('aria-pressed', String(on));
  b.title = on ? LOCK_TITLE_OFF : LOCK_TITLE_ON;
  return b;
}

/* ---------------- おまかせ ---------------- */
function restartPreview() { seek(0); if (!S.playing && S.mode !== 'pro') play(); }
/* ランダム実行前の確認。全片／編集中の段のどちらに効くかを本文に明記する */
function randomScopeName() {
  return S.editSection > 0 ? secName(S.editSection) : jzT('全体', 'the whole piece', '全片', '全片');
}
function confirmRandom(kind) {
  const scope = randomScopeName();
  const cfg = {
    omakase: {
      title: jzT('おまかせしますか？', 'Randomize?', '隨機一版？', '随机一版？'),
      body: jzT(`${scope}のスタイル・雰囲気・エフェクト・配色・フォント・構成を抽選し直します。ロックした行とパラメータは変わりません。`,
        `Rerolls the style, mood, effects, palette, fonts and composition of ${scope}. Locked lines and parameters stay as they are.`,
        `${scope}的風格、氛圍、特效、配色、字體與編排將重新抽取；已鎖定的行與參數不會更動。`,
        `${scope}的风格、氛围、特效、配色、字体与编排将重新抽取；已锁定的行与参数不会改动。`),
      ok: jzT('おまかせ', 'Randomize', '隨機一版', '随机一版'),
    },
    shuffle: {
      title: jzT('シャッフルしますか？', 'Shuffle?', '隨機編排？', '随机编排？'),
      body: jzT(`${scope}のレイアウトと動きだけを抽選し直します。スタイル・雰囲気・配色・フォントは変わりません。ロックした行はそのままです。`,
        `Only the layout and motion of ${scope} are reshuffled. Style, mood, palette and fonts stay; locked lines are kept.`,
        `只重抽${scope}的佈局與動作；風格、氛圍、配色、字體不變，已鎖定的行保留。`,
        `只重抽${scope}的布局与动作；风格、氛围、配色、字体不变，已锁定的行保留。`),
      ok: jzT('シャッフル', 'Shuffle', '隨機編排', '随机编排'),
    },
    seed: {
      title: jzT('新しいシードにしますか？', 'New seed?', '換種子？', '换种子？'),
      body: jzT(`${scope}の構成シードを変えて、レイアウトと動きを抽選し直します。ロックした行はそのままです。`,
        `Gives ${scope} a new composition seed and reshuffles layout and motion. Locked lines are kept.`,
        `將為${scope}換一個編排種子並重抽佈局與動作；已鎖定的行保留。`,
        `将为${scope}换一个编排种子并重抽布局与动作；已锁定的行保留。`),
      ok: jzT('新しいシード', 'New seed', '換種子', '换种子'),
    },
  }[kind];
  return jzModal({
    title: cfg.title, body: cfg.body,
    buttons: [
      { v: 'cancel', label: jzT('キャンセル', 'Cancel', '取消', '取消'), kind: 'cancel' },
      { v: 'ok', label: cfg.ok, kind: 'primary' },
    ],
    cancelValue: 'cancel',
  }).then(v => v === 'ok');
}
function omakase() {
  if (S.exporting || S.tap) return;
  confirmRandom('omakase').then(ok => { if (ok) omakaseNow(); });
}
function omakaseNow() {
  if (S.exporting || S.tap) return;
  remember();
  const keepE = lockedEnabled(), keepP = lockedParams();
  const P = editProj();
  const th = J.THEMES[P.themeId] ? P.themeId : null;
  const selN = Array.isArray(P.themeStyles) ? P.themeStyles.filter(k => J.STYLES[k]).length : 0;
  const r = th ? J.omakase(P, Math.random, th) : J.omakase(P);
  applyLook(r);
  restoreEnabled(keepE); restoreParams(keepP);
  fontKey = ''; syncUI(); replan(); commit();
  toast((th ? `おまかせ：` : selN ? jzT(`おまかせ（${selN} スタイルから）：`, `Random (from ${selN} styles): `, `隨機（從 ${selN} 個風格中）：`, `随机（从 ${selN} 个风格中）：`) : 'おまかせ：')
    + `${J.STYLES[r.style].name} × ${J.MOODS[r.mood].name}`, r.colors.accentOn ? [r.colors.accent, r.colors.ghostA, r.colors.ghostB] : null);
  restartPreview();
}
// change just one aspect of the current look
function rerollPart(part) {
  if (S.exporting || S.tap) return;
  if (part === 'cut') {                       // 構成の再抽選は確認してから（全片／段の区別は本文に出す）
    rerollSeed().then(ok => {
      if (!ok) return;
      fontKey = ''; syncUI(); replan(); commit();
      toast('構成：レイアウトと動きを再抽選');
      restartPreview();
    });
    return;
  }
  remember();
  const P = editProj();
  let msg = '';
  if (part === 'style') {
    // [JZ-CUSTOM] 第1条：スタイルを選んでいれば、その中からだけ選ぶ（未選択なら従来どおり）
    const sel = Array.isArray(P.themeStyles) ? P.themeStyles.filter(k => J.STYLES[k]) : [];
    let pool = sel.length ? sel.filter(k => k !== P.style) : J.STYLE_ORDER.filter(k => k !== P.style && J.randomOk(P, 'style', k));
    if (!pool.length) pool = sel.length ? sel.slice() : J.STYLE_ORDER.filter(k => k !== P.style);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setGlobal('style', pick); setColor('enabled', false);
    msg = `スタイル：${J.STYLES[pick].name}`;
  } else if (part === 'mood') {
    const keepE = lockedEnabled(), keepP = lockedParams();
    const th = J.THEMES[P.themeId] ? P.themeId : null;
    const r = th ? J.omakase(P, Math.random, th) : J.omakase(P);
    setGlobal('mood', r.mood); setGlobal('fx', r.fx); setGlobal('enabled', r.enabled);
    for (const k of ['wa', 'extra', ...J.SET_ORDER]) if (r[k] === true) setGlobal(k, true);   // switches the theme needs
    restoreEnabled(keepE); restoreParams(keepP);
    msg = `雰囲気：${J.MOODS[r.mood].name}`;
  }
  fontKey = ''; syncUI(); replan(); commit();
  toast(msg);
  restartPreview();
}
function showNow() {
  const el = $('easyNow'); if (!el || !S.plan || el.closest('[hidden]')) return;
  const P = S.project, sc = S.plan.style.schemes[0];
  const moodName = P.mood && J.MOODS[P.mood] ? J.MOODS[P.mood].name : 'カスタム';
  const fk = S.plan.style.fonts.display[0];
  const fontName = J.FONTS[fk] ? (J.faceOf ? J.faceOf(fk) : J.FONTS[fk]).label : fk;   // the face actually drawn for the lyric language
  const cuts = S.plan.cuts.filter(c => c.line >= 0 && c.layout !== 'interlude');
  const kinds = new Set(cuts.map(c => c.layout)).size;
  const row = (k, v) => `<div class="now-row"><span class="k">${k}</span><span class="v">${v}</span></div>`;
  el.innerHTML = row('スタイル', `<b>${escapeHtml(J.STYLES[P.style].name)}</b>`)
    + row('雰囲気', escapeHtml(moodName))
    + row('配色', `<span class="swatches">${swatchHTML([sc.bg, sc.fg, sc.accent, sc.ghostA, sc.ghostB])}</span>${P.colors.accentOn ? '<span class="tagl">ランダム</span>' : ''}`)
    + row('見出し書体', escapeHtml(fontName))
    + row('構成', `${cuts.length} カット・レイアウト ${kinds} 種`)
    + row('演出', `加工 ${cuts.filter(c => c.treat && c.treat !== 'none').length}・背景 ${new Set(cuts.map(c => c.bg).filter(b => b && b !== 'none')).size}種・カメラ ${cuts.filter(c => c.cam && c.cam !== 'push').length}`);
}
let toastTimer = 0;
function toast(m, cols) {
  const el = $('toast'); if (!el) return;
  el.innerHTML = escapeHtml(m) + (cols ? `<span class="swatches">${swatchHTML(cols)}</span>` : '');
  el.hidden = false; el.classList.remove('out'); void el.offsetWidth; el.classList.add('in');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.classList.remove('in'); el.classList.add('out'); toastTimer = setTimeout(() => { el.hidden = true; }, 260); }, 1700);
}

/* ---------------- かんたん / 詳細 ---------------- */
function setMode(m) {
  S.mode = m === 'easy' ? 'easy' : m === 'mobile' ? 'mobile' : 'pro';
  const mobile = S.mode === 'mobile', easy = S.mode === 'easy' || mobile;   // スマホ = the かんたん panel, laid out for a phone
  $('app').classList.toggle('is-easy', easy);
  $('app').classList.toggle('is-mobile', mobile);
  $('app').classList.remove('menu-open'); $('btnMenu').setAttribute('aria-expanded', 'false');
  document.documentElement.classList.toggle('fixed-ok', !mobile);           // one scrolling page on a phone
  $('easyPanel').hidden = !easy;
  $('modeMobile').setAttribute('aria-pressed', String(mobile));
  $('modeEasy').setAttribute('aria-pressed', String(S.mode === 'easy'));
  $('modePro').setAttribute('aria-pressed', String(S.mode === 'pro'));
  try { localStorage.setItem('jizura.mode', S.mode); } catch (e) {}
  if (mobile) mobileInit();
    if (easy) { showNow(); syncOut(); codecNoteSoon(); }
    if (easy) closeCutPick();
    if (S.plan && S.lineEls && S.lineEls.length) { lastCutIdx = -2; updateCutInfo(); }
  sizeViewport(); drawTimeline(); loadThumbFonts();
}

/* スマホ: the preview sticks right under the header; the first time, a phone-friendly size and the line list folded */
function mobileBar() { const b = document.querySelector('.bar'); if (b) document.documentElement.style.setProperty('--mbar', b.offsetHeight + 'px'); }
function mobileInit() {
  mobileBar();
  let first = true; try { first = localStorage.getItem('jizura.mobileInit') !== '1'; localStorage.setItem('jizura.mobileInit', '1'); } catch (e) {}
  if (first) {
    if ((S.project.res || 1080) > 720) { S.project.res = 720; syncOut(); autosave(); }
    const sec = $('lineList') && $('lineList').closest('.sec'); if (sec) sec.classList.add('fold');
  }
}

/* ---------------- fx tab ---------------- */
const FX = [['motion', '動きの強さ'], ['glitch', 'グリッチ'], ['chroma', '色ズレ'], ['decor', '装飾の量'], ['density', 'カットの細かさ'], ['texture', '質感'], ['bgSwitch', '背景の切替']];
/* [JZ-CUSTOM] スライダーの説明: つまみに触れたとき、意味と「いまの値が具体的に何を意味するか」を出す */
const FX_DESC = {
  motion: '入場・退場・保持での動きと変形の大きさ',
  glitch: 'グリッチのちらつき・ズレの強さ',
  chroma: '赤青チャンネルのズレ（色収差）の強さ',
  decor: '1カットに重ねる装飾の量',
  density: '自動でカット数を決めるときの、1カットあたりの目標の長さ',
  texture: '紙・粒子・走査線の質感の強さ',
  bgSwitch: '1行ごとに背景が変わる確率',
};
function fxValueText(k, v) {
  const p = Math.round(v * 100);
  if (k === 'density') return `1カット ${J.lerp(1.3, 0.5, v).toFixed(2)} 秒ほど`;
  if (k === 'bgSwitch') return `${p}% の行で背景が変わる`;
  return `${p}%`;
}
let sliderTipEl = null;
function sliderTipShow(inp, name, desc, val) {
  if (!sliderTipEl) { sliderTipEl = document.createElement('div'); sliderTipEl.className = 'slider-tip'; document.body.appendChild(sliderTipEl); }
  sliderTipEl.innerHTML = `<b>${escapeHtml(name)}</b><span>${escapeHtml(desc)}</span><em>${escapeHtml(val)}</em>`;
  const r = inp.getBoundingClientRect(), w = sliderTipEl.offsetWidth || 240, h = sliderTipEl.offsetHeight || 60;
  sliderTipEl.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  sliderTipEl.style.top = Math.max(8, r.top - h - 8) + 'px';
  sliderTipEl.classList.add('on');
}
function sliderTipHide() { if (sliderTipEl) sliderTipEl.classList.remove('on'); }
function renderFx() {
  const box = $('fxSliders'); box.innerHTML = '';
  FX.forEach(([k, label]) => {
    const row = document.createElement('div'); row.className = 'slider';
    const v = editProj().fx[k] ?? 0.5;
    const lk = lockOn(k);
    row.innerHTML = `<label for="fx_${k}">${label}</label><input id="fx_${k}" type="range" min="0" max="1" step="0.01" value="${v}"><output>${Math.round(v * 100)}</output>`
      + `<button type="button" class="icon ghost lk pro-only" data-lk="${k}" aria-pressed="${lk}" title="${lk ? LOCK_TITLE_OFF : LOCK_TITLE_ON}">${ICON.lock}</button>`;
    const inp = row.querySelector('input'), out = row.querySelector('output');
    row.querySelector('.lk').addEventListener('click', () => toggleParamLock(k));
    const tip = () => sliderTipShow(inp, label, FX_DESC[k], fxValueText(k, +inp.value));
    inp.addEventListener('pointerenter', tip);
    inp.addEventListener('focus', tip);
    inp.addEventListener('pointerleave', sliderTipHide);
    inp.addEventListener('blur', sliderTipHide);
    inp.addEventListener('input', () => { setFx(k, +inp.value); setGlobal('mood', null); out.textContent = Math.round(inp.value * 100); replanSoon(120); if (sliderTipEl && sliderTipEl.classList.contains('on')) tip(); });
    box.appendChild(row);
  });
  lockBtn('flash', $('fxFlash').closest('label'));
  lockBtn('koma', $('fxKoma').closest('label'));
  const F = editProj().fx;
  $('fxFlash').checked = !!F.flash;
  $('fxKoma').value = String(J.komaOf(F));
  $('fxHud').value = F.hud || 'auto';
  $('fxHideNo').checked = !!F.hideNo; $('fxHideTime').checked = !!F.hideTime;
  syncSeedField();
}

/* ---------------- technique tab ---------------- */
const GROUPS = [['layout', 'レイアウト'], ['enter', '登場'], ['hold', '保持'], ['exit', '退場'], ['decor', '装飾'], ['treat', '文字の加工'], ['bg', '背景'], ['cam', 'カメラ'], ['fx', '画面効果'], ['trans', 'カット間のつなぎ']];
const openGroups = new Set();
function techItems(g) { return J.order(g).filter(k => J.registry(g)[k] && !J.registry(g)[k].special); }

const previewR = new J.Renderer();
const previewPlans = new Map();
const previewLive = new Set();
let previewObs = null, previewRaf = 0, previewLast = 0;
function previewCacheKey(g, k) {
  const p = editProj();
  return [p.style, p.aspect, g, k, p.colors && p.colors.enabled ? JSON.stringify(p.colors) : '', JSON.stringify(p.fonts || {})].join('|');
}
function getPreviewPlan(g, k) {
  const id = previewCacheKey(g, k);
  let plan = previewPlans.get(id);
  if (plan) return plan;
  plan = J.previewPlan(editProj(), g, k);
  previewPlans.set(id, plan);
  if (previewPlans.size > 500) previewPlans.delete(previewPlans.keys().next().value);
  return plan;
}
function previewTime(plan, g, now) {
  const c = plan.cuts[plan.cuts.length - 1];
  const u = now / 1000;
  if (g === 'enter') return c.start + ((u % 1.5) / 1.5) * Math.max(0.3, c.inDur);
  if (g === 'exit') { const od = Math.max(0.3, c.outDur || 0.5); return c.end - od + ((u % 1.5) / 1.5) * od; }
  if (g === 'trans') return c.start + ((u % 1.7) / 1.7) * (c.transDur || 0.35);
  if (g === 'fx') return (u % 1.05);
  const span = Math.max(1.6, c.dur * 0.96);
  return c.start + ((u % span) / span) * (c.dur * 0.96);
}
function paintTechCanvas(cv, g, k, t) {
  const plan = getPreviewPlan(g, k);
  const ctx = cv.getContext('2d');
  try {
    previewR.frame(ctx, plan, t, { scale: cv.width / plan.W, fast: true, noHud: true, noGhost: g !== 'fx' });
  } catch (e) {
    ctx.fillStyle = '#131316'; ctx.fillRect(0, 0, cv.width, cv.height);
  }
  cv.dataset.ready = '1';
}
function techPaneOpen() {
  const pane = $('techLists') && $('techLists').closest('.tabpane');
  const pick = $('cutPick');
  return (pane && !pane.hidden) || (pick && !pick.hidden);
}
function ensurePreviewObs() {
  if (previewObs) return previewObs;
  previewObs = new IntersectionObserver((ents) => {
    const now = performance.now();
    ents.forEach(e => {
      const cv = e.target;
      if (e.isIntersecting && e.intersectionRatio > 0) {
        previewLive.add(cv);
        if (!cv.dataset.ready && cv.dataset.g && cv.dataset.k) paintTechCanvas(cv, cv.dataset.g, cv.dataset.k, previewTime(getPreviewPlan(cv.dataset.g, cv.dataset.k), cv.dataset.g, now));
      } else previewLive.delete(cv);
    });
    kickPreviewLoop();
  }, { root: null, rootMargin: '40px 0px', threshold: [0, 0.12, 0.4] });
  return previewObs;
}
function resetPreviewWatch() {
  previewLive.clear();
  if (previewObs) { previewObs.disconnect(); previewObs = null; }
}
function watchThumb(cv) { ensurePreviewObs().observe(cv); }
function kickPreviewLoop() {
  if (previewRaf) return;
  const tick = (now) => {
    previewRaf = 0;
    if (document.hidden || S.exporting || !techPaneOpen() || !previewLive.size) return;
    if (now - previewLast >= 70) {
      previewLast = now;
      for (const cv of previewLive) {
        if (!cv.isConnected) { previewLive.delete(cv); continue; }
        const g = cv.dataset.g, k = cv.dataset.k;
        if (!g || !k) continue;
        paintTechCanvas(cv, g, k, previewTime(getPreviewPlan(g, k), g, now));
      }
    }
    previewRaf = requestAnimationFrame(tick);
  };
  previewRaf = requestAnimationFrame(tick);
}
// only the thumbnails on screen are drawn (the observer adds them to the live set when they scroll in)
function queueThumbs(list) {
  [...list.querySelectorAll('canvas[data-g]')].forEach(cv => watchThumb(cv));
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) kickPreviewLoop(); });

function renderTech() {
  resetPreviewWatch();
  const box = $('techLists'); box.innerHTML = '';
  const q = ($('techFilter').value || '').trim().toLowerCase();
  const tags = S.tagFilter || (S.tagFilter = new Set());
  const P = editProj();
  // [JZ-CUSTOM] 第5/6条：タグの複数選択。タグ同士は OR（どれかを持つ）、名前の絞り込みとは AND。
  const tagCounts = new Map();
  GROUPS.forEach(([g]) => {
    const tbl = J.registry(g);
    for (const k of techItems(g)) {
      const d = tbl[k];
      for (const t of (d.tags || [])) tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
      for (const t of sourceKeysOf(d)) tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    }
  });
  const menu = $('tagMenu');
  if (menu) {
    const srcEntries = SRC_TAGS.filter(x => tagCounts.get(x.key));
    const moodEntries = [...tagCounts.entries()].filter(([t]) => !String(t).startsWith('@')).sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
    const opt = (t, n, name) => `<label class="tag-opt" title="${escapeHtml(name)}"><input type="checkbox" value="${escapeHtml(String(t))}"${tags.has(t) ? ' checked' : ''}><span>${escapeHtml(name)}</span><span class="muted mono">${n}</span></label>`;
    // 出所タグは角标をそのまま選択肢にし、意味は title で補う（第4条）
    const srcHtml = srcEntries.map(x => `<label class="tag-opt" title="${escapeHtml(x.name)}"><input type="checkbox" value="${escapeHtml(x.key)}"${tags.has(x.key) ? ' checked' : ''}><span class="set-badge ${x.cls}">${x.badge}</span><span>${escapeHtml(x.short)}</span><span class="muted mono">${tagCounts.get(x.key)}</span></label>`).join('');
    const moodHtml = moodEntries.map(([t, n]) => opt(t, n, J.MOODS[t] ? J.MOODS[t].name : t)).join('');
    menu.innerHTML = `<div class="tag-group-l">${jzT('出所', 'Source', '來源', '来源')}</div>` + srcHtml
      + `<div class="tag-group-l">${jzT('効果タグ', 'Effect tags', '效果標籤', '效果标签')}</div>` + moodHtml
      + `<div class="tag-menu-foot"><button type="button" class="ghost small" data-tag="clear">${jzT('すべて外す', 'Clear all', '全部取消', '清空')}</button><button type="button" class="ghost small" data-tag="close">${jzT('閉じる', 'Close', '關閉', '关闭')}</button></div>`;
    menu.querySelectorAll('input[type=checkbox]').forEach(cb => cb.addEventListener('change', () => { if (cb.checked) tags.add(cb.value); else tags.delete(cb.value); tagBtnLabel(); renderTech(); }));
    menu.querySelector('[data-tag="clear"]').addEventListener('click', () => { tags.clear(); tagBtnLabel(); renderTech(); });
    menu.querySelector('[data-tag="close"]').addEventListener('click', () => { menu.hidden = true; const b = $('tagBtn'); if (b) b.setAttribute('aria-expanded', 'false'); });
    placeTagMenu();
  }
  const filtering = !!q || tags.size > 0;
  let total = 0, onAll = 0, hitAll = 0;
  GROUPS.forEach(([g, label]) => {
    const tbl = J.registry(g), items = techItems(g), en = P.enabled[g] || {};
    const shown = items.filter(k => (!q || (tbl[k].name + ' ' + k).toLowerCase().includes(q))
      && (!tags.size || (tbl[k].tags || []).some(t => tags.has(t)) || sourceKeysOf(tbl[k]).some(t => tags.has(t))));
    const onN = items.filter(k => en[k] !== false).length;
    total += items.length; onAll += onN; hitAll += shown.length;
    const d = document.createElement('details'); d.className = 'tgroup';
    // 絞り込み中は命中した組だけ開き、命中ゼロの組は畳んでおく
    d.open = filtering ? shown.length > 0 : openGroups.has(g);
    const list = document.createElement('div'); list.className = 'checks tech-grid';
    let built = false;
    const build = () => { if (built) return; built = true; fillCards(); };
    d.addEventListener('toggle', () => { if (d.open) { openGroups.add(g); build(); queueThumbs(list); } else openGroups.delete(g); });
    const lked = !!locksOf().tech[g];
    d.innerHTML = `<summary><span class="tg-name">${label}</span><span class="tg-cnt mono">${filtering ? `${shown.length}/${items.length}` : `${onN}/${items.length}`}</span>`
      + `<button type="button" class="icon ghost lk pro-only" data-lk="${g}" aria-pressed="${lked}" title="${lked ? LOCK_TITLE_OFF : TECH_LOCK_ON}">${ICON.lock}</button></summary><div class="tg-tools"><button class="ghost small" data-a="on">すべてON</button><button class="ghost small" data-a="off">すべてOFF</button><button class="ghost small" data-a="flip">反転</button></div>`;
    const [tw, th] = (() => {
      const [W, H] = J.designSize(S.project.aspect || '16:9');
      const h = 90; return [Math.max(80, Math.round(h * W / H)), h];
    })();
    // the cards of a closed group are made when it is first opened (860 cards with canvases made every syncUI slow)
    const fillCards = () => shown.forEach(k => {
      const l = document.createElement('label');
      l.className = 'tcard';
      l.title = k + (tbl[k].tags && tbl[k].tags.length ? '（' + tbl[k].tags.map(t => (J.MOODS[t] ? J.MOODS[t].name : t)).join('・') + '）' : '');
      if (!J.randomOk(P, g, k)) { l.classList.add('set-off'); l.title += tbl[k].extra && P.extra !== true ? '（追加分がオフのため、自動では選ばれません）' : tbl[k].set && !J.setOn(P, tbl[k].set) ? '（このセットがオフのため、自動では選ばれません）' : '（和風の演出がオフのため、自動では選ばれません）'; }
      l.innerHTML = `<canvas width="${tw}" height="${th}" data-g="${g}" data-k="${k}"></canvas><span class="tcard-name"><input type="checkbox" ${en[k] !== false ? 'checked' : ''}> <span>${escapeHtml(tbl[k].name)}</span>${setBadges(tbl[k])}</span>`;
      const cv = l.querySelector('canvas');
      l.querySelector('input').addEventListener('change', e => { setEnabled(g, k, e.target.checked); setGlobal('mood', null); const now = editProj().enabled[g] || {}; d.querySelector('.tg-cnt').textContent = `${items.filter(x => now[x] !== false).length}/${items.length}`; replanSoon(60); commit(); });
      list.appendChild(l);
    });
    d.querySelector('summary .lk').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); toggleTechLock(g); });
    d.querySelectorAll('.tg-tools button').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.a;
      shown.forEach(k => setEnabled(g, k, a === 'on' ? true : a === 'off' ? false : en[k] === false));
      if (g === 'layout' && !items.some(k => en[k] !== false)) setEnabled(g, 'center', true);
      if (g === 'enter') setEnabled(g, 'cut', true); if (g === 'exit') setEnabled(g, 'cut', true); if (g === 'hold') setEnabled(g, 'still', true);
      if (g === 'treat') setEnabled(g, 'none', true); if (g === 'bg') setEnabled(g, 'none', true); if (g === 'cam') setEnabled(g, 'push', true);
      setGlobal('mood', null); openGroups.add(g); renderTech(); replan(); commit();
    }));
    d.appendChild(list);
    box.appendChild(d);
    if (d.open) { build(); queueThumbs(list); }
  });
  $('techTotal').textContent = filtering ? `${hitAll}/${total} 件` : `${onAll}/${total}`;
  tagBtnLabel();
}
/* [JZ-CUSTOM] タグ絞り込みメニューの位置決め。
   右欄は overflow:auto で、absolute のままだとプレビュー側へはみ出して canvas に隠れるため、
   開くたびにボタンの画面座標から fixed の left/top を計算し、画面内に収める。 */
function placeTagMenu() {
  const menu = $('tagMenu'), btn = $('tagBtn');
  if (!menu || !btn || menu.hidden) return;
  const r = btn.getBoundingClientRect();
  const vw = window.innerWidth, vh = window.innerHeight, m = 8;
  menu.style.visibility = 'hidden';
  menu.style.left = '0px'; menu.style.top = '0px';
  const w = menu.offsetWidth, h = menu.offsetHeight;
  const left = Math.max(m, Math.min(r.right - w, vw - w - m));
  let top = r.bottom + 6;
  if (top + h > vh - m) top = Math.max(m, r.top - 6 - h);   // 下に入りきらないときは上に開く
  menu.style.left = Math.round(left) + 'px';
  menu.style.top = Math.round(top) + 'px';
  menu.style.visibility = '';
}
/* タグ絞り込みボタンの表示（選択中のタグ数） */
function tagBtnLabel() {
  const b = $('tagBtn'); if (!b) return;
  const n = S.tagFilter ? S.tagFilter.size : 0;
  b.textContent = n
    ? jzT(`タグ ${n} 件`, `${n} tags`, `標籤 ${n} 個`, `标签 ${n} 个`)
    : jzT('タグで絞り込み', 'Filter by tag', '以標籤篩選', '标签筛选');
  b.classList.toggle('on', n > 0);
  b.title = n
    ? jzT(`選択中のタグ ${n} 件（タグ同士は OR、名前の絞り込みとは AND）`, `${n} tag(s) selected (tags are OR; combined with the name filter by AND)`, `已選 ${n} 個標籤（標籤之間為 OR，與名稱篩選為 AND）`, `已选 ${n} 个标签（标签之间为 OR，与名称筛选为 AND）`)
    : jzT('タグで手法を絞り込む（複数選択可。タグ同士は OR、名前の絞り込みとは AND）', 'Filter techniques by tag (multi-select; tags are OR, combined with the name filter by AND)', '以標籤篩選手法（可多選；標籤之間為 OR，與名稱篩選為 AND）', '以标签筛选手法（可多选；标签之间为 OR，与名称筛选为 AND）');
}

/* ---------------- output tab ---------------- */
function syncOut() {
  $('outAspect').value = S.project.aspect; $('outRes').value = String(S.project.res); $('outFps').value = String(S.project.fps);
  $('eAspect').value = S.project.aspect; $('eRes').value = String(S.project.res); $('eFps').value = String(S.project.fps);
  $('outQuality').value = S.project.quality || 'high'; $('outAudio').checked = S.project.includeAudio !== false;
  const k = J.keyMode(S.project) || 'off';
  $('outKey').value = k; $('eKey').value = k;
  const P = editProj();
  $('outCenter').checked = $('eCenter').checked = !!P.centerFree;
  const tall = J.designSize(S.project.aspect)[1] > J.designSize(S.project.aspect)[0] * 1.1;
  document.querySelectorAll('.center-dir').forEach(el => { el.hidden = !(P.centerFree && tall); });
  document.querySelectorAll('.centerDirSel').forEach(el => { el.value = P.centerDir === 'lr' ? 'lr' : 'tb'; });
  const kb = $('keyBadge');
  kb.hidden = k === 'off';
  if (k !== 'off') kb.innerHTML = `<i style="background:${J.KEY_BG[k]}"></i>${k === 'green' ? 'グリーンバック' : 'ブラックバック'}`;
}
// the codec check is slow in some browsers: at start-up, let the first preview frames paint before asking
function codecNoteSoon() { (window.requestIdleCallback || (f => setTimeout(f, 400)))(() => codecNote(), { timeout: 1500 }); }
async function codecNote() {
  const [w, h] = J.outputSize(S.project);
  const vc = await J.pickVideoCodec(w, h, S.project.fps, 12e6);
  $('codecNote').textContent = vc ? `このブラウザでは ${vc.label} で書き出します（${w}×${h} / ${S.project.fps}fps）。書き出し中はタブを開いたままにしてください。` : 'このブラウザは動画エンコード（WebCodecs）に対応していません。Chrome / Edge の最新版で開くか、連番PNGを使ってください。';
  $('btnMP4').disabled = !vc; $('eMP4').disabled = !vc;
  ['btnMP4File', 'eMP4File'].forEach(id => { $(id).hidden = !vc || !canPickFile(); });
  if (!vc) $('eMP4').title = 'このブラウザは MP4 書き出しに対応していません（Chrome / Edge 推奨）';
}
const EXP_BTNS = ['btnMP4', 'btnPNG', 'btnPNGA', 'btnPNGL', 'eMP4', 'btnMP4File', 'eMP4File', 'ePNG', 'ePNGA', 'ePNGL'];
function baseName() {
  const k = J.keyMode(S.project);
  return ((S.project.title || 'jizura').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60) || 'jizura') + (k ? (k === 'green' ? '_greenback' : '_blackback') : '');
}
const canPickFile = () => typeof window.showSaveFilePicker === 'function' && !document.documentElement.classList.contains('cep') && typeof VideoEncoder !== 'undefined';
async function runExport(kind) {
  if (S.exporting) return;
  // 大きな動画用: the save dialog must open straight from the click (before anything is awaited)
  let file = null, fileName = '';
  if (kind === 'mp4file') {
    try {
      const hnd = await window.showSaveFilePicker({ suggestedName: baseName() + rangeSuffix() + '.mp4', types: [{ description: 'MP4', accept: { 'video/mp4': ['.mp4'] } }] });
      file = await hnd.createWritable(); fileName = hnd.name;
    } catch (e) { if (e && e.name === 'AbortError') return; toast('保存先を開けませんでした: ' + (e && e.message ? e.message : e)); return; }
  }
  pause();
  const ac = new AbortController(); S.exporting = ac;
  const boxes = [...document.querySelectorAll('.exp-box')];
  const setText = m => boxes.forEach(b => { b.querySelector('.exp-text').textContent = m; });
  const txt = { set textContent(m) { setText(m); }, get textContent() { return boxes[0].querySelector('.exp-text').textContent; } };
  boxes.forEach(b => { b.hidden = false; b.querySelector('.exp-bar').style.width = '0%'; });
  setText('準備中…');
  EXP_BTNS.forEach(id => { $(id).disabled = true; });
  const onProgress = (p, m) => { boxes.forEach(b => { b.querySelector('.exp-bar').style.width = (p * 100).toFixed(1) + '%'; }); setText(m); };
  const t0 = performance.now();
  boxes.forEach(b => { const sh = b.querySelector('.exp-share'); if (sh) sh.hidden = true; });
  // keep the phone's screen on while exporting (a sleeping screen stops the encoder)
  let wake = null; try { if (navigator.wakeLock) wake = await navigator.wakeLock.request('screen'); } catch (e) { wake = null; }
  // スマホ: at most 1080p (phones run out of memory / encoder time at 1440p and 4K)
  const proj = S.mode === 'mobile' && (S.project.res || 1080) > 1080 ? Object.assign({}, S.project, { res: 1080 }) : S.project;
  if (proj !== S.project) toast('スマホの画面では 1080p で書き出します');
  try {
    await J.ensureFonts(S.project.lyrics + (S.project.title || '') + (S.project.artist || '') + HUD_CHARS, J.fontsOfPlan(S.plan));
    const lost = J.missingUserFonts(J.fontsOfPlan(S.plan).concat(Object.values(S.project.fonts || {})));
    if (lost.length) throw new Error(`読み込んだ書体（${[...new Set(lost)].join('・')}）がこのブラウザにないため、書き出しを止めました。「フォント」から同じファイルを読み込み直すか、別の書体を選んでください`);
    if (kind === 'mp4' || kind === 'mp4file') {
      const plan = S.plan, range = exportRange(), span = J.exportSpan(plan, range);
      const r = await J.exportMP4({ plan, project: proj, audio: S.project.includeAudio !== false ? S.audio : null, quality: S.project.quality || 'high', onProgress, signal: ac.signal, range, file });
      file = null;
      txt.textContent = `完成 ${r.blob ? (r.blob.size / 1048576).toFixed(1) + 'MB・' : ''}${r.codec}${r.audio ? ' + ' + r.audio.toUpperCase() : ''}・${((performance.now() - t0) / 1000).toFixed(0)}秒`;
      if (r.blob) {
        const name = baseName() + rangeSuffix() + '.mp4';
        const res = await J.saveFile(name, r.blob);
        if (res === 'declined') txt.textContent += '（保存はキャンセルされました）';
        offerShare(boxes, r.blob, name);
      } else txt.textContent += `・「${fileName}」に保存しました`;
      if (r.tried && r.tried.length) txt.textContent += '（最初の方法では失敗したため、別のエンコーダーで書き出しました）';
      // audio that some players cannot play (Opus), or none at all: save the soundtrack as WAV next to it
      if (r.audioWanted && r.audio !== 'aac') {
        await J.saveFile(baseName() + rangeSuffix() + '_audio.wav', J.audioWav(S.audio.buffer, span.dur, span.t0));
        txt.textContent += r.audio ? '。このブラウザでは音声が Opus になり、iPhone・QuickTime などでは音が出ないことがあるため、音声を WAV でも保存しました' : '。このブラウザは音声を書き出せないため、音声を WAV で別に保存しました（動画編集ソフトで重ねてください）';
      } else if (S.project.includeAudio !== false && !S.audio && S.project.audioName) txt.textContent += '。曲が読み込まれていないため音声なしです（「曲を読み込む」から読み込み直してください）';
    } else {
      const blob = await J.exportPNGZip({ plan: S.plan, project: proj, transparent: kind === 'pnga', layers: kind === 'pngl', onProgress, signal: ac.signal, range: exportRange() });
      txt.textContent = `完成 ${(blob.size / 1048576).toFixed(1)}MB`;
      await J.saveFile(baseName() + rangeSuffix() + (kind === 'pnga' ? '_alpha' : kind === 'pngl' ? '_layers' : '') + '_png.zip', blob);
    }
  } catch (e) {
    txt.textContent = 'エラー: ' + (e && e.message ? e.message : e);
    console.error(e);
    if (file) { try { await file.abort(); } catch (e2) {} }
  } finally {
    S.exporting = null; S.need = true;
    EXP_BTNS.forEach(id => { $(id).disabled = false; });
    try { if (wake) await wake.release(); } catch (e) {}
    codecNote();
  }
}
/* phones: the share sheet is the reliable way to put a video into Photos / Files (a download link often isn't) */
function offerShare(boxes, blob, name) {
  let f = null;
  try { f = new File([blob], name, { type: blob.type || 'video/mp4' }); } catch (e) { return; }
  if (!navigator.canShare || !navigator.share || !navigator.canShare({ files: [f] })) return;
  boxes.forEach(b => {
    const sh = b.querySelector('.exp-share'); if (!sh) return;
    sh.hidden = false;
    sh.onclick = async () => { try { await navigator.share({ files: [f], title: name }); } catch (e) {} };
  });
}

/* ---------------- tap sync ---------------- */
// start from any line: playback begins a little before that line, earlier lines keep their times
/* [JZ-CUSTOM] 第11条：点按パネルが開いている間は、その高さだけ吸顶ヘッダーを下げる */
function syncTapOffset() {
  const tp = $('tapPanel'), col = document.querySelector('.col-left');
  if (!col) return;
  col.style.setProperty('--jz-tap-h', tp && !tp.hidden ? tp.offsetHeight + 'px' : '0px');
}
function startTap(from = 0) {
  if (!S.plan.lines.length) return;
  from = J.clamp(from | 0, 0, S.plan.lines.length - 1);
  const opt = tapOpts();
  S.tap = { i: from, from, done: [], rate: opt.rate };
  if (!S.project.timing.lineTimes) S.project.timing.lineTimes = {};
  $('tapPanel').hidden = false; $('btnTap').setAttribute('aria-pressed', 'true');
  $('tapPanel').classList.remove('compact');
  syncTapOffset();
  $('tapRate').value = String(opt.rate); $('tapCount').checked = opt.count;
  const prev = from > 0 ? S.plan.lines[from - 1] : null, cur = S.plan.lines[from];
  const t0 = from === 0 ? 0 : Math.max(0, prev.start + 0.01, cur.start - 2.5);      // a little before the line, never before the previous one
  pause(); seek(t0); updateTap();
  $('tapBtn').focus();
  if (from > 0) toast(`${from + 1}行目からタップで同期します（${J.fmtTime(t0)} から再生）`);
  // カウントダウン: 3, 2, 1 — then the song starts
  const tap = S.tap;
  if (opt.count) {
    const el = $('tapCountNum'); let n = 3; tap.counting = true;
    const step = () => {
      if (S.tap !== tap) { el.hidden = true; return; }
      if (n === 0) { el.hidden = true; tap.counting = false; play(); return; }
      el.hidden = false; el.textContent = String(n--); tap.cd = setTimeout(step, 700);
    };
    step();
  } else play();
}
/* タップ同期の速さ・カウントダウン: remembered in this browser */
function tapOpts() {
  let o = null; try { o = JSON.parse(localStorage.getItem('jizura.tapOpts') || 'null'); } catch (e) {}
  const rate = o && [1, 0.75, 0.5].includes(+o.rate) ? +o.rate : 1;
  return { rate, count: !!(o && o.count) };
}
function saveTapOpts() {
  try { localStorage.setItem('jizura.tapOpts', JSON.stringify({ rate: +$('tapRate').value || 1, count: $('tapCount').checked })); } catch (e) {}
}
function tapNow() {
  if (!S.tap || S.tap.counting) return;         // not during the countdown
  const LT = S.project.timing.lineTimes, i = S.tap.i, t = +S.t.toFixed(3);
  S.tap.done.push({ i, had: LT[i] });
  LT[i] = t;
  // later lines tapped earlier (a previous pass) must not come before this one
  for (const k of Object.keys(LT)) if (+k > i && LT[k] <= t + 0.2) delete LT[k];
  S.tap.i++; S.tap.cl = i; S.tap.ck = 1;
  replan();
  if (S.tap.i >= S.plan.lines.length) stopTap(); else updateTap();
}
/* Tab during tap sync: the next cut of the line just tapped starts now (a line with several cuts) */
function tapCut() {
  if (!S.tap || S.tap.counting || S.tap.cl == null) return;
  const li = S.tap.cl, k = S.tap.ck | 0, ln = S.plan.lines[li];
  const n = S.plan.cuts.filter(c => c.line === li && J.LAYOUTS[c.layout] && !J.LAYOUTS[c.layout].special).length;
  if (!ln || k < 1 || k >= n) { toast('この行にはこれ以上カットがありません'); return; }
  const cur = S.project.overrides[li] || {}, ct = Object.assign({}, cur.cutTime || {});
  S.tap.done.push({ cut: true, li, k, had: ct[k] });
  ct[k] = +Math.max(0, S.t - ln.start).toFixed(3);
  setOv(li, { cutTime: ct });
  S.tap.ck = k + 1;
  replan(); updateTap();
}
function tapBack() {                    // 1つ戻る: undo the last tap and jump back a little
  if (!S.tap || !S.tap.done.length) return;
  const d = S.tap.done.pop(), LT = S.project.timing.lineTimes;
  if (d.cut) {
    const ct = Object.assign({}, (S.project.overrides[d.li] || {}).cutTime || {});
    if (d.had != null) ct[d.k] = d.had; else delete ct[d.k];
    setOv(d.li, { cutTime: Object.keys(ct).length ? ct : undefined });
    S.tap.cl = d.li; S.tap.ck = d.k;
  } else {
    if (d.had != null) LT[d.i] = d.had; else delete LT[d.i];
    S.tap.i = d.i;
    const prev = [...S.tap.done].reverse().find(x => !x.cut);   // cut taps go on after the line tapped before
    S.tap.cl = prev ? prev.i : null; S.tap.ck = 1 + S.tap.done.filter(x => x.cut && prev && x.li === prev.i).length;
  }
  replan(); updateTap();
  seek(Math.max(0, S.t - 3)); if (!S.playing) play();
}
function stopTap() {
  const slow = S.tap && S.tap.rate !== 1;
  if (S.tap && S.tap.cd) clearTimeout(S.tap.cd); $('tapCountNum').hidden = true; S.tap = null;
  if (slow && S.playing) seek(S.t);             // back to normal speed
  $('tapPanel').hidden = true; $('btnTap').setAttribute('aria-pressed', 'false'); syncTapOffset(); replan(); flushSave(); }
function updateTap() {
  const ln = S.plan.lines[S.tap.i];
  $('tapLine').textContent = ln ? `${S.tap.i + 1}. ${ln.interlude ? '〔間奏〕' : ln.text}` : '—';
  const bb = $('tapBack'); if (bb) bb.disabled = !S.tap.done.length;
  $('tapPanel').classList.toggle('compact', S.tap.done.length >= 3);  // 最初の数回が終わったら説明を畳んで、固定しても邪魔にならないように
  syncTapOffset();
}

/* ---------------- [JZ-CUSTOM] 第1条：スタイルの複数選択（おまかせで使うスタイルを絞る） ----------------
   39 個のスタイルを出所別に並べ、検索・全選・クリア・選択数表示を付ける。
   何も選ばなければ「すべて」、1 つならそれだけ、複数ならその中からランダムに選ぶ。
   スライダー等と同じく、段を編集しているときはその段の patch にだけ書き込む。 */
function themeStylesOf() {
  const P = editProj();
  return Array.isArray(P.themeStyles) ? P.themeStyles.filter(k => J.STYLES && J.STYLES[k]) : [];
}
function themeStyleGroups() {
  const order = J.STYLE_ORDER.filter(k => J.STYLES[k]);
  const base = J.BASE_STYLES || [];
  const groups = [
    { label: jzT('初版', 'First release', '初版', '初版'), keys: order.filter(k => base.includes(k)) },
    { label: jzT('ホラー', 'Horror', '恐怖', '恐怖'), keys: order.filter(k => J.STYLES[k].set === 'horror') },
    { label: jzT('追加分', 'Added', '追加', '追加'), keys: order.filter(k => J.STYLES[k].extra === true) },
    { label: jzT('各家綜合', 'Community', '各家綜合', '各家综合'), keys: order.filter(k => J.STYLES[k].set === 'merged') },
  ];
  return groups.filter(g => g.keys.length);
}
function themePickMarkup() {
  return themeStyleGroups().map(g => `<div class="tp-group"><div class="tp-group-h">${g.label}</div>`
    + g.keys.map(k => {
      const name = (J.STYLES[k] && J.STYLES[k].name) || k;
      return `<label class="tp-opt" data-key="${k}" title="${escapeHtml(name)}"><input type="checkbox" value="${k}"><span>${escapeHtml(name)}</span>${setBadges(J.STYLES[k])}</label>`;
    }).join('') + `</div>`).join('');
}
function themePickRoots() { return [...document.querySelectorAll('.theme-pick')]; }
function closeThemePicks() {
  themePickRoots().forEach(root => {
    const m = root.querySelector('.tp-menu'), b = root.querySelector('.tp-btn');
    if (m) m.hidden = true;
    if (b) b.setAttribute('aria-expanded', 'false');
  });
}
/* 選択状態を両方のスタイル選択 UI（行とカット見出し／かんたんパネル）へ反映する */
function updateThemePicks() {
  const sel = themeStylesOf();
  themePickRoots().forEach(root => {
    const btn = root.querySelector('.tp-btn'), cnt = root.querySelector('.tp-sel');
    if (btn) {
      btn.textContent = sel.length
        ? jzT(`スタイル：${sel.length} 件`, `Style: ${sel.length} selected`, `風格：已選 ${sel.length} 個`, `风格：已选 ${sel.length} 个`)
        : jzT('スタイル：すべて', 'Style: any', '風格：不限', '风格：不限');
      btn.classList.toggle('on', sel.length > 0);
    }
    if (cnt) cnt.textContent = `${sel.length} / ${J.STYLE_ORDER.filter(k => J.STYLES[k]).length}`;
    root.querySelectorAll('.tp-opt input').forEach(cb => { cb.checked = sel.includes(cb.value); });
  });
}
/* 選んだスタイルが必要とする出所スイッチを自動でオンにする（オフにはしない） */
function ensureSwitchesForStyles(keys) {
  const P = editProj();
  const on = [];
  const need = { extra: false, wa: false, horror: false, typo: false, kinetic: false, extra2: false, merged: false };
  for (const k of keys) {
    const s = J.STYLES[k] || {};
    if (s.extra) need.extra = true;
    if (s.wa) need.wa = true;
    if (s.x2) need.extra2 = true;
    if (s.set && need[s.set] !== undefined) need[s.set] = true;
  }
  for (const [k, want] of Object.entries(need)) {
    if (!want) continue;
    const isOn = k === 'extra' ? P.extra === true : k === 'wa' ? P.wa !== false : J.setOn(P, k);
    if (!isOn) { setGlobal(k, true); on.push(k); }
  }
  return on;
}
function applyThemeStyles(list, quiet) {
  let arr = [...new Set(list.filter(k => J.STYLES && J.STYLES[k]))];
  remember();
  setGlobal('themeStyles', arr.length ? arr : null);
  const turned = ensureSwitchesForStyles(arr);
  updateThemePicks();
  commit(); flushSave();
  if (!quiet && turned.length) {
    const names = { extra: jzT('追加分', 'Additions', '追加分', '追加分'), wa: jzT('和風', 'Japanese', '和風', '和风'), horror: jzT('ホラー', 'Horror', '恐怖', '恐怖'), typo: jzT('文字PV系', 'Text-PV', '文字PV系', '文字PV系'), kinetic: jzT('キネティック', 'Kinetic', '動態', '动态'), extra2: jzT('追加分2', 'Extra 2', '追加分2', '追加分2'), merged: jzT('各家綜合', 'Community', '各家綜合', '各家综合') };
    toast(jzT('選んだスタイルに必要な出所スイッチもオンにしました：', 'Also enabled the source switches this style needs: ', '已同時開啟所選風格需要的來源開關：', '已同时开启所选风格需要的来源开关：') + turned.map(k => names[k] || k).join('、'));
  }
}
function setThemeStyle(key, on) {
  const cur = themeStylesOf().slice();
  const i = cur.indexOf(key);
  if (on && i < 0) cur.push(key);
  if (!on && i >= 0) cur.splice(i, 1);
  applyThemeStyles(cur);
}
function filterThemePick(root, q) {
  q = (q || '').trim().toLowerCase();
  root.querySelectorAll('.tp-group').forEach(g => {
    let shown = 0;
    g.querySelectorAll('.tp-opt').forEach(opt => {
      const hit = !q || (opt.textContent || '').toLowerCase().includes(q) || (opt.dataset.key || '').toLowerCase().includes(q);
      opt.hidden = !hit;
      if (hit) shown++;
    });
    g.hidden = shown === 0;
  });
}
/* [JZ-CUSTOM] 左欄は overflow:auto なので、absolute のスタイル選択メニューは右端が切れて
   プレビュー側に隠れる。ボタンの画面座標から fixed の left/top を計算し、画面内に収める。 */
function placeThemePickMenu(root) {
  const menu = root.querySelector('.tp-menu'), btn = root.querySelector('.tp-btn');
  if (!menu || !btn || menu.hidden) return;
  const r = btn.getBoundingClientRect();
  const vw = window.innerWidth, vh = window.innerHeight, m = 8;
  menu.style.visibility = 'hidden';
  menu.style.left = '0px'; menu.style.top = '0px';
  const w = menu.offsetWidth, h = menu.offsetHeight;
  const left = Math.max(m, Math.min(r.left, vw - w - m));
  const top = Math.max(m, Math.min(r.bottom + 6, vh - h - m));
  menu.style.left = Math.round(left) + 'px';
  menu.style.top = Math.round(top) + 'px';
  menu.style.visibility = '';
}
function placeThemePickMenus() { themePickRoots().forEach(root => placeThemePickMenu(root)); }
function initThemePicks() {
  themePickRoots().forEach(root => {
    if (root.dataset.ready) return;
    root.dataset.ready = '1';
    root.innerHTML = `<button type="button" class="tp-btn" aria-expanded="false" title="${escapeHtml(jzT('おまかせで使うスタイルを選ぶ（未選択なら全スタイル）', 'Choose which styles random may use (none = all)', '選擇隨機可用的風格（未選則全部）', '选择随机可用的风格（未选则全部）'))}"></button>`
      + `<div class="tp-menu" hidden><input class="tp-search" type="search" placeholder="${escapeHtml(jzT('スタイル名で検索', 'Search styles', '搜尋風格名稱', '搜索风格名称'))}" aria-label="${escapeHtml(jzT('スタイル名で検索', 'Search styles', '搜尋風格名稱', '搜索风格名称'))}">`
      + `<div class="tp-actions"><button type="button" class="ghost small" data-tp="all">${jzT('すべて選択', 'Select all', '全選', '全选')}</button><button type="button" class="ghost small" data-tp="none">${jzT('クリア', 'Clear', '清空', '清空')}</button><span class="tp-sel mono"></span></div>`
      + `<div class="tp-list">${themePickMarkup()}</div></div>`;
    const btn = root.querySelector('.tp-btn'), menu = root.querySelector('.tp-menu');
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const open = menu.hidden;
      closeThemePicks();
      menu.hidden = !open;
      if (open) placeThemePickMenu(root);   // fixed 配置：開いた瞬間に位置を決める
      btn.setAttribute('aria-expanded', String(open));
    });
    menu.addEventListener('click', e => e.stopPropagation());
    root.querySelector('.tp-search').addEventListener('input', e => filterThemePick(root, e.target.value));
    root.querySelector('[data-tp="all"]').addEventListener('click', () => applyThemeStyles(J.STYLE_ORDER.filter(k => J.STYLES[k])));
    root.querySelector('[data-tp="none"]').addEventListener('click', () => applyThemeStyles([]));
    root.querySelectorAll('.tp-opt input').forEach(cb => cb.addEventListener('change', () => setThemeStyle(cb.value, cb.checked)));
  });
  document.addEventListener('click', closeThemePicks);
  // スクロールや画面サイズ変更でボタン位置が変わったら追従する
  document.addEventListener('scroll', () => placeThemePickMenus(), true);
  window.addEventListener('resize', () => placeThemePickMenus());
  updateThemePicks();
}

/* ---------------- [JZ-CUSTOM] 第13条：3 欄とプレビュー／トラックのドラッグ ----------------
   左右欄の幅・折りたたみ・プレビュー高さを localStorage に覚える。
   1180px 以下とスマホ表示では無効（CSS 側でも隠す）。 */
const LAYOUT_KEY = 'jizura.layout.v1';
const LAYOUT_DEF = { left: 280, right: 320, hideLeft: false, hideRight: false, previewH: null };
let layout = Object.assign({}, LAYOUT_DEF);
function layoutEnabled() {
  const app = $('app');
  return window.innerWidth > 1180 && !(app && app.classList.contains('is-mobile'));
}
function loadLayout() {
  try { const o = JSON.parse(localStorage.getItem(LAYOUT_KEY) || 'null'); if (o && typeof o === 'object') layout = Object.assign({}, LAYOUT_DEF, o); } catch (e) {}
}
function saveLayout() {
  try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch (e) {}
}
function applyLayout() {
  const work = document.querySelector('.work'), stage = document.querySelector('.col-stage');
  if (!work || !stage) return;
  work.style.setProperty('--jz-left', Math.round(layout.left) + 'px');
  work.style.setProperty('--jz-right', Math.round(layout.right) + 'px');
  work.classList.toggle('hide-left', !!layout.hideLeft);
  work.classList.toggle('hide-right', !!layout.hideRight);
  const hasH = layout.previewH != null;
  stage.classList.toggle('has-preview-h', hasH);
  if (hasH) stage.style.setProperty('--jz-preview-h', Math.round(layout.previewH) + 'px');
  const bl = $('btnColLeft'), br = $('btnColRight');
  if (bl) {
    bl.setAttribute('aria-pressed', String(!!layout.hideLeft));
    bl.title = layout.hideLeft ? jzT('左欄を表示', 'Show left column', '顯示左欄', '显示左栏') : jzT('左欄を隠す', 'Hide left column', '隱藏左欄', '隐藏左栏');
  }
  if (br) {
    br.setAttribute('aria-pressed', String(!!layout.hideRight));
    br.title = layout.hideRight ? jzT('右欄を表示', 'Show right column', '顯示右欄', '显示右栏') : jzT('右欄を隠す', 'Hide right column', '隱藏右欄', '隐藏右栏');
  }
}
function bindLayout() {
  loadLayout(); applyLayout();
  const work = document.querySelector('.work'), stage = document.querySelector('.col-stage');
  if (!work || !stage) return;
  const drag = (el, onMove) => {
    el.addEventListener('pointerdown', e => {
      if (!layoutEnabled() || e.button !== 0) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add('dragging');
      const move = ev => onMove(ev);
      const up = () => {
        el.classList.remove('dragging');
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        saveLayout(); sizeViewport(); drawTimeline();
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    });
  };
  const hL = work.querySelector('.col-resize[data-resize="left"]');
  if (hL) {
    drag(hL, ev => {
      const W = work.clientWidth, rw = layout.hideRight ? 0 : layout.right;
      const x0 = hL._x0 != null ? hL._x0 : (hL._x0 = ev.clientX, hL._l0 = layout.left);
      let v = hL._l0 + (ev.clientX - x0);
      v = Math.max(270, Math.min(420, v, W - rw - 480 - 12));
      layout.left = Math.max(270, v);
      applyLayout(); sizeViewport();
    });
    // pointerdown のたびに起点を取り直す
    hL.addEventListener('pointerdown', e => { hL._x0 = e.clientX; hL._l0 = layout.left; }, true);
    hL.addEventListener('dblclick', () => { layout.left = LAYOUT_DEF.left; applyLayout(); saveLayout(); sizeViewport(); });
  }
  const hR = work.querySelector('.col-resize[data-resize="right"]');
  if (hR) {
    drag(hR, ev => {
      const W = work.clientWidth, lw = layout.hideLeft ? 0 : layout.left;
      let v = hR._r0 - (ev.clientX - hR._x0);
      v = Math.max(280, Math.min(460, v, W - lw - 480 - 12));
      layout.right = Math.max(280, v);
      applyLayout(); sizeViewport();
    });
    hR.addEventListener('pointerdown', e => { hR._x0 = e.clientX; hR._r0 = layout.right; }, true);
    hR.addEventListener('dblclick', () => { layout.right = LAYOUT_DEF.right; applyLayout(); saveLayout(); sizeViewport(); });
  }
  const sp = $('stageSplit');
  if (sp) {
    drag(sp, ev => {
      const vp = $('viewport');
      const h0 = sp._h0 != null ? sp._h0 : (sp._h0 = vp.getBoundingClientRect().height);
      const maxH = Math.max(180, stage.clientHeight - 140);
      layout.previewH = Math.max(180, Math.min(maxH, h0 + ev.clientY - sp._y0));
      applyLayout(); sizeViewport(); drawTimeline();
    });
    sp.addEventListener('pointerdown', e => { sp._y0 = e.clientY; sp._h0 = $('viewport').getBoundingClientRect().height; }, true);
    sp.addEventListener('dblclick', () => { layout.previewH = null; applyLayout(); saveLayout(); sizeViewport(); drawTimeline(); });
  }
  const bl = $('btnColLeft'), br = $('btnColRight');
  if (bl) bl.addEventListener('click', () => { layout.hideLeft = !layout.hideLeft; applyLayout(); saveLayout(); sizeViewport(); drawTimeline(); });
  if (br) br.addEventListener('click', () => { layout.hideRight = !layout.hideRight; applyLayout(); saveLayout(); sizeViewport(); drawTimeline(); });
}

/* ---------------- sync all inputs from project ---------------- */
function syncUI() {
  $('songTitle').value = S.project.title || ''; $('songArtist').value = S.project.artist || '';
  $('lyrics').value = S.project.lyrics;
  $('bpm').value = S.project.timing.bpm > 0 ? S.project.timing.bpm : '';
  $('bpm').placeholder = S.audio ? `自動 ${S.audio.bpm}` : 'なし';
  $('offset').value = S.project.timing.offset ?? 0.4;
  $('lineScale').value = S.project.timing.lineScale ?? 1;
  $('snap').checked = !!S.project.timing.snap;
  const P = editProj();
  document.querySelectorAll('.wa-toggle').forEach(el => { el.checked = P.wa !== false; });
  document.querySelectorAll('.extra-toggle').forEach(el => { el.checked = P.extra === true; });
  for (const set of J.SET_ORDER) document.querySelectorAll('.' + set + '-toggle').forEach(el => { el.checked = J.setOn(P, set); });
  document.querySelectorAll('.unify-toggle').forEach(el => { el.checked = P.unify === true; });
  document.querySelectorAll('.typeset-toggle').forEach(el => { el.checked = P.typeset === true; });
  $('lyricLang').value = J.LANG_LABEL[S.project.lang] ? S.project.lang : 'auto'; langNote();
  updateThemePicks();
  renderFontRoles(); renderColors(); renderFx(); renderTech(); syncOut(); drawStyleGrid(); drawSectionBar();
}

/* ---------------- wiring ---------------- */
function bind() {
  $('lyrics').addEventListener('input', e => { S.project.lyrics = e.target.value; replanSoon(260); });
  // [JZ-CUSTOM] 入力中は間奏行を自動挿入しないので、フォーカスが外れたら反映する
  $('lyrics').addEventListener('blur', () => replanSoon(0));
  $('lyricLang').addEventListener('change', e => {
    remember();
    S.project.lang = e.target.value; replan(); renderFontRoles(); commit(); flushSave();
    const l = J.resolveLang(S.project);
    toast((S.project.lang === 'auto' ? '歌詞の言語：自動判定 → ' : '歌詞の言語：') + J.LANG_LABEL[l]);
  });
  $('songTitle').addEventListener('input', e => { S.project.title = e.target.value; replanSoon(300); });
  $('songArtist').addEventListener('input', e => { S.project.artist = e.target.value; replanSoon(300); });
  $('btnSyntax').addEventListener('click', e => { const s = $('syntax'); s.hidden = !s.hidden; e.target.setAttribute('aria-expanded', String(!s.hidden)); });
  $('bpm').addEventListener('change', e => { S.project.timing.bpm = Math.max(0, parseFloat(e.target.value) || 0); replan(); });
  $('offset').addEventListener('change', e => { S.project.timing.offset = Math.max(0, parseFloat(e.target.value) || 0); replan(); });
  $('lineScale').addEventListener('change', e => { S.project.timing.lineScale = J.clamp(parseFloat(e.target.value) || 1, 0.3, 4); replan(); });
  $('snap').addEventListener('change', e => { S.project.timing.snap = e.target.checked; replan(); });
  $('btnResetTimes').addEventListener('click', () => { S.project.timing.lineTimes = {}; replan(); });
  $('audioFile').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (f) loadAudioFile(f); });
  $('btnTap').addEventListener('click', () => (S.tap ? stopTap() : startTap()));
  $('tapBtn').addEventListener('click', tapNow);
  $('tapRate').addEventListener('change', () => {
    saveTapOpts();
    if (!S.tap) return;
    S.tap.rate = +$('tapRate').value || 1;
    if (S.playing) seek(S.t);                 // restart at the new speed from where it is
    $('tapBtn').focus();
  });
  $('tapCount').addEventListener('change', () => { saveTapOpts(); $('tapBtn').focus(); });
  $('tapStop').addEventListener('click', () => { pause(); stopTap(); });
  $('btnPlay').addEventListener('click', () => (S.playing ? pause() : play()));
  const cutPickAuto = $('cutPickAuto'), cutPickClose = $('cutPickClose');
  if (cutPickClose) cutPickClose.addEventListener('click', () => { closeCutPick(); updateCutInfo(); });
  if (cutPickAuto) cutPickAuto.addEventListener('click', () => {
    if (!cutPick.g) return;
    setCutTech(cutPick.line, cutPick.k, cutPick.g, '');
    replan(); autoLockLine(cutPick.line); commit();
  });
  $('btnLoop').addEventListener('click', () => {
    S.loopBefore = null;          // 手動で切り替えたら一時的な行ループの記憶は捨てる
    const i = LOOP_CYCLE.indexOf(S.loop);
    S.loop = LOOP_CYCLE[(i < 0 ? 0 : i + 1) % LOOP_CYCLE.length];
    syncLoopBtn(); S.need = true;
  });
  // [JZ-CUSTOM] 行クリックの一時的な行ループは、行以外（ページの他の部分）をクリックしたら元のモードへ戻す。
  // もともと行ループだった場合は記憶していないので、そのまま行ループのまま。
  document.addEventListener('click', e => {
    if (S.loopBefore == null) return;
    if (e.target.closest && (e.target.closest('#lineList li') || e.target.closest('#btnLoop'))) return;
    S.loop = S.loopBefore; S.loopBefore = null; syncLoopBtn(); S.need = true;
  });
  $('btnShuffle').addEventListener('click', () => {
    if (S.exporting || S.tap) return;
    confirmRandom('shuffle').then(ok => {
      if (!ok) return;
      remember(); S.project.seed = (Math.random() * 1e9) | 0; syncSeedField(); replan(); commit();
    });
  });
  const sc = $('scrub');
  sc.addEventListener('input', () => { S.scrubbing = true; TL.follow = true; seek(sc.value / 10000 * S.plan.duration); });
  sc.addEventListener('change', () => { S.scrubbing = false; });
  const tl = $('timeline');
  let drag = false, raf = 0, barDrag = null;
  tl.addEventListener('pointerdown', e => {
    tl.setPointerCapture(e.pointerId);
    if (!S.tap && !S.exporting && tlBarAt(e)) {              // 拖动底部横向滚动条（手動移動は自動追従より優先）
      TL.follow = false; barDrag = { x: e.clientX, off: TL.off }; tl.style.cursor = 'grabbing'; drawTimeline(); return;
    }
    const hit = S.tap || S.exporting ? null : tlNear(e);
    if (hit) {
      if (hit.kind === 'end') TL.dragEnd = hit.i; else TL.drag = hit.i;
      S.tlDrag = true;                                   // ドラッグ中は歌詞への自動挿入を止める
      pause(); tl.style.cursor = 'ew-resize'; return;
    }
    drag = true; timelineSeek(e); revealRowAtPlayhead();
  });
  tl.addEventListener('pointermove', e => {
    if (barDrag) {
      const { D } = tlView(), w = tl.clientWidth || 1;
      TL.off = barDrag.off + (e.clientX - barDrag.x) / w * D;
      tlView(); drawTimeline(); return;
    }
    if (TL.drag >= 0) { const ev = { clientX: e.clientX, clientY: e.clientY, shiftKey: e.shiftKey }; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => tlDragTo(TL.drag, ev)); return; }
    if (TL.dragEnd >= 0) { const ev = { clientX: e.clientX, clientY: e.clientY }; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => tlEndTo(TL.dragEnd, ev)); return; }
    if (drag) { timelineSeek(e); return; }
    const hv = tlNear(e), key = hv ? hv.kind + hv.i : '';
    if (key !== TL.hoverKey) {
      TL.hoverKey = key;
      TL.hover = hv && hv.kind === 'start' ? hv.i : -1;
      TL.hoverEnd = hv && hv.kind === 'end' ? hv.i : -1;
      tl.style.cursor = hv ? 'ew-resize' : 'pointer'; drawTimeline();
    }
  });
  const endDrag = () => {
    if (barDrag) { barDrag = null; tl.style.cursor = 'pointer'; drawTimeline(); }
    const wasDrag = S.tlDrag;
    const dragI = TL.drag, dragEndI = TL.dragEnd;
    S.tlDrag = false;                                   // まず解除してから 1 回だけ再計算（松手後に 1 行だけ補う）
    if (TL.drag >= 0 || TL.dragEnd >= 0) {
      TL.drag = -1; TL.dragEnd = -1;
      if (wasDrag) { replan(); const li = dragEndI >= 0 ? dragEndI : dragI; if (li >= 0) autoLockLine(li); commit(); }
      else { flushSave(); renderLines(); drawTimeline(); }
    }
    drag = false;
  };
  tl.addEventListener('pointerup', endDrag); tl.addEventListener('pointercancel', endDrag);
  tl.addEventListener('pointerleave', () => { if ((TL.hover >= 0 || TL.hoverEnd >= 0) && TL.drag < 0 && TL.dragEnd < 0) { TL.hover = -1; TL.hoverEnd = -1; TL.hoverKey = ''; drawTimeline(); } });
  // [JZ-CUSTOM] 右クリック：メニューを開く（直接挿入は誤爆しやすいので廃止）
  tl.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (S.exporting || S.tap) return;
    const t = tlTime(e);
    const r = tl.getBoundingClientRect(), { vd, off } = tlView();
    const xAt = tm => (tm - off) / vd * r.width;
    // ポインタ付近（8px）の分段標
    let mark = 0;
    J.sectionsOf(S.project).forEach((s, k) => {
      const ln = S.plan.lines[s.line];
      if (ln && Math.abs(xAt(ln.start) - (e.clientX - r.left)) <= 8) mark = k + 1;
    });
    // ポインタ位置の分镜（分镜操作用）と、最寄りの行（段の判定用）
    const cut = J.cutAt(S.plan, t);
    let ni = 0, nd = Infinity;
    for (const ln of S.plan.lines) { const d = Math.abs(ln.start - t); if (d < nd) { nd = d; ni = ln.index; } }
    const sec = mark || J.sectionIndexAt(S.project, ni);
    const best = insertSectionTarget(t);
    const dup = best > 0 && secList().some(s => s.line === best);
    const items = [];
    if (sec > 0) {
      items.push({ label: jzT(`「${secName(sec)}」を編集`, `Edit ${secName(sec)}`, `編輯${secName(sec)}`, `编辑${secName(sec)}`), act: () => enterSection(sec) });
      items.push({
        label: jzT(`「${secName(sec)}」の区切りを削除…`, `Delete divider of ${secName(sec)}…`, `刪除${secName(sec)}的分段標…`, `删除${secName(sec)}的分段标…`),
        danger: true,
        hint: jzT('歌詞やカットは消えません。前後のスタイルを選べます', 'Lyrics and cuts stay; pick which look to keep', '不會刪除歌詞或分鏡；可選擇保留哪段風格', '不会删除歌词或分镜；可选择保留哪段风格'),
        act: () => confirmDeleteSection(sec),
      });
      items.push({ sep: true });
    }
    items.push({
      label: best > 0
        ? jzT(`第${best + 1}行に段を挿入`, `Insert section at line ${best + 1}`, `在第 ${best + 1} 行插入分段`, `在第 ${best + 1} 行插入分段`)
        : jzT('ここに段を挿入', 'Insert section here', '在此插入分段', '在此插入分段'),
      disabled: best < 0 || dup,
      hint: dup
        ? jzT('この行はすでに段の先頭です', 'This line already starts a section', '這一行已經是分段起點', '这一行已经是分段起点')
        : jzT('最も近い行の頭に合わせます', 'Snaps to the nearest line start', '吸附到最近的整行行首', '吸附到最近的整行行首'),
      act: () => insertSectionAt(t),
    });
    if (cut) {
      items.push({ sep: true });
      items.push({
        label: jzT(`カット #${String(cut.index + 1).padStart(2, '0')} の頭へ移動`,
          `Go to cut #${String(cut.index + 1).padStart(2, '0')}`,
          `跳到分鏡 #${String(cut.index + 1).padStart(2, '0')} 開頭`,
          `跳到分镜 #${String(cut.index + 1).padStart(2, '0')} 开头`),
        act: () => seek(cut.start + 0.001),
      });
      const canRoll = lyricCutK(cut) >= 0;
      items.push({
        label: jzT('このカットを抽選し直す', 'Reroll this cut', '重抽這個分鏡', '重抽这个分镜'),
        disabled: !canRoll,
        hint: canRoll
          ? jzT('このカットのレイアウトと動きだけを抽選し直します', 'Rerolls only the layout and motion of this cut', '只重抽這個分鏡的布局與動作', '只重抽这个分镜的布局与动作')
          : jzT('このカットは抽選できません（タイトル・間奏など）', 'This cut cannot be rerolled (title, interlude, etc.)', '這個分鏡不能抽選（標題／間奏等）', '这个分镜不能抽选（标题/间奏等）'),
        act: () => { seek(cut.start + 0.001); rerollCurrentCut('shuffle'); },
      });
    }
    openCtxMenu(e.clientX, e.clientY, items);
  });
  // [JZ-CUSTOM] 剪映式三键分工：Ctrl+滚轮=缩放（锚点=指针），Alt/普通/Shift+滚轮=横向平移
  tl.addEventListener('wheel', e => {
    e.preventDefault();
    const { vd } = tlView();
    if (e.ctrlKey || e.metaKey) { tlZoomTo(TL.z * Math.exp(-e.deltaY * 0.0025), tlTime(e)); return; }
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    TL.follow = false;                                       // 手動で横移動したら、再生中でも追従しない
    TL.off += d / (tl.clientWidth || 1) * vd; tlView(); drawTimeline();
  }, { passive: false });
  $('tlIn').addEventListener('click', () => tlZoom(1.6));
  $('tlOut').addEventListener('click', () => tlZoom(1 / 1.6));
  $('tlFit').addEventListener('click', () => { TL.z = 1; TL.off = 0; syncTlZoomUI(); drawTimeline(); });
  // [JZ-CUSTOM] 缩放滑杆：对数刻度，拖动即以播放头为锚点缩放
  const tz = $('tlZoom');
  if (tz) tz.addEventListener('input', () => {
    const maxZ = tlMaxZ();
    tlZoomTo(maxZ <= 1.0001 ? 1 : Math.pow(maxZ, tz.value / 1000));
  });
  // [JZ-CUSTOM] 预览区 Ctrl+滚轮 = 缩放画面显示（仅视图，不影响导出）
  const vpEl = $('viewport'), vCanvas = $('view');
  let viewZ = 1;
  vpEl.addEventListener('wheel', e => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    const r = vCanvas.getBoundingClientRect();
    viewZ = J.clamp(viewZ * Math.exp(-e.deltaY * 0.0016), 1, 4);
    if (viewZ <= 1.001) { vCanvas.style.transform = ''; vCanvas.style.transformOrigin = ''; return; }
    vCanvas.style.transformOrigin = `${((e.clientX - r.left) / r.width * 100).toFixed(1)}% ${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`;
    vCanvas.style.transform = `scale(${viewZ.toFixed(3)})`;
  }, { passive: false });
  $('btnUndoEdit').addEventListener('click', () => edGo(-1));
  $('tapBack').addEventListener('click', tapBack);
  bindRangeUI();
  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    document.querySelectorAll('.tabpane').forEach(p => { p.hidden = p.dataset.pane !== b.dataset.tab; });
    if (b.dataset.tab === 'out') codecNote();
    if (b.dataset.tab === 'tech') kickPreviewLoop();
    loadThumbFonts();
  }));
  $('fxFlash').addEventListener('change', e => { setFx('flash', e.target.checked); replan(); });
  $('techFilter').addEventListener('input', () => renderTech());
  // [JZ-CUSTOM] タグ絞り込みの開閉（外側クリックでも閉じる）
  const tagBtn = $('tagBtn'), tagMenu = $('tagMenu');
  if (tagBtn && tagMenu) {
    tagBtn.addEventListener('click', e => {
      e.stopPropagation();
      const open = tagMenu.hidden;
      tagMenu.hidden = !open;
      if (open) placeTagMenu();            // fixed 配置：開いた瞬間にボタン下（入らなければ上）へ
      tagBtn.setAttribute('aria-expanded', String(open));
    });
    tagMenu.addEventListener('click', e => e.stopPropagation());
    document.addEventListener('click', () => { if (!tagMenu.hidden) { tagMenu.hidden = true; tagBtn.setAttribute('aria-expanded', 'false'); } });
    // スクロールや画面サイズ変更でボタン位置が変わったら追従する
    document.addEventListener('scroll', () => { if (!tagMenu.hidden) placeTagMenu(); }, true);
    window.addEventListener('resize', () => { if (!tagMenu.hidden) placeTagMenu(); });
  }
  const setSwitch = (cls, key, on, msgOn, msgOff) => document.querySelectorAll('.' + cls).forEach(el => el.addEventListener('change', e => {
    remember();
    setGlobal(key, e.target.checked);
    document.querySelectorAll('.' + cls).forEach(x => { x.checked = e.target.checked; });
    renderTech(); drawStyleGrid(); replan(); commit(); flushSave();
    toast(e.target.checked ? msgOn : msgOff);
  }));
  setSwitch('extra-toggle', 'extra', true, '追加分の演出：使う', '追加分の演出：使わない（最初の公開版の演出だけ）');
  setSwitch('wa-toggle', 'wa', true, '和風の演出：使う', '和風の演出：使わない（おまかせ・シャッフルで選ばれません）');
  setSwitch('typo-toggle', 'typo', true, '文字PV系の部品：使う', '文字PV系の部品：使わない（おまかせ・シャッフルで選ばれません）');
  setSwitch('kinetic-toggle', 'kinetic', true, 'キネティックの部品：使う', 'キネティックの部品：使わない（おまかせ・シャッフルで選ばれません）');
  setSwitch('extra2-toggle', 'extra2', true, '追加分2の演出：使う', '追加分2の演出：使わない');
  setSwitch('merged-toggle', 'merged', true, '各家綜合の演出：使う', '各家綜合の演出：使わない');
  setSwitch('horror-toggle', 'horror', true, 'ホラーの演出：使う（おまかせの雰囲気に「ホラー」が加わります）', 'ホラーの演出：使わない');
  setSwitch('unify-toggle', 'unify', true, '統一感：オン（パートごとにそろえ、キメ・モーフ・太さも使います）', '統一感：オフ');
  setSwitch('typeset-toggle', 'typeset', true, '文字整列：オン（字間・助詞・英字・0.2秒先・効果控えめ）', '文字整列：オフ');
  $('fxKoma').addEventListener('change', e => { const k = +e.target.value; setFx('koma', k); setFx('onTwos', k > 0); setGlobal('mood', null); replan(); });
  $('fxHud').addEventListener('change', e => { setFx('hud', e.target.value); replan(); });
  $('fxHideNo').addEventListener('change', e => { remember(); setFx('hideNo', e.target.checked); replan(); commit(); });
  $('fxHideTime').addEventListener('change', e => { remember(); setFx('hideTime', e.target.checked); replan(); commit(); });
  $('seed').addEventListener('change', e => { const v = parseInt(e.target.value, 10) || 0; if (S.editSection > 0) { const s = curSec(); if (s) s.seed = v; } else S.project.seed = v; syncSeedField(); replan(); });
  $('btnSeed').addEventListener('click', () => { rerollSeed().then(ok => { if (ok) replan(); }); });
  const colorToggle = (flag, keys) => e => {
    remember();
    const P = editProj(), c = P.colors;
    setColor(flag, e.target.checked);
    if (e.target.checked) { const sc0 = J.STYLES[P.style].schemes[0]; keys.forEach(([k]) => { if (!c[k]) setColor(k, sc0[k]); }); }
    renderColors(); replan(); commit();
  };
  $('colorOn').addEventListener('change', colorToggle('enabled', BASE_KEYS));
  $('accentOn').addEventListener('change', colorToggle('accentOn', ACCENT_KEYS));
  $('btnRandPalette').addEventListener('click', randomPalette);
  $('btnAddFont').addEventListener('click', () => {
    const name = $('localFont').value.trim(); if (!name) return;
    const key = 'local_' + name.replace(/\s+/g, '_');
    const weight = /bold|太|black|heavy|w[6-9]|[6-9]00/i.test(name) ? 700 : 400;
    J.addUserFont(key, name + '（PC）', name, weight);
    S.project.userFonts = (S.project.userFonts || []).filter(u => u.key !== key).concat([{ key, label: name + '（PC）', family: name, weight }]);
    setFont('display', key); $('localFont').value = '';
    fontKey = ''; renderFontRoles(); replan();
  });
  $('fontFile').addEventListener('change', async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try {
      const uf = await J.loadFontFile(f);
      S.project.userFonts = (S.project.userFonts || []).filter(x => x.key !== uf.key).concat([uf]);
      setFont('display', uf.key); fontKey = ''; renderFontRoles(); replan(); flushSave();
    }
    catch (err) { showMsg('フォントを読み込めませんでした'); setTimeout(() => showMsg(null), 2500); }
  });
  ['outAspect', 'eAspect'].forEach(id => $(id).addEventListener('change', e => { S.project.aspect = e.target.value; syncOut(); replan(); codecNote(); }));
  ['outRes', 'eRes'].forEach(id => $(id).addEventListener('change', e => { S.project.res = +e.target.value; syncOut(); autosave(); codecNote(); }));
  ['outFps', 'eFps'].forEach(id => $(id).addEventListener('change', e => { S.project.fps = +e.target.value; syncOut(); replan(); codecNote(); }));
  $('outQuality').addEventListener('change', e => { S.project.quality = e.target.value; autosave(); });
  ['outKey', 'eKey'].forEach(id => $(id).addEventListener('change', e => {
    S.project.keyBg = e.target.value; syncOut(); replan(); flushSave();
    const k = J.keyMode(S.project);
    toast(k ? `背景：${k === 'green' ? 'グリーンバック' : 'ブラックバック'}（白い文字と演出だけ）` : '背景：通常（スタイルの配色）');
  }));
  $('outAudio').addEventListener('change', e => { S.project.includeAudio = e.target.checked; autosave(); });
  document.querySelectorAll('.centerDirSel').forEach(el => el.addEventListener('change', e => {
    setGlobal('centerDir', e.target.value); syncOut(); replan(); commit(); flushSave();
    toast(e.target.value === 'lr' ? '縦長の画面：左右に分けます' : '縦長の画面：上下に分けます');
  }));
  ['outCenter', 'eCenter'].forEach(id => $(id).addEventListener('change', e => {
    setGlobal('centerFree', e.target.checked); syncOut(); replan(); commit(); flushSave();
    const tall = S.plan.H > S.plan.W * 1.1 && editProj().centerDir !== 'lr';
    toast(e.target.checked ? `中央を空けました：文字と演出を${tall ? '上下' : '左右'}に置きます` : '中央を空けるのをやめました');
  }));
  $('btnMP4').addEventListener('click', () => runExport('mp4'));
  ['btnMP4File', 'eMP4File'].forEach(id => $(id).addEventListener('click', () => runExport('mp4file')));
  $('btnPNG').addEventListener('click', () => runExport('png'));
  $('btnPNGA').addEventListener('click', () => runExport('pnga'));
  $('btnPNGL').addEventListener('click', () => runExport('pngl'));
  $('ePNG').addEventListener('click', () => runExport('png'));
  $('ePNGA').addEventListener('click', () => runExport('pnga'));
  $('ePNGL').addEventListener('click', () => runExport('pngl'));
  document.querySelectorAll('.exp-cancel').forEach(b => b.addEventListener('click', () => { if (S.exporting) S.exporting.abort(); }));
  $('eMP4').addEventListener('click', () => runExport('mp4'));
  // かんたんモード
  $('modeEasy').addEventListener('click', () => setMode('easy'));
  $('modeMobile').addEventListener('click', () => setMode('mobile'));
  $('btnOmakaseTop').addEventListener('click', omakase);
  $('btnMenu').addEventListener('click', () => { const on = !$('app').classList.contains('menu-open'); $('app').classList.toggle('menu-open', on); $('btnMenu').setAttribute('aria-expanded', String(on)); mobileBar(); });
  document.querySelectorAll('.sec > .sec-h h2').forEach(h => h.addEventListener('click', () => { if (S.mode === 'mobile') h.closest('.sec').classList.toggle('fold'); }));
  if (window.ResizeObserver) new ResizeObserver(mobileBar).observe(document.querySelector('.bar'));
  $('modePro').addEventListener('click', () => setMode('pro'));
  $('btnOmakase').addEventListener('click', omakase);
  $('btnOmakaseBig').addEventListener('click', omakase);
  ['btnPrev', 'btnPrev2'].forEach(id => $(id).addEventListener('click', () => histGo(-1)));
  ['btnNext', 'btnNext2'].forEach(id => $(id).addEventListener('click', () => histGo(1)));
  $('eStyle').addEventListener('click', () => rerollPart('style'));
  $('eMood').addEventListener('click', () => rerollPart('mood'));
  $('eCut').addEventListener('click', () => rerollPart('cut'));
  $('ePalette').addEventListener('click', () => { randomPalette(); restartPreview(); });
  // 利用について（出力物の権利・ライセンス）
  const dlg = $('termsDlg');
  const openTerms = () => { if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', ''); };
  document.querySelectorAll('.terms-open').forEach(b => b.addEventListener('click', openTerms));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close ? dlg.close() : dlg.removeAttribute('open'); });   // click on the backdrop
  $('btnSave').addEventListener('click', async () => {
    const obj = Object.assign({}, S.project, { appVersion: '@VERSION@' });
    // 把本浏览器里保存的原始音频一并写进项目文件，换电脑/换浏览器打开时无需重新选歌
    if (S.project.audioName) {
      let bundled = false;
      try {
        const song = J.loadSong ? await J.loadSong() : null;
        if (song && song.name === S.project.audioName) {
          toast('曲を同梱しています…');
          await new Promise(r => requestAnimationFrame(r));   // 让提示先画出来，再做体积较大的序列化
          obj.audioData = await fileToDataURL(song);
          bundled = true;
        }
      } catch (e) {}
      if (!bundled) toast('曲が見つかりません：' + S.project.audioName);   // 本机也没有原始音频，只能导出工程本身
    }
    J.saveFile(baseName() + '.jizura.json', JSON.stringify(obj, null, 1));
  });
  $('btnAE').addEventListener('click', () => J.saveFile(baseName() + rangeSuffix() + '_ae.json', JSON.stringify(J.planForAE(S.plan, S.project, exportRange()), null, 1)));
  audioNameDefault = $('audioName').textContent;
  $('btnClearLyrics').addEventListener('click', clearLyrics);
  $('fileLrc').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; openLyricFile(f); });
  ['btnLRC', 'eLRC'].forEach(id => $(id).addEventListener('click', saveLrc));
  $('btnReset').addEventListener('click', () => {
    const dlg = $('resetDlg');
    if (!dlg || typeof dlg.showModal !== 'function') { if (window.confirm('歌詞・曲・設定・履歴をすべて消して、最初の状態に戻します。元に戻すことはできません。')) resetAll(); return; }
    dlg.returnValue = ''; dlg.showModal();
  });
  $('resetDlg').addEventListener('close', () => { if ($('resetDlg').returnValue === 'reset') resetAll(); });
  $('fileProject').addEventListener('change', async e => { const f = e.target.files && e.target.files[0]; await openProjectFile(f); e.target.value = ''; });
  document.addEventListener('keydown', e => {
    const tag = (e.target && e.target.tagName) || '';
    const typing = /INPUT|TEXTAREA|SELECT/.test(tag) && e.target.type !== 'range' && e.target.type !== 'checkbox';
    if (S.tap && (e.code === 'Space' || e.code === 'Enter') && !typing) { e.preventDefault(); tapNow(); return; }
    if (S.tap && e.code === 'Escape') { pause(); stopTap(); return; }
    if (S.tap && e.code === 'Backspace' && !typing) { e.preventDefault(); tapBack(); return; }
    if (S.tap && e.code === 'Tab' && !typing) { e.preventDefault(); tapCut(); return; }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && !typing && !S.tap) { e.preventDefault(); edGo(e.shiftKey ? 1 : -1); return; }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY' && !typing && !S.tap) { e.preventDefault(); edGo(1); return; }
    if (typing || $('termsDlg').open || $('resetDlg').open) return;
    if (e.code === 'Space') { e.preventDefault(); S.playing ? pause() : play(); }
    else if (e.code === 'ArrowRight') seek(S.t + (e.shiftKey ? 1 : 1 / S.plan.fps));
    else if (e.code === 'ArrowLeft') seek(S.t - (e.shiftKey ? 1 : 1 / S.plan.fps));
    else if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey && !e.altKey && !S.exporting) { e.preventDefault(); omakase(); }
    else if (e.code === 'KeyD' && !e.metaKey && !e.ctrlKey && !e.altKey) { const i = lineAtPlayhead(); if (i >= 0) { e.preventDefault(); rerollLine(i); } }
    else if (e.code === 'KeyL' && !e.metaKey && !e.ctrlKey && !e.altKey) { const i = lineAtPlayhead(); if (i >= 0) { e.preventDefault(); toggleLineLock(i); } }
  });
  window.addEventListener('resize', () => { sizeViewport(); drawTimeline(); });
  if (window.ResizeObserver) new ResizeObserver(() => { sizeViewport(); drawTimeline(); }).observe($('viewport'));
  bindFollow();
  bindDrop();
}

/* lyric file (.lrc / .txt, or .srt / .vtt subtitles): from the file input or dropped on the window */
async function openLyricFile(f) {
  if (!f || S.tap || S.exporting) return;
  if (f.size > 2e6) { toast('LRC ファイルが大きすぎます'); return; }
  let text = '';
  try { const buf = await f.arrayBuffer(); try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e2) { text = new TextDecoder('shift_jis').decode(buf); } }
  catch (err) { toast('LRC を読み込めませんでした'); return; }
  if (S.project.lyrics.trim() && !window.confirm('今の歌詞を LRC の内容に置き換えます（行ごとの時刻・指定・書き出す範囲も消えます。「元に戻す」で戻せます）。よろしいですか？')) return;
  // SRT / WebVTT subtitles: each block becomes a timed line, and a pause after a block's end time becomes an interlude
  if (J.isSubtitleText(text)) { const sub = J.srtToLyrics(text); if (!sub) { toast('LRC を読み込めませんでした'); return; } loadLrc(sub.lyrics, sub); }
  else loadLrc(text);
}
/* saved project (.json) */
/* 项目文件自带歌曲：导出时把音频转成 data URL 写进 json，打开时原样还原。
   音频只存在于导出文件里，不放进 S.project —— 否则 localStorage 自动保存会被大文件撑爆。 */
function fileToDataURL(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(file);
  });
}
function dataURLToFile(dataUrl, name) {
  const s = String(dataUrl);
  const comma = s.indexOf(',');
  if (comma < 0) throw new Error('bad audio data');
  const mime = s.slice(5, comma).split(';')[0] || 'audio/mpeg';
  const bin = atob(s.slice(comma + 1));
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new File([u8], name || 'song', { type: mime });
}
async function openProjectFile(f) {
  if (!f || S.exporting) return;
  try {
    const raw = JSON.parse(await f.text());
    const audioData = typeof raw.audioData === 'string' ? raw.audioData : null;
    delete raw.audioData;                                   // 音频不进入工程数据，避免被自动保存带走
    const prevSong = S.project && S.project.audioName;
    const np = mergeProject(raw);
    if (S.tap) stopTap();
    pause();
    S.project = np; S.editSection = 0; lastLyricKeys = null;
    // another project: undo and 前の案 / 次の案 belonged to the old one
    edInit(); H.list = []; H.i = -1;
    // 先还原歌曲：镜头切分依赖曲子的时长与节拍，必须让随后的 replan 用真实音频，
    // 否则镜头数/位置与保存时不同，每镜头的手动设置（cutTech 等）就会错位回「自动」
    if (audioData) {
      try {
        const song = dataURLToFile(audioData, np.audioName || 'song');
        if (J.saveSong) J.saveSong(song);                   // 写回本浏览器，之后刷新页面也能恢复
        await loadAudioFile(song, true);
      } catch (e) { S.audio = null; }
    } else if (np.audioName && np.audioName !== prevSong) {
      const cached = J.loadSong ? await J.loadSong() : null;
      if (cached && cached.name === np.audioName) await loadAudioFile(cached, true);
      else { S.audio = null; $('audioName').textContent = np.audioName; toast('曲が見つかりません：' + np.audioName); }
    }
    syncUI(); replan(); restoreFonts(); commit(); updateEditBtns(); flushSave();
  }
  catch (err) { showMsg('プロジェクトを読み込めませんでした'); setTimeout(() => showMsg(null), 2500); }
}
/* files dropped anywhere on the window: a song, lyrics (LRC / SRT / VTT / text) or a saved project */
function bindDrop() {
  const hint = $('dropHint'); let depth = 0;
  const hasFiles = e => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
  const show = on => { if (hint) hint.hidden = !on; };
  window.addEventListener('dragenter', e => { if (!hasFiles(e)) return; e.preventDefault(); depth++; show(true); });
  window.addEventListener('dragover', e => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
  window.addEventListener('dragleave', e => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) show(false); });
  window.addEventListener('drop', e => {
    if (!hasFiles(e)) return;
    e.preventDefault(); depth = 0; show(false);
    if (S.exporting || S.tap) return;
    const files = Array.from(e.dataTransfer.files || []);
    const ext = f => (f.name.match(/\.([^.]+)$/) || ['', ''])[1].toLowerCase();
    const song = files.find(f => /^audio\//.test(f.type) || ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac'].includes(ext(f)));
    const proj = files.find(f => ext(f) === 'json');
    const lyr = files.find(f => ['lrc', 'srt', 'vtt', 'txt'].includes(ext(f)));
    if (proj) { openProjectFile(proj); return; }            // a project brings its own lyrics
    if (!song && !lyr) { toast('読み込めるのは 曲・歌詞（LRC / SRT）・プロジェクト（.json）です'); return; }
    (async () => { if (lyr) await openLyricFile(lyr); if (song) loadAudioFile(song); })();
  });
}

/* song file -> beat analysis (file input, or a host such as the After Effects panel) */
let audioSeq = 0;
async function loadAudioFile(f, restored) {
  const my = ++audioSeq;                      // only the latest choice may win (an earlier, slower analysis is dropped)
  $('audioName').textContent = '解析中…';
  try {
    pause();
    const a = await J.analyzeAudio(f);
    if (my !== audioSeq) return false;
    S.audio = a;
    $('audioName').textContent = `${f.name}（${J.fmtTime(S.audio.duration)}・約${S.audio.bpm}BPM）` + (restored ? '・前回の曲' : '');
    S.project.audioName = f.name;
    if (!restored && J.saveSong) J.saveSong(f);             // kept in this browser: a reload does not drop the song from exports
    S.project.timing.snap = true;
    syncUI(); replan();
    return true;
  } catch (err) { if (my !== audioSeq) return false; $('audioName').textContent = '読み込めませんでした: ' + err.message; S.audio = null; return false; }
}

/* ---------------- 使い方ツアー（かんたん／詳細の 2 コース） ---------------- */
/* かんたんコース：はじめての人が 1 本作れるところまで */
const TOUR = [
  { t: () => $('lyrics'), title: '1. 歌詞を入れる', text: '1行が1フレーズになります。空行で少し間が空き、[間奏 8] と書くと8秒の間奏（背景と装飾だけ）になります。' },
  { t: () => $('audioFile').closest('label') || $('audioFile'), title: '2. 曲を読み込む', text: 'mp3 などを読み込むと拍を検出して、カットの切り替わりを合わせます。曲がなくても作れます。「タップで同期」で行の頭を合わせることもできます。' },
  { t: () => $('btnOmakaseBig'), title: '3. おまかせで作る', text: 'スタイル・雰囲気・動き・配色・構成をまるごと決めます。押すたびに別の案になり、「◀ 前の案」で戻れます。' },
  { t: () => $('btnPlay'), title: '4. 再生して確認する', text: '再生して見てみましょう。下のタイムラインでは、行の区切りをドラッグして動かせます（＋−で拡大）。' },
  { t: () => $('lineList'), title: '5. 気になる行だけ直す', text: '行ごとに、歌詞を直す（✎）、カット数を決める、この行からタップし直す（◎）、この行だけ作り直す（サイコロ）ができます。' },
  { t: () => $('eMP4').closest('.easy-sec') || $('eMP4'), title: '6. 書き出す', text: '画面比（縦長 9:16 など）と解像度を選んで MP4 を書き出します。「書き出す範囲」で選んだ行だけを書き出すこともできます。' },
];
/* [JZ-CUSTOM] 詳細コース：この派生版で大きく変えたところ（4 タブ・39 スタイル・タグ絞り込み・段・ロック・レイアウト）
   を順に案内する。文言は jzT で 4 言語ぶんを持ち、ページの言語で出し分ける。 */
const TOUR_PRO = [
  {
    t: () => document.querySelector('.col-right .tabs'),
    title: jzT('詳細モードの 4 タブ', 'The four tabs of the detailed view', '詳細模式的 4 個頁籤', '详细模式的 4 个页签'),
    text: jzT('右側はスタイル／演出／手法／書き出しの 4 タブです。スタイルで方向を決め、演出で強さを調整し、手法で部品を選び、最後に書き出しへ進む流れです。',
      'The right column has four tabs: Style, Effects, Techniques and Export. Pick a direction in Style, tune strength in Effects, choose parts in Techniques, then export.',
      '右側是風格／特效／手法／匯出四個頁籤。先用風格定方向，再在特效調整強度，在手法挑選部件，最後到匯出。',
      '右侧是风格／特效／手法／导出四个页签。先用风格定方向，再在特效调整强度，在手法挑选部件，最后到导出。'),
  },
  {
    t: () => $('themePickTop') && $('themePickTop').querySelector('button') || $('themePickTop'),
    title: jzT('スタイルは 39 から複数選択', 'Pick from 39 styles', '39 個風格可多選', '39 个风格可多选'),
    text: jzT('「行とカット」の下のスタイルボタンから、39 の具体的なスタイルを選べます。複数選ぶとその中から抽選、未選択なら全スタイル。検索・全選択・クリアもこのメニューから。',
      'The style button under "Lines & cuts" opens 39 concrete styles. Pick several to draw among them, or none to use them all; search, select-all and clear live in the same menu.',
      '「行與鏡頭」下方的風格按鈕可從 39 個具體風格中挑選。多選時在其中抽選，未選則用全部；搜尋、全選、清空都在這個選單裡。',
      '「行与镜头」下方的风格按钮可从 39 个具体风格中挑选。多选时在其中抽选，未选用全部；搜索、全选、清空都在这个菜单里。'),
  },
  {
    t: () => document.querySelector('.tabs [data-tab="fx"]'),
    title: jzT('演出タブ：統一感とシード', 'Effects tab: unification and seed', '特效頁籤：統一感與種子', '特效页签：统一感与种子'),
    text: jzT('上から、統一感と文字組みの総スイッチ、強さのスライダー、装飾の隠し方、コマ抜きと HUD、そしてシード。シードは「全体」か「この段」に属し、同じ値なら同じ構成になります。',
      'From the top: master switches for unification and typesetting, strength sliders, hiding decorative numbers and times, stepped motion and HUD, then the seed. A seed belongs to the whole piece or to this section, and the same value rebuilds the same arrangement.',
      '由上而下是統一感與文字排列的總開關、強度滑桿、隱藏裝飾數字與時刻、抽幀與 HUD，最後是種子。種子屬於「全片」或「本段」，相同數值會得到相同編排。',
      '由上而下是统一感与文字排列的总开关、强度滑杆、隐藏装饰数字与时刻、抽帧与 HUD，最后是种子。种子属于「全片」或「本段」，相同数值会得到相同编排。'),
  },
  {
    t: () => document.querySelector('.tabs [data-tab="tech"]'),
    title: jzT('手法タブとタグ絞り込み', 'Techniques tab and tag filter', '手法頁籤與標籤篩選', '手法页签与标签筛选'),
    text: jzT('名前の絞り込みの右にあるタグボタンから、出どころ（バッジと同じ 11 分類）と効果タグで絞れます。タグ同士は OR、名前とは AND。グループ見出しに該当数が出ます。',
      'The tag button right of the name filter narrows by source (the same 11 groups as the badges) and by effect tag. Tags are OR among themselves and AND with the name filter; each group heading shows its hit count.',
      '名稱篩選右側的標籤按鈕，可依來源（與角標相同的 11 類）與效果標籤篩選。標籤之間為 OR、與名稱為 AND，分組標題會顯示命中數。',
      '名称筛选右侧的标签按钮，可依来源（与角标相同的 11 类）与效果标签筛选。标签之间为 OR、与名称为 AND，分组标题会显示命中数。'),
  },
  {
    t: () => $('secBar') || $('lineHead'),
    title: jzT('段ごとに分けて編集', 'Edit section by section', '分段編輯', '分段编辑'),
    text: jzT('タイムラインを右クリックして「第 N 行に段を挿入」すると、その段だけスタイルや演出を変えられます。「全体」は曲全体の基本設定で、第1段とは別物です。',
      'Right-click the timeline and choose "Insert section at line N" to give that section its own style and effects. "Whole piece" holds the base settings for the song and is not Section 1.',
      '在時間軸按右鍵選「在第 N 行插入分段」，就能只改這一段的風格與特效。「全片」是全曲的基礎設定，與第1段不同。',
      '在时间轴按右键选「在第 N 行插入分段」，就能只改这一段的风格与特效。「全片」是全曲的基础设置，与第1段不同。'),
  },
  {
    t: () => $('btnLockAll'),
    title: jzT('ロックで再抽選から守る', 'Lock to protect what you tuned', '用鎖定保護調整好的部分', '用锁定保护调整好的部分'),
    text: jzT('行の鍵、または上部の一括ロックで、調整済みの行をランダムから守れます。段を編集中は「この段をロック」に変わり、その段の行だけが対象です。',
      'The key on each row, or the one-click lock above, keeps tuned lines out of randomizing. While editing a section the button becomes "Lock section" and covers only that section.',
      '每行的鎖或上方的整批上鎖，能讓調整好的行不被隨機改動。編輯某段時按鈕變成「本段上鎖」，只作用於這一段。',
      '每行的锁或上方的批量上锁，能让调整好的行不被随机改动。编辑某段时按钮变成「本段上锁」，只作用于这一段。'),
  },
  {
    t: () => document.querySelector('.col-resize[data-resize="left"]'),
    title: jzT('レイアウトはドラッグで調整', 'Drag to adjust the layout', '拖曳調整版面', '拖曳调整版面'),
    text: jzT('カラムの仕切り、プレビューとタイムラインの境目はドラッグで動かせます。ダブルクリックで既定に戻り、配置はこのブラウザに記憶されます。',
      'The column splitters and the line between preview and timeline are draggable. Double-click restores the default, and the layout is remembered in this browser.',
      '欄位分隔條、預覽與時間軸的交界都能拖曳。雙擊回復預設，版面會記憶在這個瀏覽器裡。',
      '栏位分隔条、预览与时间轴的交界都能拖曳。双击回复默认，版面会记忆在这个浏览器里。'),
  },
  {
    t: () => $('btnUndoEdit'),
    title: jzT('元に戻すと履歴', 'Undo and history', '復原與歷史', '复原与历史'),
    text: jzT('1 操作が 1 ステップで、Ctrl+Z で戻れます。再生バーの ◀ ▶ は案の履歴を前後します。操作を止めると自動保存されるので、再読み込みでも消えません。',
      'One action is one step, undone with Ctrl+Z. The ◀ ▶ buttons on the transport step through versions, and autosave keeps your work across reloads.',
      '一個操作就是一步，Ctrl+Z 即可退回。播放列的 ◀ ▶ 在方案歷史間前後移動；停止操作會自動儲存，重新整理也不會消失。',
      '一个操作就是一步，Ctrl+Z 即可退回。播放列的 ◀ ▶ 在方案历史间前后移动；停止操作会自动保存，重新整理也不会消失。'),
  },
  {
    t: () => document.querySelector('.tabs [data-tab="out"]'),
    title: jzT('最後に書き出し', 'Export at the end', '最後匯出', '最后导出'),
    text: jzT('画面比・解像度・フレームレートを選んで MP4 を書き出します。細かい設定が不要なときは、上のタブで「かんたん」コースに切り替えられます。',
      'Choose aspect ratio, resolution and frame rate, then export MP4. If you do not need the fine settings, switch to the Easy course with the tabs above.',
      '選好畫面比例、解析度與影格率後匯出 MP4。不需要細節設定時，可用上方頁籤切回「簡易」路線。',
      '选好画面比例、分辨率与帧率后导出 MP4。不需要细节设置时，可用上方页签切回「简易」路线。'),
  },
];
/* コース定義：名前 → 表示モードと手順 */
const TOUR_ROUTES = {
  easy: { mode: 'easy', steps: TOUR },
  detail: { mode: 'pro', steps: TOUR_PRO },
};
const TR = { i: -1, route: 'easy' };
function tourRoute() { return TOUR_ROUTES[TR.route] || TOUR_ROUTES.easy; }
function tourShow(i) {
  const el = $('tour'), steps = tourRoute().steps, n = steps.length;
  if (i < 0 || i >= n) return tourEnd();
  TR.i = i;
  const st = steps[i], tg = st.t();
  const pick = v => typeof v === 'function' ? v() : v;
  el.hidden = false;
  el.querySelector('.tour-step').textContent = `${i + 1} / ${n}`;
  el.querySelector('.tour-title').textContent = pick(st.title);
  el.querySelector('.tour-text').textContent = pick(st.text);
  el.querySelector('.tour-prev').disabled = i === 0;
  el.querySelector('.tour-next').textContent = i === n - 1
    ? jzT('はじめる', 'Start', '開始使用', '开始使用')
    : jzT('次へ', 'Next', '下一步', '下一步');
  el.querySelectorAll('.tour-route').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.route === TR.route)));
  if (tg && tg.scrollIntoView) tg.scrollIntoView({ block: 'center', behavior: 'auto' });
  requestAnimationFrame(() => tourPlace(tg));
  el.querySelector('.tour-next').focus();
}
function tourPlace(tg) {
  const el = $('tour'), spot = el.querySelector('.tour-spot'), bub = el.querySelector('.tour-bub');
  const vw = window.innerWidth, vh = window.innerHeight, pad = 6;
  const r = tg ? tg.getBoundingClientRect() : { left: vw / 2, top: vh / 2, width: 0, height: 0, right: vw / 2, bottom: vh / 2 };
  const x0 = Math.max(4, r.left - pad), y0 = Math.max(4, r.top - pad), x1 = Math.min(vw - 4, r.right + pad), y1 = Math.min(vh - 4, r.bottom + pad);
  Object.assign(spot.style, { left: x0 + 'px', top: y0 + 'px', width: Math.max(0, x1 - x0) + 'px', height: Math.max(0, y1 - y0) + 'px' });
  const bw = bub.offsetWidth, bh = bub.offsetHeight, gap = 12;
  let top = y1 + gap <= vh - bh - 8 ? y1 + gap : y0 - gap - bh >= 8 ? y0 - gap - bh : Math.max(8, vh - bh - 8);
  let left = J.clamp(x0 + (x1 - x0) / 2 - bw / 2, 8, vw - bw - 8);
  Object.assign(bub.style, { top: top + 'px', left: left + 'px' });
}
/* コースを切り替える（案内中でもその場で行き来できる）。画面モードもコースに合わせる */
function tourSetRoute(route) {
  TR.route = TOUR_ROUTES[route] ? route : 'easy';
  if (S.mode !== 'mobile') setMode(tourRoute().mode);
  tourShow(0);
}
function tourStart(route) {
  if (S.exporting || S.tap) return;
  pause();
  tourSetRoute(route || (S.mode === 'pro' ? 'detail' : 'easy'));
}
function tourEnd() {
  $('tour').hidden = true; TR.i = -1;
  try { localStorage.setItem('jizura.tourDone', '1'); } catch (e) {}
}
function bindTour() {
  const el = $('tour');
  el.querySelector('.tour-next').addEventListener('click', () => tourShow(TR.i + 1));
  el.querySelector('.tour-prev').addEventListener('click', () => tourShow(TR.i - 1));
  el.querySelector('.tour-skip').addEventListener('click', tourEnd);
  // [JZ-CUSTOM] コース切り替えボタンの文言は 4 言語で入れ、案内の入口も両コースを案内する文に差し替える
  el.querySelectorAll('.tour-route').forEach(b => {
    b.textContent = b.dataset.route === 'detail'
      ? jzT('詳細モード', 'Detailed mode', '詳細模式', '详细模式')
      : jzT('かんたんモード', 'Easy mode', '簡易模式', '简易模式');
    b.addEventListener('click', () => tourSetRoute(b.dataset.route));
  });
  const bt = $('btnTour');
  bt.title = jzT('かんたんモードと詳細モードの使い方を案内します', 'Guided tour of easy mode and detailed mode', '導覽簡易模式與詳細模式的使用方法', '导览简易模式与详细模式的使用方法');
  bt.addEventListener('click', () => tourStart());
  document.addEventListener('keydown', e => {
    if (TR.i < 0) return;
    if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); tourShow(TR.i + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); tourShow(TR.i - 1); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); tourEnd(); }
    else if (e.key !== 'Tab') { e.stopImmediatePropagation(); }
  }, true);
  window.addEventListener('resize', () => { if (TR.i >= 0) tourPlace(tourRoute().steps[TR.i].t()); });
  window.addEventListener('scroll', () => { if (TR.i >= 0) tourPlace(tourRoute().steps[TR.i].t()); }, true);
}

/* uploaded faces: bring them back from this browser; say so when a project uses one that is not here */
async function restoreFonts() {
  const list = S.project.userFonts || [];
  if (!list.length) return;
  const missing = await J.restoreUserFonts(list);
  fontKey = ''; renderFontRoles(); replan();
  if (missing.length) toast(`読み込んだ書体（${missing.join('・')}）がこのブラウザにありません。「フォント」から同じファイルを読み込み直してください（それまでは近い書体で表示します）`);
}

/* ---------------- boot ---------------- */
function boot() {
  S.project = loadLocal(); S.editSection = 0; lastLyricKeys = null;
  bind(); initVolume(); applyZhHansRollCopy(); applyJzFxTips(); initThemePicks(); bindLayout(); syncUI(); syncLoopBtn(); replan();
  restoreFonts();
  edInit(); setInterval(edTick, 350);          // 履歴の起点と、操作を自動で記録するタイマー
  // first visit on a phone: スマホ mode
  let mode = window.matchMedia && window.matchMedia('(max-width: 760px)').matches ? 'mobile' : 'easy';
  try { mode = localStorage.getItem('jizura.mode') || mode; } catch (e) {}
  setMode(mode); commit();
  bindTour();
  let seen = false; try { seen = localStorage.getItem('jizura.tourDone') === '1'; } catch (e) {}
  if (!seen && S.mode === 'easy' && !window.__adobe_cep__) setTimeout(tourStart, 600);   // first visit: show the tour once
  // open on a representative frame (end of the first cut's entrance)
  const c0 = S.plan.cuts.find(c => c.line >= 0);
  if (c0) seek(c0.start + Math.min(c0.dur * 0.6, c0.inDur + 0.25));
  requestAnimationFrame(tick);
  // the song used last time (same name as the saved project's) comes back after a reload
  if (J.loadSong && S.project.audioName) J.loadSong().then(f => { if (f && f.name === S.project.audioName && !S.audio) loadAudioFile(f, true); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
J.ui = S;
// hooks for hosts that embed the app (the After Effects CEP panel)
J.uiApi = { toast, replan, syncUI, pause, seek, flushSave, loadAudioFile, restartPreview, exportRange, exportRangeLines };
})();

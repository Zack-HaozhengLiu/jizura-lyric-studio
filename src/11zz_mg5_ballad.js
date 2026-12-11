/* JIZURA pack: merged — 抒情的静かな動き (gentle ballad motions), from SYNTHIA-Lyrics-Studio.

   原版 JIZURA 内置动效偏冲击；这一包补的是「温柔舒缓」用的一组：
     入場 bme_soft_fade    やわらかなフェード（淡入 + 轻度模糊收束）
     退場 bme_soft_fade    同上，反向
     保持 bme_gentle_float やわらかな漂い（极慢的正弦浮动，不随帧率漂移）
     構図 bme_center       バラード中央（一行居中 + 宽字距 + 大行距，不做多余装饰）
     装飾 bme_light_trace  光の線（文字下方一条随显示进度延展的细线）
     装飾 bme_emotional_bloom 感情のブルーム（文字下方的柔和光晕）
     カメラ bme_static / bme_gentle_push（静止 / 极慢推近）

   兼容性：全部通过原版 J.register 注册，并带 set:'merged'，因此只有「各家综合的特效」开关打开时，
   おまかせ／シャッフル 才会抽到；关掉时行为与原版完全一致。
   与原派生版的差异：不依赖 BalladMotionEngine、不覆盖 J.defaultProject / J.randomOk / J.plan /
   J.Renderer，强度固定为 0.35（原版按 env.cut.ballad.intensity 变化）。 */
(() => {
'use strict';

const clamp = J.clamp;
const smooth = p => { p = clamp(p); return p * p * (3 - 2 * p); };
// 设计稿 1920×1080 下的尺寸缩放，保证竖屏与小尺寸画布上观感一致
const scale = env => Math.min(env.W / 1920, env.H / 1080);
const AMOUNT = 0.35;                                   // 原派生版由逐句强度控制，这里取固定的温柔档
// 32 位字符串散列（只用于给每句一个固定的相位，避免每帧抖动）
const hash = s => { let h = 2166136261 >>> 0; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
const phaseOf = env => (hash(env.cut.seed ?? env.cut.text ?? '') / 4294967296) * Math.PI * 2;

// 淡入/淡出：透明度 + 模糊，模糊量随画布尺寸缩放
const fade = (env, it, p, out) => {
  const q = smooth(p), a = out ? 1 - q : q;
  it.alpha = (it.alpha ?? 1) * a;
  it.blur = (it.blur || 0) + (out ? q * 3 : (1 - q) * (6 + 6 * AMOUNT)) * scale(env);
};

J.register('enter', 'bme_soft_fade', {
  name: 'やわらかなフェード', tags: ['calm', 'emotional'], w: 0.9, ae: 'blur', set: 'merged',
  apply(env, it, p) { fade(env, it, p, false); },
}, 'ballad');

J.register('exit', 'bme_soft_fade', {
  name: 'やわらかなフェード', tags: ['calm', 'emotional'], w: 0.9, ae: 'blur', set: 'merged',
  apply(env, it, p) { fade(env, it, p, true); },
}, 'ballad');

J.register('hold', 'bme_gentle_float', {
  name: 'やわらかな漂い', tags: ['calm', 'emotional'], w: 0.8, set: 'merged',
  apply(env, it, holdAmount = 1) {
    const a = (4 + 4 * AMOUNT) * scale(env) * smooth(holdAmount), ph = phaseOf(env);
    // 用连续本地时间，跳转播放位置或改变帧率都不会跳变
    it.x += a * 0.65 * Math.sin(env.lt * 0.65 + ph);
    it.y += a * Math.sin(env.lt * 0.48 + ph);
  },
}, 'ballad');

J.register('cam', 'bme_static', {
  name: '静かなカメラ', tags: ['calm', 'emotional'], w: 0.8, set: 'merged',
  get: () => ({ s: 1 }),
}, 'ballad');

J.register('cam', 'bme_gentle_push', {
  name: 'ごくゆっくり寄る', tags: ['calm', 'emotional'], w: 0.8, set: 'merged',
  get: env => ({ s: 1 + 0.015 * AMOUNT * smooth(env.lt / Math.max(0.01, env.cut.dur)) }),
}, 'ballad');

// 构图：一行一句居中，宽字距、大行距；不做辅助小字、下划线、标注等原版常见装饰
J.register('layout', 'bme_center', {
  name: 'バラードの中央', tags: ['calm', 'emotional'], w: 0.9, ae: 'center', set: 'merged', fits: () => true,
  plan(rng, cut, st) { return { font: (J.fontsOf(st, ['serif'])[0] || J.fontsOf(st, ['display'])[0]) }; },
  render(env) {
    const text = J.splitLines(env.cut.text, env.W < env.H ? 8 : 18);
    const font = J.FONTS[env.cut.params.font] ? env.cut.params.font : J.fontsOf(env.st, ['display'])[0];
    const size = Math.min(J.fitSize(text, font, env.W * 0.82, env.H * 0.48, { track: 0.08, lead: 1.4 }), env.H * 0.15);
    return J.mainDraw(env, { text, font, size, x: env.W / 2, y: env.H / 2, track: 0.08, lead: 1.4, color: env.sc.fg });
  },
}, 'ballad');

// 装饰：文字下方一条随显示进度延展的细线（只在正文 pass 绘制）
J.register('decor', 'bme_light_trace', {
  name: '光の線', tags: ['calm', 'emotional'], w: 0.8, layer: 'front', subtle: true, set: 'merged',
  draw(env, bb, p) {
    if (!bb || env.pass !== 'main') return;
    const w = Math.min(bb.x1 - bb.x0, env.W * 0.55);
    const progress = smooth(env.lt / (1.5 - 0.8 * AMOUNT));
    const dir = (p && (p.seed >>> 0) % 2) ? 1 : -1, x = dir > 0 ? bb.x0 : bb.x1;
    const y = Math.min(env.H * 0.93, bb.y1 + 9 * scale(env));
    env.line([[x, y], [x + dir * w * progress, y]], env.sc.accent, Math.max(0.5, 1.4 * scale(env)), (0.12 + 0.18 * AMOUNT) * smooth(env.pIn) * (1 - smooth(env.pOut)), false);
  },
}, 'ballad');

// 装饰：文字下方一团柔和光晕，随入场淡入
J.register('decor', 'bme_emotional_bloom', {
  name: '感情のブルーム', tags: ['calm', 'emotional'], w: 0.7, layer: 'front', subtle: true, set: 'merged',
  draw(env, bb) {
    if (!bb || env.pass !== 'main') return;
    const q = smooth(env.lt / 1.5), ctx = env.ctx;
    const r = Math.min(env.H * 0.075, (24 + 48 * AMOUNT) * scale(env)) * (0.7 + 0.3 * q);
    if (r <= 0) return;
    const x = (bb.x0 + bb.x1) / 2, y = bb.y1 + 5 * scale(env), g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, env.sc.accent); g.addColorStop(1, 'transparent');
    ctx.save();
    ctx.globalAlpha = (0.06 + 0.10 * AMOUNT) * smooth(env.pIn) * (1 - smooth(env.pOut));
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  },
}, 'ballad');
})();

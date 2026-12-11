/* JIZURA pack: merged — 中文字体 (font files from ZML-Zimian, stored in ./fonts/).
   21 套繁体/日文展示字体，按原版目录格式追加到 J.FONTS；family 统一加 "JZ " 前缀，避免与系统或 Google 字体重名。
   local:true 让 02b_lang.js 的语言换字逻辑跳过它们（字体本身就带汉字），字体文件按需加载：
   只有被风格或设置真正用到时，浏览器才会去取 ./fonts/ 或 ../fonts/ 下的文件。 */
(() => {
'use strict';

const SANS_FB = '"Noto Sans TC","Noto Sans SC","Noto Sans CJK TC","PingFang TC","Microsoft JhengHei","Noto Sans JP",sans-serif';
const SERIF_FB = '"Noto Serif TC","Noto Serif SC","Noto Serif CJK TC","PMingLiU","Noto Serif JP",serif';
// 字体文件与页面同站：根目录的 index.html 用 fonts/，语言子目录（zh-hans/ 等）用 ../fonts/
// （先算好正确层级，避免浏览器先去试一个 404 的地址）
const HERE = location.pathname.replace(/[^/]*$/, '');
const UP = HERE.split('/').filter(Boolean).length ? '../' : '';
const DIRS = [UP + 'fonts/', (UP ? '' : '../') + 'fonts/'];

/* key -> { label, kind, weight, file } */
const MG_FONTS = {
  mg_zKaitou: { label: '怪盜預告黑體', kind: 'gothic', weight: 900, file: 'zKaitou.ttf' },
  mg_zGlitch1: { label: '瀞故障黑體 H1', kind: 'display', weight: 900, file: 'zGlitch1.otf' },
  mg_zGlitch2: { label: '瀞故障黑體 H2', kind: 'display', weight: 900, file: 'zGlitch2.otf' },
  mg_zGlitch3: { label: '瀞故障黑體 H3', kind: 'display', weight: 900, file: 'zGlitch3.otf' },
  mg_zGlitch4: { label: '瀞故障黑體 H4', kind: 'display', weight: 900, file: 'zGlitch4.otf' },
  mg_zKugelSans: { label: '瀞圓點黑體', kind: 'gothic', weight: 400, file: 'zKugelSans.otf' },
  mg_zKugelSerif: { label: '瀞圓點明朝', kind: 'mincho', weight: 400, file: 'zKugelSerif.otf' },
  mg_zShinsyoku: { label: '侵蝕明朝', kind: 'mincho', weight: 400, file: 'zShinsyoku.ttf' },
  mg_zGenkai: { label: '限界明朝', kind: 'mincho', weight: 400, file: 'zGenkai.ttf' },
  mg_zSoukou: { label: '裝甲明朝', kind: 'mincho', weight: 400, file: 'zSoukou.ttf' },
  mg_zAkabara: { label: '赤薔薇', kind: 'display', weight: 400, file: 'zAkabara.ttf' },
  mg_zKurobara: { label: '黑薔薇', kind: 'display', weight: 400, file: 'zKurobara.ttf' },
  mg_zHuiwen: { label: '匯文明朝', kind: 'mincho', weight: 400, file: 'zHuiwen.otf' },
  mg_zHasen: { label: '破線黑體', kind: 'display', weight: 700, file: 'zHasen.ttf' },
  mg_zCutGlass: { label: '切子黑體', kind: 'display', weight: 700, file: 'zCutGlass.ttf' },
  mg_zKaitanBishou: { label: '流怪譚・微傷', kind: 'mincho', weight: 400, file: 'zKaitanBishou.ttf' },
  mg_zKaitanGunyari: { label: '流怪譚・扭曲', kind: 'mincho', weight: 400, file: 'zKaitanGunyari.ttf' },
  mg_zKaitanAmadare: { label: '流怪譚・雨垂', kind: 'mincho', weight: 400, file: 'zKaitanAmadare.ttf' },
  mg_zKaitanFake: { label: '流怪譚・假解析', kind: 'mincho', weight: 400, file: 'zKaitanFake.ttf' },
  mg_zKaitanHosomi: { label: '流怪譚・細', kind: 'mincho', weight: 400, file: 'zKaitanHosomi.ttf' },
  mg_zApril: { label: '四月黑體', kind: 'display', weight: 400, file: 'zApril.ttf' },
};

J.MG_FONTS = MG_FONTS;
const faces = {};
for (const [key, f] of Object.entries(MG_FONTS)) {
  const family = 'JZ ' + key.replace(/^mg_/, '');
  J.FONTS[key] = {
    label: f.label, family: '"' + family + '"', weight: f.weight,
    kind: f.kind, fb: /serif|mincho|brush/.test(f.kind) ? SERIF_FB : SANS_FB,
    local: true, lang: 'zh-Hant', file: f.file,
  };
  // FontFace 只登记元数据，字体字节留到真正绘制时再取（否则一次要下载两百多 MB）
  try {
    if (typeof FontFace !== 'undefined' && document.fonts) {
      const face = new FontFace(family, DIRS.map(d => `url("${d}${f.file}")`).join(', '), { weight: String(f.weight) });
      document.fonts.add(face);
      faces[key] = face;
      face.loaded.then(() => { J.FONTS[key].loaded = true; if (J.glyphs) J.glyphs.clear(); if (J.metrics) J.metrics.clear(); if (J.onFontReady) J.onFontReady(); }).catch(() => {});
    }
  } catch (e) { /* 老浏览器没有 FontFace：字体列表里仍可见，绘制时回退到系统字体 */ }
}
J.mgFontFaces = faces;
})();

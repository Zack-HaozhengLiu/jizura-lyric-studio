/* JIZURA pack: 开源简体中文字体（OFL / 免费商用），字体文件在 ./fonts/sc/。
   与 02c_mg_fonts.js 的区别：
     - 这些字体是简体字形（覆盖 GB 常用字），供简体歌词使用；
     - family 名刻意与 02b_lang.js 里简体映射的目标字体一致（Noto Sans SC / Noto Serif SC /
       ZCOOL 系列 / Ma Shan Zheng），因此原有 23 个日文字体在简体页面下的映射也会直接用本地文件渲染，
       不再依赖 Google Fonts 在线加载（国内网络经常加载失败，导致全部回退成系统宋体）。
   local:true 让 02b_lang.js 的语言换字逻辑跳过它们；字体字节仍然按需加载。 */
(() => {
'use strict';

const SANS_FB = '"Noto Sans SC","Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif';
const SERIF_FB = '"Noto Serif SC","Noto Serif CJK SC","SimSun",serif';

// 字体文件与页面同站：根目录 index.html 用 fonts/，语言子目录（zh-hans/ 等）用 ../fonts/
const HERE = location.pathname.replace(/[^/]*$/, '');
const UP = HERE.split('/').filter(Boolean).length ? '../' : '';
const DIRS = [UP + 'fonts/', (UP ? '' : '../') + 'fonts/'];

/* key -> { label, family, file, weight(绘制时用的字重), range(FontFace 权重范围), kind } */
const SC_FONTS = {
  sc_siyuan:       { label: '思源黑体',       family: 'Noto Sans SC',          file: 'sc/NotoSansSC-VF.ttf',              weight: 700, range: '100 900', kind: 'gothic' },
  sc_siyuan_serif: { label: '思源宋体',       family: 'Noto Serif SC',         file: 'sc/NotoSerifSC-VF.ttf',             weight: 700, range: '200 900', kind: 'mincho' },
  sc_wenkai:       { label: '霞鹜文楷',       family: 'LXGW WenKai',           file: 'sc/LXGWWenKai-Regular.ttf',         weight: 400, range: '400',     kind: 'hand' },
  sc_smiley:       { label: '得意黑',         family: 'Smiley Sans',           file: 'sc/SmileySans-Oblique.ttf',         weight: 400, range: '400',     kind: 'display' },
  sc_kuaile:       { label: '站酷快乐体',     family: 'ZCOOL KuaiLe',          file: 'sc/ZCOOLKuaiLe-Regular.ttf',        weight: 400, range: '400',     kind: 'round' },
  sc_qingke:       { label: '站酷庆科黄油体', family: 'ZCOOL QingKe HuangYou', file: 'sc/ZCOOLQingKeHuangYou-Regular.ttf', weight: 400, range: '400',    kind: 'display' },
  sc_xiaowei:      { label: '站酷小薇体',     family: 'ZCOOL XiaoWei',         file: 'sc/ZCOOLXiaoWei-Regular.ttf',       weight: 400, range: '400',     kind: 'mincho' },
  sc_mashanzheng:  { label: '马善政毛笔楷书', family: 'Ma Shan Zheng',         file: 'sc/MaShanZheng-Regular.ttf',        weight: 400, range: '400',     kind: 'brush' },
};

J.SC_FONTS = SC_FONTS;
const faces = {};
const localFams = new Set();
for (const [key, f] of Object.entries(SC_FONTS)) {
  localFams.add(f.family);
  J.FONTS[key] = {
    label: f.label, family: '"' + f.family + '"', weight: f.weight,
    kind: f.kind, fb: /serif|mincho|brush/.test(f.kind) ? SERIF_FB : SANS_FB,
    local: true, lang: 'zh-Hans', file: f.file,
  };
  // FontFace 只登记元数据；真正绘制时才按需下载对应字体文件
  try {
    if (typeof FontFace !== 'undefined' && document.fonts) {
      const face = new FontFace(f.family, DIRS.map(d => `url("${d}${f.file}")`).join(', '), { weight: f.range });
      document.fonts.add(face);
      faces[key] = face;
      face.loaded.then(() => {
        J.FONTS[key].loaded = true;
        if (J.glyphs) J.glyphs.clear();
        if (J.metrics) J.metrics.clear();
        if (J.onFontReady) J.onFontReady();      // 通知编辑器重绘：字体到位前画的是回退字体
      }).catch(() => {});
    }
  } catch (e) { /* 老浏览器没有 FontFace：列表里仍可见，绘制时回退系统字体 */ }
}
J.LOCAL_FAMILIES = localFams;
J.scFontFaces = faces;
})();

# NOTICE — 派生关系、来源与引用

本仓库是 **JIZURA 的非官方派生版（fork）**，不是原作者发布的版本，也不代表原作者的意见或背书。

## 上游项目

| 项 | 值 |
|---|---|
| 项目 | JIZURA（字面 / lyric motion engine） |
| 原作者 | hakoniwa |
| 上游仓库 | https://github.com/852wa/JIZURA |
| 上游在线版 | https://852wa.github.io/JIZURA/ |
| 采用基线 | **v0.13.0（2026-11-11）** |
| 许可证 | MIT License（见 [LICENSE](LICENSE)） |

上游的版权声明与许可证文本已原样保留在 [LICENSE](LICENSE) 中；本仓库的修改部分由 Zack-HaozhengLiu 版权所有，同样以 MIT 发布。

## 本派生版做了什么

本派生版以「**JIZURA 页面工程化优化**」为方向，在不改动渲染管线与输出格式的前提下，补齐可控性、可复现性与工作流：

- 分段编辑：全片基础设置与第1段起的各段独立设置（风格、氛围、配色、字体、特效、种子）
- 锁定与随机防护：全片/本段一键上锁、自动锁确认、随机前确认
- 可复现编排：种子与「继承全片 / 本段」标记
- 手法标签筛选：来源标签与效果标签分组，与角标同源
- 双向跳转：分段 chip、行列表、时间轴三者联动
- 布局持久化：三栏宽度、预览与轨道高度、左右栏折叠
- 底栏定高，切换镜头不再跳动
- 详细模式使用导览，以及内置四语言使用说明书
- 四语言构建（日本語 / English / 繁體中文 / 简体中文）与简体中文文案优先

完整的动机、方法、验证与参考文献见 [docs/research/](docs/research/)（科研风格文档）。

## 名称与商标

保留「JIZURA」名称仅用于说明来源与兼容性。本派生版在标题、README 与说明书里均标注「非官方派生版」，避免与上游混淆。

## 输出物权利

用本工具制作的视频、图片等**输出物权利归制作者所有**；歌词与歌曲的权利仍归各自权利人。软件许可证（MIT）不涉及输出物。此条与上游原版一致。

## 第三方组件

网页版打包了 mp4-muxer（MIT）；界面字体在运行时从 Google Fonts 加载（SIL Open Font License 1.1）。完整清单与许可证文本见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 如何引用

```text
Zack-HaozhengLiu. (2026). JIZURA Lyric Studio: 面向可控性与可复现性的歌词动态影像页面工程化优化
(v0.13.0-fork.1) [Computer software]. https://github.com/Zack-HaozhengLiu/jizura-lyric-studio
```

上游基线请一并引用：

```text
hakoniwa. (2026). JIZURA (v0.13.0) [Computer software]. https://github.com/852wa/JIZURA
```

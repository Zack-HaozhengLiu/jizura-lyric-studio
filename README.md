# JIZURA Lyric Studio

**JIZURA 页面工程化优化版** · 非官方派生版（unofficial fork）

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> 本仓库基于 [JIZURA](https://github.com/852wa/JIZURA) v0.13.0（作者 **hakoniwa**，MIT License）派生，
> 不代表原作者，也不是官方版本。上游的版权声明已完整保留，见 [LICENSE](LICENSE) 与 [NOTICE.md](NOTICE.md)。

**在线使用（GitHub Pages）**：<https://zack-haozhengliu.github.io/jizura-lyric-studio/>
**上游项目**：<https://github.com/852wa/JIZURA> · <https://852wa.github.io/JIZURA/>

其他语言：[English](README.en.md) · [繁體中文](README.zh-Hant.md) · [日本語](README.ja.md)

## 这是什么

JIZURA 把歌词自动组装成文字 PV（歌词动态影像），在浏览器里完成预览与 MP4 导出，也能把构成数据交给 After Effects 面板重建。它不需要服务器，歌词与歌曲只在本地浏览器中处理。

本派生版保留原有渲染管线与工程格式，方向是 **JIZURA 页面工程化优化**：让这套以随机生成为核心的创作工具，在真实制作流程里更可控、可复现、可交付。

## 与上游的区别

| 能力 | 上游 v0.13.0 | 本派生版 |
|---|---|---|
| 分段编辑 | 无 | 「全片」基础设置 + 第1段起的各段独立设置（风格、氛围、配色、字体、特效、部件、种子） |
| 随机防护 | 直接执行 | 随机前确认；全片/本段一键上锁；自动锁解锁前 5 秒倒计时确认 |
| 可复现 | 有种子 | 种子按「全片 / 本段」归属，界面显示「继承全片 / 本段」 |
| 手法筛选 | 名称筛选 | 追加「标签」筛选：来源（与角标同源，11 项）+ 效果标签，并集后与名称交集 |
| 导航 | 左栏定位时间轴 | 分段 chip、行列表、时间轴三者双向联动，时间轴点按会定位并高亮左栏行 |
| 布局 | 固定 | 三栏与预览/轨道可拖拽、左右栏可折叠、双击复位，布局本地记忆 |
| 镜头信息条 | 高度随内容变化 | 固定预留两行，切换镜头不跳动 |
| 导览与说明 | 简易模式导览 | 简易 + 详细两条导览路线；内置四语言使用说明书 |
| 文案 | 日文为源 | 简体中文优先修订（如「帧率」），四语言构建保持一致 |

更完整的动机、方法与验证见科研文档：[docs/research/](docs/research/index.md)。

## 快速开始

### 在线使用

打开 <https://zack-haozhengliu.github.io/jizura-lyric-studio/>，无需安装。界面语言可在右上角切换。

### 本地打开

下载仓库后直接双击 `index.html` 即可使用；歌曲与歌词不会上传到任何服务器。

### 从源码构建

需要 Python 3；AE 数据工具需要 Node.js（无需 npm 依赖）。

```bash
python build.py              # src/ app/ vendor/ → index.html / en/ / zh-hant/ / zh-hans/
node tools/export_ae_data.js # 修改 src/ 后更新 ae/data.json
python build_ae.py           # ae/ → JIZURA_AE.jsx
python build_cep.py          # index.html + ae/ + cep/ → JIZURA_CEP.zip
```

本地预览可用 `python serve.py`，或直接打开根目录的 `index.html`。

## 界面语言

| 语言 | 在线路径 | 源码入口 |
|---|---|---|
| 日本語（上游原文） | `/` | `index.html` |
| English | `/en/` | `en/index.html` |
| 繁體中文 | `/zh-hant/` | `zh-hant/index.html` |
| 简体中文（本派生版优先） | `/zh-hans/` | `zh-hans/index.html` |

工程文件在四种界面之间通用。

## 文档

- 使用说明书（四语言）：[简体中文](docs/manual/manual-zh-hans.html) · [繁體中文](docs/manual/manual-zh-hant.html) · [English](docs/manual/manual-en.html) · [日本語](docs/manual/manual-ja.html)
- 科研风格文档（背景、相关工作、方法、验证、参考文献、致谢）：[docs/research/](docs/research/index.md)
- 表现部件的追加方法（上游文档）：[docs/EXPRESSION_PACKS.md](docs/EXPRESSION_PACKS.md)
- 上游更新记录（原样保留）：[CHANGELOG.upstream.md](CHANGELOG.upstream.md)
- 本派生版更新记录：[CHANGELOG.md](CHANGELOG.md)

说明书以简体中文为基准，其余三语为译本；如发现翻译问题，欢迎在 [Issues](https://github.com/Zack-HaozhengLiu/jizura-lyric-studio/issues) 指出。

## 目录结构

```text
index.html            # 日语版（上游原文界面）
en/ zh-hant/ zh-hans/ # 其他语言构建产物
src/                  # 渲染、规划与 UI（上游结构，改动处标 [JZ-CUSTOM]）
app/                  # 页面骨架、样式与四语言替换表
vendor/               # mp4-muxer
ae/ cep/ tools/       # AE 面板、CEP 版与构建工具
docs/manual/          # 四语言使用说明书
docs/research/        # 科研风格文档（Markdown + HTML 阅读页）
build.py build_ae.py build_cep.py serve.py
```

## 贡献

- **上游功能与渲染问题**：请提交到 [852wa/JIZURA](https://github.com/852wa/JIZURA)，让原作者与更多用户受益。
- **本派生版的分段、锁定、筛选、导览、文档与翻译问题**：请在本仓库开 Issue。
- 提交前请先读 [CONTRIBUTING.md](CONTRIBUTING.md)。本仓库同样不引入需要服务器通信或 AI 联动的功能（沿用上游方针）。

## 许可证与致谢

本项目以 **MIT License** 发布，保留上游版权声明；输出物的权利归制作者，歌词与歌曲权利归各自权利人。详见 [LICENSE](LICENSE)、[NOTICE.md](NOTICE.md) 与 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

感谢 **hakoniwa** 创作并开源 JIZURA，它的架构、部件库与文档是本派生版全部工作的基础；也感谢上游社区贡献者：Zaious、andongmin94、auliaramadhann、enka25、nocore-dtm、phamhuulocforwork，以及 mp4-muxer 与各字体作者。完整致谢与链接见 [docs/research/09-致谢.md](docs/research/09-致谢.md)。

## 引用

```text
Zack-HaozhengLiu. (2026). JIZURA Lyric Studio: 面向可控性与可复现性的歌词动态影像页面工程化优化
(v0.13.0-fork.1) [Computer software]. https://github.com/Zack-HaozhengLiu/jizura-lyric-studio
```

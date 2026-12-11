# JIZURA Lyric Studio

**JIZURA 頁面工程化最佳化版** · 非官方衍生版（unofficial fork）

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> 本專案衍生自 [JIZURA](https://github.com/852wa/JIZURA) v0.13.0（作者 **hakoniwa**，MIT License），
> 不代表原作者，也不是官方版本。上游的著作權聲明已完整保留，請見 [LICENSE](LICENSE) 與 [NOTICE.md](NOTICE.md)。

**線上使用（GitHub Pages）**：<https://zack-haozhengliu.github.io/jizura-lyric-studio/>
**上游專案**：<https://github.com/852wa/JIZURA> · <https://852wa.github.io/JIZURA/>

其他語言：[简体中文](README.md) · [English](README.en.md) · [日本語](README.ja.md)

## 這是什麼

JIZURA 會把歌詞自動組成文字 PV（歌詞動態影像），在瀏覽器中完成預覽與 MP4 匯出，也能把構成資料交給 After Effects 面板重建。它不需要伺服器，歌詞與歌曲只在你的瀏覽器裡處理。

本衍生版保留原有的渲染管線與專案格式，方向是 **JIZURA 頁面工程化最佳化**：讓這套以隨機生成為核心的創作工具，在真實製作流程中更可控、可重現、可交付。

## 與上游的差異

| 能力 | 上游 v0.13.0 | 本衍生版 |
|---|---|---|
| 分段編輯 | 無 | 「全片」基礎設定 + 從第 1 段起可各自覆寫（風格、氛圍、配色、字體、特效、部件、種子） |
| 隨機防護 | 直接執行 | 隨機前確認；全片／本段一鍵上鎖；解除自動鎖前有 5 秒倒數確認 |
| 可重現 | 有種子 | 種子歸屬於「全片／本段」，介面顯示「繼承全片／本段」 |
| 手法篩選 | 名稱篩選 | 新增「標籤」篩選：來源（與角標同源，11 項）+ 效果標籤，先取聯集再與名稱取交集 |
| 導覽 | 左欄定位時間軸 | 分段 chip、行列表、時間軸雙向連動；點時間軸會定位並短暫高亮左欄該行 |
| 版面 | 固定 | 三欄與預覽／軌道可拖曳、左右欄可收合、雙擊復位，版面會記住 |
| 鏡頭資訊列 | 高度隨內容變動 | 固定預留兩行，切換鏡頭不再跳動 |
| 導覽與說明 | 簡易模式導覽 | 簡易 + 詳細兩條導覽路線；內建四語言使用說明書 |
| 文案 | 日文為源 | 以簡體中文優先修訂（如「影格率」→ 簡中為「帧率」），四語言保持一致 |

更完整的動機、方法與驗證見科研文件：[docs/research/](docs/research/index.md)。

## 快速開始

### 線上使用

打開 <https://zack-haozhengliu.github.io/jizura-lyric-studio/>，無需安裝；介面語言可在右上角切換。

### 本機開啟

下載專案後直接雙擊 `index.html` 即可使用；歌曲與歌詞不會上傳到任何伺服器。

### 從原始碼建置

需要 Python 3；AE 資料工具需要 Node.js（不需 npm 套件）。

```bash
python build.py              # src/ app/ vendor/ -> index.html / en/ / zh-hant/ / zh-hans/
node tools/export_ae_data.js # 修改 src/ 後更新 ae/data.json
python build_ae.py           # ae/ -> JIZURA_AE.jsx
python build_cep.py          # index.html + ae/ + cep/ -> JIZURA_CEP.zip
```

本機預覽可執行 `python serve.py`，或直接開啟根目錄的 `index.html`。

## 介面語言

| 語言 | 線上路徑 | 原始碼入口 |
|---|---|---|
| 日本語（上游原文） | `/` | `index.html` |
| English | `/en/` | `en/index.html` |
| 繁體中文 | `/zh-hant/` | `zh-hant/index.html` |
| 简体中文（本衍生版優先） | `/zh-hans/` | `zh-hans/index.html` |

專案檔在四種介面之間通用。

## 文件

- 使用說明書（四語言）：[简体中文](docs/manual/manual-zh-hans.html) · [繁體中文](docs/manual/manual-zh-hant.html) · [English](docs/manual/manual-en.html) · [日本語](docs/manual/manual-ja.html)
- 科研風格文件（背景、相關工作、方法、驗證、參考文獻、致謝）：[docs/research/](docs/research/index.md)
- 追加表現部件的方法（上游文件）：[docs/EXPRESSION_PACKS.md](docs/EXPRESSION_PACKS.md)
- 上游更新紀錄（原樣保留）：[CHANGELOG.upstream.md](CHANGELOG.upstream.md)
- 本衍生版更新紀錄：[CHANGELOG.md](CHANGELOG.md)

說明書以簡體中文為基準，其餘三語為譯本；若發現翻譯問題，歡迎在 [Issues](https://github.com/Zack-HaozhengLiu/jizura-lyric-studio/issues) 指出。

## 目錄結構

```text
index.html            # 日語版（上游原文介面）
en/ zh-hant/ zh-hans/ # 其他語言建置產物
src/                  # 渲染、規劃與 UI（沿用上游結構，改動處標 [JZ-CUSTOM]）
app/                  # 頁面骨架、樣式與四語言替換表
vendor/               # mp4-muxer
ae/ cep/ tools/       # AE 面板、CEP 版與建置工具
docs/manual/          # 四語言使用說明書
docs/research/        # 科研風格文件（Markdown + HTML 閱讀頁）
build.py build_ae.py build_cep.py serve.py
```

## 貢獻

- **上游功能與渲染問題**：請提交到 [852wa/JIZURA](https://github.com/852wa/JIZURA)，讓原作者與更多使用者受益。
- **本衍生版的分段、鎖定、篩選、導覽、文件與翻譯問題**：請在本專案開 Issue。
- 提交前請先讀 [CONTRIBUTING.md](CONTRIBUTING.md)。本專案同樣不引入需要伺服器通訊或 AI 串接的功能（沿用上游方針）。

## 授權與致謝

本專案以 **MIT License** 發布，保留上游著作權聲明；輸出物的權利歸製作者，歌詞與歌曲權利歸各自權利人。詳見 [LICENSE](LICENSE)、[NOTICE.md](NOTICE.md) 與 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

感謝 **hakoniwa** 創作並開源 JIZURA，它的架構、部件庫與文件是本衍生版全部工作的基礎；也感謝上游社群貢獻者：Zaious、andongmin94、auliaramadhann、enka25、nocore-dtm、phamhuulocforwork，以及 mp4-muxer 與各字體作者。完整致謝與連結見 [docs/research/09-致谢.md](docs/research/09-致谢.md)。

## 引用

```text
Zack-HaozhengLiu. (2026). JIZURA Lyric Studio: 面向可控性与可复现性的歌词动态影像页面工程化优化
(v0.13.0-fork.1) [Computer software]. https://github.com/Zack-HaozhengLiu/jizura-lyric-studio
```

# JIZURA Lyric Studio

**JIZURA ページ工学最適化版** · 非公式フォーク（unofficial fork）

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> 本リポジトリは [JIZURA](https://github.com/852wa/JIZURA) v0.13.0（作者 **hakoniwa**、MIT License）から派生したものです。
> 原作者とは無関係で、公式版ではありません。上流の著作権表示はそのまま保持しています（[LICENSE](LICENSE) / [NOTICE.md](NOTICE.md)）。

**オンライン版（GitHub Pages）**：<https://zack-haozhengliu.github.io/jizura-lyric-studio/>
**上流プロジェクト**：<https://github.com/852wa/JIZURA> · <https://852wa.github.io/JIZURA/>

他の言語：[简体中文](README.md) · [繁體中文](README.zh-Hant.md) · [English](README.en.md)

## これは何か

JIZURA は歌詞から文字PV（リリックモーション）を自動で組み立て、ブラウザでプレビューして MP4 に書き出します。同じ構成データを After Effects パネルで再構築することもできます。サーバーは使わず、歌詞と曲はブラウザの中だけで処理されます。

本フォークは上流のレンダリングパイプラインとプロジェクト形式をそのまま使い、**JIZURA ページ自体の工学的最適化**を方向としています。ランダム生成中心の創作ツールを、実制作で扱える「制御でき、再現できる」道具に近づける試みです。

## 上流との違い

| 項目 | 上流 v0.13.0 | 本フォーク |
|---|---|---|
| セクション編集 | なし | 「全体」の基本設定に加え、第1段以降で個別に上書き（スタイル・雰囲気・配色・フォント・演出・パーツ・シード） |
| ランダム保護 | すぐ実行 | 実行前の確認、全体／この段の一括ロック、自動ロック解除前の 5 秒カウントダウン |
| 再現性 | シードあり | シードが「全体／この段」に属し、画面に「全体を継承／この段」と表示 |
| 手法の絞り込み | 名前で絞り込み | 「タグ」絞り込みを追加：出所タグ（角标と同じ 11 項目）と効果タグ。タグは OR、名前とは AND |
| ナビゲーション | 左欄からタイムラインへ | 段チップ・行リスト・タイムラインが双方向に連動。タイムラインを押すと左欄の行を表示して一時的に強調 |
| レイアウト | 固定 | 3 カラムとプレビュー／トラックをドラッグで調整、左右カラムは折りたたみ、ダブルクリックで初期化、設定は保存 |
| カット情報バー | 内容で高さが変わる | 2 行分を確保し、カット切り替えで上下に動かない |
| ガイドと説明書 | かんたんモードのツアー | かんたん／詳細の 2 ルートのツアー、4 言語の内蔵マニュアル |
| 文言 | 日本語が原本 | 簡体字中国語を優先して改訂（例：「帧率」）、4 言語で整合 |

動機・手法・検証の詳細は研究ドキュメント [docs/research/](docs/research/index.md) にまとめています。

## クイックスタート

### オンラインで使う

<https://zack-haozhengliu.github.io/jizura-lyric-studio/> を開くだけです。インストールは不要で、右上で表示言語を切り替えられます。

### ローカルで開く

リポジトリをダウンロードし、`index.html` を開いてください。曲や歌詞がサーバーへ送られることはありません。

### ソースからビルドする

Python 3 が必要です。AE データ用ツールには Node.js を使います（npm パッケージは不要）。

```bash
python build.py              # src/ app/ vendor/ -> index.html / en/ / zh-hant/ / zh-hans/
node tools/export_ae_data.js # src/ 変更後に ae/data.json を更新
python build_ae.py           # ae/ -> JIZURA_AE.jsx
python build_cep.py          # index.html + ae/ + cep/ -> JIZURA_CEP.zip
```

ローカル確認は `python serve.py`、またはルートの `index.html` を直接開きます。

## 表示言語

| 言語 | オンライン | ソース |
|---|---|---|
| 日本語（上流の原本） | `/` | `index.html` |
| English | `/en/` | `en/index.html` |
| 繁體中文 | `/zh-hant/` | `zh-hant/index.html` |
| 简体中文（本フォークの優先言語） | `/zh-hans/` | `zh-hans/index.html` |

プロジェクトファイルは 4 つの画面で共通です。

## ドキュメント

- 取扱説明書（4 言語）：[简体中文](docs/manual/manual-zh-hans.html) · [繁體中文](docs/manual/manual-zh-hant.html) · [English](docs/manual/manual-en.html) · [日本語](docs/manual/manual-ja.html)
- 研究ドキュメント（背景・関連研究・手法・検証・参考文献・謝辞）：[docs/research/](docs/research/index.md)
- 表現パーツの追加方法（上流ドキュメント）：[docs/EXPRESSION_PACKS.md](docs/EXPRESSION_PACKS.md)
- 上流の更新履歴（原文のまま）：[CHANGELOG.upstream.md](CHANGELOG.upstream.md)
- 本フォークの更新履歴：[CHANGELOG.md](CHANGELOG.md)

マニュアルは簡体字中国語を基準に書かれ、残る 3 言語は翻訳です。翻訳の誤りを見つけたら [Issues](https://github.com/Zack-HaozhengLiu/jizura-lyric-studio/issues) でお知らせください。

## ディレクトリ構成

```text
index.html            # 日本語版（上流の原本画面）
en/ zh-hant/ zh-hans/ # 他言語のビルド結果
src/                  # 描画・プランナ・UI（上流構成、変更箇所は [JZ-CUSTOM]）
app/                  # ページ骨格、スタイル、4 言語の置換表
vendor/               # mp4-muxer
ae/ cep/ tools/       # AE パネル、CEP 版、ビルドツール
docs/manual/          # 4 言語の取扱説明書
docs/research/        # 研究ドキュメント（Markdown + HTML 閲覧ページ）
build.py build_ae.py build_cep.py serve.py
```

## コントリビュート

- **上流の機能や描画の問題**は [852wa/JIZURA](https://github.com/852wa/JIZURA) へ。原作者と多くの利用者のためになります。
- **本フォークのセクション、ロック、絞り込み、ツアー、ドキュメント、翻訳**はこのリポジトリの Issue へ。
- 送信前に [CONTRIBUTING.md](CONTRIBUTING.md) をお読みください。上流と同じく、サーバー通信や AI 連携が必要な機能は追加しません。

## ライセンスと謝辞

**MIT License** で公開し、上流の著作権表示を保持しています。制作した動画・画像の権利は制作者に帰属し、歌詞と曲の権利はそれぞれの権利者に帰属します。詳しくは [LICENSE](LICENSE)、[NOTICE.md](NOTICE.md)、[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) をご覧ください。

JIZURA を創作しオープンソース化した **hakoniwa** 氏に深く感謝します。そのアーキテクチャ、パーツライブラリ、ドキュメントが本フォークのすべての土台です。上流コミュニティの貢献者 Zaious、andongmin94、auliaramadhann、enka25、nocore-dtm、phamhuulocforwork、mp4-muxer と各書体の作者にも感謝します。リンク付きの完全な謝辞は [docs/research/09-致谢.md](docs/research/09-致谢.md) にあります。

## 引用

```text
Zack-HaozhengLiu. (2026). JIZURA Lyric Studio: 面向可控性与可复现性的歌词动态影像页面工程化优化
(v0.13.0-fork.1) [Computer software]. https://github.com/Zack-HaozhengLiu/jizura-lyric-studio
```

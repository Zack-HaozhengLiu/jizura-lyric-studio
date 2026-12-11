# JIZURA Lyric Studio

**An engineering-focused fork of JIZURA** · unofficial

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> This repository is derived from [JIZURA](https://github.com/852wa/JIZURA) v0.13.0 by **hakoniwa** (MIT License).
> It is not the official project and does not represent the original author.
> The upstream copyright notice is kept in full — see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md).

**Live (GitHub Pages)**: <https://zack-haozhengliu.github.io/jizura-lyric-studio/>
**Upstream**: <https://github.com/852wa/JIZURA> · <https://852wa.github.io/JIZURA/>

Other languages: [简体中文](README.md) · [繁體中文](README.zh-Hant.md) · [日本語](README.ja.md)

## What this is

JIZURA assembles lyrics into kinetic typography (lyric videos) automatically, previews them in the browser and exports MP4. The same composition data can be rebuilt by an After Effects panel. No server is involved: lyrics and audio stay in your browser.

This fork keeps the upstream rendering pipeline and project format. Its direction is **engineering the JIZURA page itself**: making a random-first creative toy behave like a controllable, reproducible production tool.

## Differences from upstream

| Capability | Upstream v0.13.0 | This fork |
|---|---|---|
| Section editing | — | "Whole piece" base settings plus per-section overrides from Section 1 (style, mood, palette, fonts, effects, parts, seed) |
| Random safety | Runs immediately | Confirmation before randomizing; one-click lock for the whole piece or the current section; 5-second countdown before releasing auto-locks |
| Reproducibility | Seed support | Seed belongs to the whole piece or the current section, shown as "inherited from whole piece / this section" |
| Technique filtering | Name filter | Adds a tag filter: source tags (same as the badges, 11 items) plus effect tags; tags are OR-ed, then intersected with the name filter |
| Navigation | Left panel locates the timeline | Section chips, line list and timeline are linked both ways; clicking the timeline reveals and highlights the matching line |
| Layout | Fixed | Resizable columns, preview/track split, collapsible side panels, double-click to reset, remembered locally |
| Cut info bar | Height follows content | Reserves two lines, so switching cuts no longer jumps |
| Guidance & manual | Simple-mode tour | Tours for both Simple and Detailed modes; built-in manual in four languages |
| Copy | Japanese source | Simplified Chinese copy is prioritised (e.g. "frame rate"); the four editions stay consistent |

Motivation, method and validation are documented in [docs/research/](docs/research/index.md).

## Quick start

### Use it online

Open <https://zack-haozhengliu.github.io/jizura-lyric-studio/>. Nothing to install; switch the interface language at the top right.

### Run locally

Download the repository and open `index.html`. No upload, no server: everything is processed in the browser.

### Build from source

Python 3 is required. The AE data tool needs Node.js (no npm packages).

```bash
python build.py              # src/ app/ vendor/ -> index.html / en/ / zh-hant/ / zh-hans/
node tools/export_ae_data.js # refresh ae/data.json after editing src/
python build_ae.py           # ae/ -> JIZURA_AE.jsx
python build_cep.py          # index.html + ae/ + cep/ -> JIZURA_CEP.zip
```

For a local preview, run `python serve.py` or open `index.html` directly.

## Interface languages

| Language | Online path | Entry file |
|---|---|---|
| Japanese (upstream source) | `/` | `index.html` |
| English | `/en/` | `en/index.html` |
| Traditional Chinese | `/zh-hant/` | `zh-hant/index.html` |
| Simplified Chinese (primary for this fork) | `/zh-hans/` | `zh-hans/index.html` |

Project files are interchangeable across all four editions.

## Documentation

- Manual (four languages): [简体中文](docs/manual/manual-zh-hans.html) · [繁體中文](docs/manual/manual-zh-hant.html) · [English](docs/manual/manual-en.html) · [日本語](docs/manual/manual-ja.html)
- Research-style documentation (background, related work, method, validation, references, acknowledgements): [docs/research/](docs/research/index.md)
- Adding expression parts (upstream guide): [docs/EXPRESSION_PACKS.md](docs/EXPRESSION_PACKS.md)
- Upstream changelog (kept verbatim): [CHANGELOG.upstream.md](CHANGELOG.upstream.md)
- Changelog of this fork: [CHANGELOG.md](CHANGELOG.md)

The manual is written in Simplified Chinese; the other three editions are translations. If you find a translation error, please open an [issue](https://github.com/Zack-HaozhengLiu/jizura-lyric-studio/issues).

## Repository layout

```text
index.html            # Japanese edition (upstream copy)
en/ zh-hant/ zh-hans/ # other language builds
src/                  # renderer, planner, UI (upstream layout; changes marked [JZ-CUSTOM])
app/                  # page skeleton, styles and four-language replacement tables
vendor/               # mp4-muxer
ae/ cep/ tools/       # AE panel, CEP edition and build tools
docs/manual/          # manual in four languages
docs/research/        # research-style documentation (Markdown + HTML reading page)
build.py build_ae.py build_cep.py serve.py
```

## Contributing

- **Upstream features and renderer issues** belong in [852wa/JIZURA](https://github.com/852wa/JIZURA), so the original author and all users benefit.
- **Section editing, locking, filtering, tours, docs and translations of this fork** are handled here.
- Please read [CONTRIBUTING.md](CONTRIBUTING.md) first. Like upstream, this project does not add features that need server communication or AI services.

## License and acknowledgements

Released under the **MIT License**, keeping the upstream copyright notice. Rights to the videos and images you create stay with you; lyrics and music remain with their respective owners. See [LICENSE](LICENSE), [NOTICE.md](NOTICE.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Thanks to **hakoniwa** for creating and open-sourcing JIZURA — its architecture, parts library and documentation are the foundation of all work here. Thanks also to the upstream community contributors: Zaious, andongmin94, auliaramadhann, enka25, nocore-dtm, phamhuulocforwork, and to the authors of mp4-muxer and the bundled typefaces. Full acknowledgements with links: [docs/research/09-致谢.md](docs/research/09-致谢.md).

## Citation

```text
Zack-HaozhengLiu. (2026). JIZURA Lyric Studio: 面向可控性与可复现性的歌词动态影像页面工程化优化
(v0.13.0-fork.1) [Computer software]. https://github.com/Zack-HaozhengLiu/jizura-lyric-studio
```

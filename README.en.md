# DevZen

[简体中文](./README.md) | **English**

> An inventory of every dev project on your machine — scan, dedupe, clean, archive, move to an external disk.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows-lightgrey.svg)](#-platform-support)
[![Electron](https://img.shields.io/badge/Electron-33-47848F.svg?logo=electron)](https://www.electronjs.org/)

See first, then act. DevZen isn't just another "cleanup tool" — it's an inventory of your local projects: what you have, where they came from, how much disk they take, and which ones are safe to delete.

![DevZen Overview](./docs/assets/screenshots/4-overview-en.png)

## 🖥 Platform Support

- ✅ **macOS**: primary development and testing platform; a DMG is published for every release
- ✅ **Windows**: supported since v0.2.0, with an NSIS installer for every release (projects on other drives, e.g. `D:\workspace\...`, scan / clean / archive just fine)
- 🤔 **Linux**: no official build — compile from source; depends on community demand

A couple of features are platform-bound: **run apps from the external disk** (Cold Storage leaves a symlink in place for macOS apps) only applies to `/Applications` and `~/Applications` on macOS; the editor / terminal launcher offers a platform-specific app list (LaunchServices on macOS, Windows Terminal / PowerShell on Windows).

If you have a concrete Linux use case, open an issue — it directly shapes the roadmap.

## ✨ Features

- **Scan & inventory**: scans your home directory by default (e.g. `~`) or any folder you pick, skipping system folders (Library / Applications / Downloads …)
- Detects project types via ecosystem marker files (Node / Rust / Go / Python / Maven / Gradle / Android / Xcode / SwiftPM / Godot); cross-ecosystem nesting (e.g. Tauri's `src-tauri`) and Gradle multi-module builds are folded into the parent project
- **Project info at a glance**: name / one-line description (from `package.json` description, `Cargo.toml` or README) / tech stack / **source** (GitHub / remote / local-only) / cleanable size / last modified / **uncommitted git changes**
- **Clean build artifacts**: check + confirm to delete whitelisted folders (`node_modules` / `target` / `build` …); the run can be cancelled midway; on macOS a permission banner offers a shortcut to Full Disk Access
- **Strong warning for local-only projects**: explicitly tells you "these have no remote backup" before deletion
- **Archive & cold-backup bundles**: archive strips tracked sources and big folders while keeping `.git` and local files such as `.env` (restorable offline via `git restore`); or pack into a `.tar.gz` bundle, verify with sha256 and only then delete the original — restorable to the original path or a new location
- **Cold Storage**: move rarely used folders to a "cold storage" folder on an external disk and restore them in place with one click; 40+ presets for common dev folders each explain the impact of moving them; macOS apps can even run straight from the external disk via a symlink left at the original path
- **Duplicate detection / categories & tags / one-click editor or terminal launch / auto rescan after cleanup**

## 👥 Target Users

Any developer drowning in "too many messy projects" — especially people without a CS background who started coding via AI editors and only recently met GitHub. They may not know `node_modules` is disposable, may not remember which repos they cloned, and may have AI-generated projects that haven't been pushed yet. DevZen is also the author's own daily-use tool — "too many messy projects" is a pain point he has too.

## 📸 Screenshots

> Screenshots are from the English UI; switch language in the in-app Settings panel ([中文截图](./README.md#-界面截图)).

| Home | Overview |
|---|---|
| ![Home](./docs/assets/screenshots/1-home-en.png) | ![Overview](./docs/assets/screenshots/4-overview-en.png) |

| Cleanup | Project Detail |
|---|---|
| ![Cleanup](./docs/assets/screenshots/3-cleanup-en.png) | ![Project Detail](./docs/assets/screenshots/5-detail-en.png) |

| Archives | Cold Storage |
|---|---|
| ![Archives](./docs/assets/screenshots/2-archives-en.png) | ![Cold Storage](./docs/assets/screenshots/6-cold-en.png) |

## 🧱 Tech Stack

- Electron + electron-vite
- React 18 + TypeScript
- Main process uses Node.js built-ins only for scanning and cleanup

## 📦 Install

Download the latest `.dmg` from [Releases](https://github.com/szgenle/devzen/releases) and drag it into Applications.

> ⚠️ **First-launch note**: The build is **ad-hoc signed** (not Apple-notarized) — this is common for small open-source projects. Gatekeeper will block the first launch. Use either:
>
> - **Option 1**: In Finder → Applications, **right-click DevZen → Open → Open** (only the first time)
> - **Option 2**: Strip the quarantine attribute via Terminal:
>   ```bash
>   xattr -cr /Applications/DevZen.app
>   ```
>
> If you'd rather avoid this step, build from source (see the "Development" section below).

## 🚀 Development

```bash
# Install dependencies (first run downloads the Electron binary, may be slow)
npm install

# Dev server (opens the DevZen window)
npm run dev

# Typecheck
npm run typecheck

# Build & package for macOS (artifacts in dist/)
npm run dist:mac
```

## 📐 Project Layout

```
src/
├── main/              # Electron main process
│   ├── index.ts       # App entry, BrowserWindow
│   ├── ipc/           # IPC handlers
│   └── core/
│       ├── markers.ts           # Ecosystem markers, cleanable dirs, system dir blacklist
│       ├── scanner.ts           # Scan + detect + description + git status
│       ├── cleaner.ts           # Artifact cleanup + permission retries
│       ├── archiver.ts          # Archive (slim down) and offline restore
│       ├── bundler.ts           # Bundle pack / verify / restore / migrate
│       ├── relocator.ts         # Cold Storage transaction engine (tar / raw / link)
│       ├── relocation-presets.ts # Common dev-folder presets
│       ├── relocation-store.ts  # Cold Storage record index
│       ├── volume-info.ts       # External volume capacity & filesystem info
│       └── path-safety.ts       # Path admission (home ∪ scanned roots)
├── preload/           # contextBridge → window.devzen
├── renderer/          # React renderer
│   └── src/
│       ├── App.tsx
│       ├── components/
│       └── utils/
└── shared/            # Types & IPC channel names shared between main / renderer
```

## 🛣 Roadmap

- [x] **MVP** (v0.1.0): project discovery + build artifact cleanup + source classification
- [x] **Windows support** (v0.2.0): launcher port, system-folder exclusion, `windows-latest` in the CI matrix
- [x] Safe GitHub project removal: delete local copy, keep remote info, one-click re-clone
- [x] Project categories & tags: personal / work / open-source clone
- [x] Duplicate detection: find multiple copies of the same repo, side-by-side compare
- [x] Quick launch: open project in your editor / terminal in one click
- [x] Cold-backup bundles for archived projects: pack into `.tar.gz` under a user-chosen backup dir with sha256 verification; restore back to original path or a new location
- [x] **Unified cross-drive path admission** (v0.3.1): `D:\workspace\...` projects are no longer blocked by a home-directory check
- [x] **Cancellable cleanup + macOS permission guide** (v0.3.3): stops the remaining folders, one-click jump to Full Disk Access
- [x] **Rust ecosystem** (v0.3.3): detects `Cargo.toml`, treats `target` as a cleanable artifact
- [x] **Gradle multi-module detection** (v0.3.4): recursively collects submodule and included-build artifacts
- [x] **Cold Storage** (v0.4.0): move folders to an external disk and restore them in place; run macOS apps from the external disk; migrate existing bundles when changing the backup dir
- [ ] Reading suggestions and more cleanup rules (prioritized by feedback)

## 🔒 Safety Policy

- Only deletes standard, reproducible build-artifact folders (whitelist)
- Cleanup / archive / pack targets must live inside the union of your home directory and previously scanned roots; **the backup dir and Cold Storage dir are chosen explicitly by you and may sit on an external disk**
- Every deletion requires a renderer-side confirm dialog
- **Extra warning for local-only projects** — non-technical users won't mistake them as recoverable
- Cleanup never follows symlinks — prevents escaping the home directory
- Cold Storage keeps a separate deny list of sources: credential folders (`.ssh` / `.gnupg` / `.aws`), Keychains, sandbox containers, Mail / Messages / Safari data and DevZen's own data can never be moved; the home directory, `Library` and `/Applications` themselves can only have their children moved
- "Run from external disk" is only offered for macOS app folders; DevZen owns the symlink it leaves behind and replaces it with the real directory on restore — it never deletes through that symlink

## License

MIT © szgenle

See [LICENSE](./LICENSE).

## 🤝 Contributing

Bug reports and PRs are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines and [CHANGELOG.md](./CHANGELOG.md) for release history.

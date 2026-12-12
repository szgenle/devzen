# DevZen

**简体中文** | [English](./README.en.md)

> 你本地所有项目的清单：扫描、去重、清理、归档，腾挪到外接盘。

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows-lightgrey.svg)](#-平台支持)
[![Electron](https://img.shields.io/badge/Electron-33-47848F.svg?logo=electron)](https://www.electronjs.org/)

先看见，再行动。DevZen 不是另一个"清理工具"，而是你本地项目的清单：哪些项目、来自哪里、占了多少空间、哪些可以安全删除。

> 📖 **想直接知道每个按钮在做什么？看 [使用说明](./docs/使用说明.md)**（按场景串联，含截图、归档/冷备包、冷区腾挪概念图、FAQ）

![DevZen 概览](./docs/assets/screenshots/4-overview-zh.png)

## 🖥 平台支持

- ✅ **macOS**：主力开发与测试平台，每个版本都有 DMG 安装包
- ✅ **Windows**：自 v0.2.0 起支持，每个版本都有 NSIS 安装包（跨盘项目如 `D:\workspace\...` 可直接扫描 / 清理 / 归档）
- 🤔 **Linux**：没有官方安装包，需要从源码构建，视社区需求评估

少数能力与平台强绑定：**应用外置运行**（冷区腾挪里给 macOS 应用原位留软链接）只对 macOS 的 `/Applications`、`~/Applications` 开放；编辑器 / 终端启动按平台给出候选列表（macOS 走 LaunchServices，Windows 走 Windows Terminal / PowerShell 等）。

如果你在 Linux 上有具体使用场景，请到 [Issues](https://github.com/szgenle/devzen/issues) 留言，会直接影响排期。

## ✨ 功能

- **扫描与清单**：默认扫描主目录（例如 `~`），也可选任意目录；自动跳过 Library / Applications / Downloads 等系统目录
- 通过 ecosystem marker file 识别项目类型（Node / Rust / Go / Python / Maven / Gradle / Android / Xcode / SwiftPM / Godot），跨生态嵌套（如 Tauri 的 `src-tauri`）与 Gradle 多模块会一并收拢到父项目
- **项目信息一目了然**：名称 / 一句话描述（读 package.json description、`Cargo.toml` 或 README） / 技术栈 / **来源**（GitHub / 远程 / 仅本地） / 可清理大小 / 上次修改时间 / **Git 是否有未提交修改**
- **清理构建产物**：勾选 + 二次确认即可删除 `node_modules` / `target` / `build` 等白名单目录，支持中途取消；macOS 权限不足时提供「去开启权限」引导
- **对“仅本地”项目强提醒**：删除构建产物前会明确告诉你“这些项目没有远程备份”
- **归档与冷备包**：归档删掉源码与大目录、保留 `.git` 与 `.env` 等本地文件（可离线 `git restore` 找回）；也可打成 `.tar.gz` 冷备包、sha256 校验通过后再删原目录，随时恢复到原路径或新位置
- **冷区腾挪**：把暂时不用的目录搬到外接盘上的「冷区目录」，需要时一键恢复到原位置；内置 40+ 常见开发目录预设并标注「搬走后的影响」；macOS 应用还支持整目录外置、原位留软链接照原路径启动
- **重复项目检测 / 分类与标签 / 一键用编辑器或终端打开 / 清理后自动重扫**

## 👥 目标用户

所有受困于"项目多且乱"的开发者——尤其是非计算机科班出身、通过 AI 编程开始写代码和接触 GitHub 的新手：他们不一定知道 `node_modules` 能删、不一定记得自己 clone 过哪些项目、也可能用 AI 生成了项目但还没推到 GitHub。DevZen 也是作者自用的工具——"项目多且乱"这个痛点他自己也同样需要解决。

## 📸 界面截图

> 截图为简体中文界面，应用内可在「设置」中切换到 English（[English screenshots](./README.en.md#-screenshots)）。

| 首页 | 概览列表 |
|---|---|
| ![首页](./docs/assets/screenshots/1-home-zh.png) | ![概览列表](./docs/assets/screenshots/4-overview-zh.png) |

| 清理列表 | 项目详情 |
|---|---|
| ![清理列表](./docs/assets/screenshots/3-cleanup-zh.png) | ![项目详情](./docs/assets/screenshots/5-detail-zh.png) |

| 归档列表 | 冷区腾挪 |
|---|---|
| ![归档列表](./docs/assets/screenshots/2-archives-zh.png) | ![冷区腾挪](./docs/assets/screenshots/6-cold-zh.png) |

## 🧱 技术栈

- Electron + electron-vite
- React 18 + TypeScript
- 主进程仅依赖 Node.js 内置模块进行扫描与清理

## 📦 安装

到 [Releases](https://github.com/szgenle/devzen/releases) 页面下载最新的 `.dmg`，双击安装即可。

> ⚠️ **首次打开提示**：当前版本采用 ad-hoc 签名（未走 Apple 公证），属于开源项目常见做法。首次打开会被 Gatekeeper 拦截，按以下任一方式处理：
>
> - **方式一**：在「应用程序」中找到 DevZen，**右键 → 打开 → 仍要打开**（仅首次需要）
> - **方式二**：终端执行一条命令清除隔离属性
>   ```bash
>   xattr -cr /Applications/DevZen.app
>   ```
>
> 如果你介意这个步骤，也可以走源码自构建（见下方「开发」段）。

## 🚀 开发

```bash
# 安装依赖（首次需联网下载 Electron 二进制，可能较慢）
npm install

# 启动开发服务（自动打开 DevZen 窗口）
npm run dev

# 类型检查
npm run typecheck

# 打包 macOS（产物在 dist/ 目录）
npm run dist:mac
```

## 📐 目录结构

```
src/
├── main/              # Electron 主进程
│   ├── index.ts       # 应用入口、BrowserWindow
│   ├── ipc/           # IPC 路由
│   └── core/
│       ├── markers.ts           # 生态 marker / 可清理目录 / 系统目录黑名单
│       ├── scanner.ts           # 扫描 + 识别 + 描述提取 + git 状态检测
│       ├── cleaner.ts           # 清理构建产物 + 权限重试
│       ├── archiver.ts          # 归档（瘦身）与离线恢复
│       ├── bundler.ts           # 冷备包打包 / 校验 / 恢复 / 迁移
│       ├── relocator.ts         # 冷区腾挪事务引擎（tar / raw / link）
│       ├── relocation-presets.ts # 常见开发目录预设
│       ├── relocation-store.ts  # 冷区条目索引
│       ├── volume-info.ts       # 外接盘容量与文件系统信息
│       └── path-safety.ts       # 路径准入（家目录 ∪ 扫描根）
├── preload/           # contextBridge 暴露 window.devzen
├── renderer/          # React 渲染层
│   └── src/
│       ├── App.tsx
│       ├── components/
│       └── utils/
└── shared/            # 主/渲染共享类型与 IPC 通道名
```

## 🛣 路线图

- [x] **MVP**（v0.1.0）：项目发现 + 构建产物清理 + 来源区分
- [x] **Windows 支持**（v0.2.0）：编辑器/终端启动适配、系统目录排除、CI 加 windows-latest 矩阵
- [x] GitHub 项目安全卸载：删本地保远程，随时一键 clone 回来
- [x] 项目分类与标签：个人 / 公司 / 开源 clone
- [x] 重复项目检测：识别同一仓库的多份副本，对比辅助决策
- [x] 快速启动入口：一键用编辑器/终端打开项目
- [x] 已归档项目冷备包：压缩为 `.tar.gz` 存到自选备份目录，sha256 校验，可恢复回原路径或新位置
- [x] **跨盘路径准入统一**（v0.3.1）：`D:\workspace\...` 这类项目不再被家目录限制误拦
- [x] **清理过程可取消 + macOS 权限引导**（v0.3.3）：中止剩余目录、一键跳转「完全磁盘访问权限」
- [x] **Rust 生态支持**（v0.3.3）：识别 `Cargo.toml`，`target` 纳入可清理产物
- [x] **Gradle 多模块识别**（v0.3.4）：递归收集子模块与嵌套 included build 的产物
- [x] **冷区腾挪**（v0.4.0）：目录搬到外接盘、一键恢复原位；macOS 应用支持外置运行；切换备份目录可迁移已有冷备包
- [ ] 阅读建议与更细的清理规则扩展（视反馈排期）

## 🔒 安全策略

- 只删除标准的、可重建的构建产物目录（白名单）
- 清理 / 归档 / 打包的操作对象限定在「家目录 ∪ 历史扫描根」之内；**备份目录与冷区目录由你显式选择，可以设在外接盘上**
- 所有删除操作必须经渲染层弹窗二次确认
- **仅本地项目额外强提醒**，避免不懂技术的用户误以为可恢复
- 清理不跟随符号链接，避免穿透到家目录之外
- 冷区腾挪的源目录有独立黑名单：凭据目录（`.ssh` / `.gnupg` / `.aws`）、钥匙串、沙盒容器、邮件 / 信息 / Safari 等用户数据、DevZen 自身数据一律不可搬；家目录、`Library`、`/Applications` 只能搬其子目录
- 「外置运行」只对 macOS 应用目录开放，原位软链接由 DevZen 维护；恢复时优先用真实目录替换软链接，绝不顺着软链接删到外接盘之外

## License

MIT © szgenle

详见 [LICENSE](./LICENSE)。

## 🤝 贡献

欢迎通过 Issue 反馈问题或提交 PR，贡献规范见 [CONTRIBUTING.md](./CONTRIBUTING.md)，版本变更记录见 [CHANGELOG.md](./CHANGELOG.md)。

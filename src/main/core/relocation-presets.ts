import path from 'node:path';
import type { RelocationPresetCategory } from '@shared/types';

/**
 * 常见开发目录预设：腾挪对话框里的快捷入口。
 *
 * 收录原则：
 *  - 只收"搬走后工具报找不到、恢复即愈"的纯目录型资产（SDK / 缓存 / 模型 / 环境）
 *  - 刻意避开会带走用户凭据或全局配置的目录：
 *      ~/.gradle 只收 caches 与 wrapper/dists（gradle.properties 里有签名密钥）
 *      ~/.ollama 只收 models（id_ed25519 是 API 密钥）
 *      ~/.cargo 只收 registry 与 git（bin 里的工具链本体不能动）
 *  - 路径全部相对家目录；不存在的预设由列表阶段过滤掉
 */

interface PresetDef {
  id: string;
  label: string;
  category: RelocationPresetCategory;
  /** 相对家目录的路径 */
  rel: string;
  /** 含不可再生内容（如 Xcode Archives），搬移前给更强的提示 */
  irreplaceable?: boolean;
}

export const PRESET_DEFS: PresetDef[] = [
  // ---- 移动开发 ----
  { id: 'android-sdk', label: 'Android SDK', category: 'mobile', rel: 'Library/Android/sdk' },
  { id: 'android-avd', label: 'Android 模拟器镜像', category: 'mobile', rel: '.android/avd' },
  { id: 'android-studio-cache', label: 'Android Studio 缓存', category: 'mobile', rel: 'Library/Caches/Google/AndroidStudio' },
  { id: 'gradle-caches', label: 'Gradle 缓存', category: 'mobile', rel: '.gradle/caches' },
  { id: 'gradle-wrapper', label: 'Gradle Wrapper 发行版', category: 'mobile', rel: '.gradle/wrapper/dists' },

  // ---- Apple 生态 ----
  { id: 'xcode-derived-data', label: 'Xcode DerivedData', category: 'apple', rel: 'Library/Developer/Xcode/DerivedData' },
  { id: 'xcode-device-support', label: 'Xcode 设备支持文件', category: 'apple', rel: 'Library/Developer/Xcode/iOS DeviceSupport' },
  { id: 'xcode-archives', label: 'Xcode 归档', category: 'apple', rel: 'Library/Developer/Xcode/Archives', irreplaceable: true },
  { id: 'simulator-caches', label: '模拟器缓存', category: 'apple', rel: 'Library/Developer/CoreSimulator/Caches' },
  { id: 'cocoapods-specs', label: 'CocoaPods Specs 仓库', category: 'apple', rel: '.cocoapods' },
  { id: 'cocoapods-cache', label: 'CocoaPods 缓存', category: 'apple', rel: 'Library/Caches/CocoaPods' },
  { id: 'unity-cache', label: 'Unity 缓存', category: 'apple', rel: 'Library/Unity/cache' },
  { id: 'godot-templates', label: 'Godot 导出模板', category: 'apple', rel: 'Library/Application Support/Godot/export_templates' },

  // ---- 前端 ----
  { id: 'npm-cache', label: 'npm 缓存', category: 'web', rel: '.npm/_cacache' },
  { id: 'pnpm-store', label: 'pnpm store', category: 'web', rel: 'Library/pnpm/store' },
  { id: 'pnpm-cache', label: 'pnpm 缓存', category: 'web', rel: 'Library/Caches/pnpm' },
  { id: 'yarn-cache', label: 'Yarn 缓存', category: 'web', rel: 'Library/Caches/Yarn' },
  { id: 'bun-cache', label: 'bun 缓存', category: 'web', rel: '.bun/install/cache' },
  { id: 'electron-cache', label: 'Electron 下载缓存', category: 'web', rel: 'Library/Caches/electron' },
  { id: 'electron-builder-cache', label: 'electron-builder 缓存', category: 'web', rel: 'Library/Caches/electron-builder' },
  { id: 'playwright', label: 'Playwright 浏览器', category: 'web', rel: 'Library/Caches/ms-playwright' },
  { id: 'puppeteer', label: 'Puppeteer 浏览器', category: 'web', rel: '.cache/puppeteer' },

  // ---- 后端 ----
  { id: 'maven', label: 'Maven 本地仓库', category: 'backend', rel: '.m2/repository' },
  { id: 'cargo-registry', label: 'Cargo 注册表缓存', category: 'backend', rel: '.cargo/registry' },
  { id: 'cargo-git', label: 'Cargo git 依赖', category: 'backend', rel: '.cargo/git' },
  { id: 'rustup-toolchains', label: 'Rust 工具链', category: 'backend', rel: '.rustup/toolchains' },
  { id: 'go-mod', label: 'Go 模块缓存', category: 'backend', rel: 'go/pkg/mod' },
  { id: 'go-build', label: 'Go 构建缓存', category: 'backend', rel: 'Library/Caches/go-build' },
  { id: 'nuget', label: 'NuGet 包缓存', category: 'backend', rel: '.nuget/packages' },
  { id: 'homebrew-cache', label: 'Homebrew 下载缓存', category: 'backend', rel: 'Library/Caches/Homebrew' },
  { id: 'konan', label: 'Kotlin/Native 工具链', category: 'backend', rel: '.konan' },

  // ---- Python 环境 ----
  { id: 'pip-cache', label: 'pip 缓存', category: 'python', rel: 'Library/Caches/pip' },
  { id: 'uv-cache', label: 'uv 缓存', category: 'python', rel: '.cache/uv' },
  { id: 'pyenv-versions', label: 'pyenv Python 版本', category: 'python', rel: '.pyenv/versions' },
  { id: 'miniconda-envs', label: 'Miniconda 环境', category: 'python', rel: 'miniconda3/envs' },
  { id: 'anaconda-envs', label: 'Anaconda 环境', category: 'python', rel: 'anaconda3/envs' },
  { id: 'virtualenvs', label: 'virtualenvwrapper 环境', category: 'python', rel: '.virtualenvs' },

  // ---- AI / 模型 ----
  { id: 'ollama-models', label: 'Ollama 模型', category: 'ai', rel: '.ollama/models' },
  { id: 'huggingface', label: 'Hugging Face 模型缓存', category: 'ai', rel: '.cache/huggingface/hub' },
  { id: 'torch', label: 'PyTorch 模型缓存', category: 'ai', rel: '.cache/torch' },

  // ---- 工具 ----
  { id: 'jetbrains-cache', label: 'JetBrains IDE 缓存', category: 'tools', rel: 'Library/Caches/JetBrains' }
];

/** 按 id 查预设定义（用于给记录标 presetId 以及渲染层取 label） */
export function findPresetDef(id: string | null | undefined): PresetDef | null {
  if (!id) return null;
  return PRESET_DEFS.find((p) => p.id === id) ?? null;
}

/** 预设绝对路径（相对家目录展开） */
export function presetPath(def: PresetDef, home: string): string {
  return path.join(home, ...def.rel.split('/'));
}

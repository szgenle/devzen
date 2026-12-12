import { promises as fs } from 'original-fs';
import path from 'node:path';
import type { RelocationPresetCategory, RelocationPresetId } from '@shared/types';

/**
 * 常见开发目录预设：腾挪对话框里的快捷入口。
 *
 * 收录原则：
 *  - 只收"搬走后工具报找不到、恢复即愈"的纯目录型资产（SDK / 缓存 / 模型 / 环境）
 *  - 刻意避开会带走用户凭据或全局配置的目录：
 *      ~/.gradle 只收 caches 与 wrapper/dists（gradle.properties 里有签名密钥）
 *      ~/.ollama 只收 models（id_ed25519 是 API 密钥）
 *      ~/.cargo 只收 registry 与 git（bin 里的工具链本体不能动）
 *  - 路径全部相对家目录；不存在的预设由列表阶段过滤掉。目录名带版本号时（如 AndroidStudio2025.3）
 *    末段写成 "前缀*"，取版本最新的一个
 *  - 展示名和「搬走后有什么影响」的说明都在渲染层 utils/i18n.ts，以 id 为键，缺一条 TS 就会报错
 */

interface PresetDef {
  id: RelocationPresetId;
  category: RelocationPresetCategory;
  /** 相对家目录的路径；末段以 * 结尾表示父目录下以该前缀开头的子目录（目录名带版本号时用） */
  rel: string;
  /**
   * 含丢了就无法重建的内容，腾挪前强制勾选「我已了解上述风险」。
   * 和说明里「含不可再生的数据」那一档不是一回事：那一档只表示工具不会自动重建，
   * 内容还能重新下载或手工重建的（模型、conda 环境等）不算；这里只收 Xcode 归档、
   * IDE 系统目录里的 Local History 这类真正造不回来的。
   */
  irreplaceable?: boolean;
}

export const PRESET_DEFS: PresetDef[] = [
  // ---- 移动开发 ----
  { id: 'android-sdk', category: 'mobile', rel: 'Library/Android/sdk' },
  { id: 'android-avd', category: 'mobile', rel: '.android/avd' },
  // 系统目录带版本号（~/Library/Caches/Google/AndroidStudio2025.3 这种），用前缀匹配取最新版。
  // 里面有 Local History，丢了无法重建，所以强制确认
  { id: 'android-studio-cache', category: 'mobile', rel: 'Library/Caches/Google/AndroidStudio*', irreplaceable: true },
  { id: 'gradle-caches', category: 'mobile', rel: '.gradle/caches' },
  { id: 'gradle-wrapper', category: 'mobile', rel: '.gradle/wrapper/dists' },

  // ---- Apple 生态 ----
  { id: 'xcode-derived-data', category: 'apple', rel: 'Library/Developer/Xcode/DerivedData' },
  { id: 'xcode-device-support', category: 'apple', rel: 'Library/Developer/Xcode/iOS DeviceSupport' },
  { id: 'xcode-archives', category: 'apple', rel: 'Library/Developer/Xcode/Archives', irreplaceable: true },
  { id: 'simulator-caches', category: 'apple', rel: 'Library/Developer/CoreSimulator/Caches' },
  { id: 'cocoapods-specs', category: 'apple', rel: '.cocoapods' },
  { id: 'cocoapods-cache', category: 'apple', rel: 'Library/Caches/CocoaPods' },
  // 两个版本各自的 Package Manager 全局缓存：Unity 6 起换到了 ~/Library/Caches/Unity/upm
  { id: 'unity-cache', category: 'apple', rel: 'Library/Unity/cache' },
  { id: 'unity-upm-cache', category: 'apple', rel: 'Library/Caches/Unity/upm' },
  { id: 'godot-templates', category: 'apple', rel: 'Library/Application Support/Godot/export_templates' },

  // ---- 前端 ----
  { id: 'npm-cache', category: 'web', rel: '.npm/_cacache' },
  { id: 'pnpm-store', category: 'web', rel: 'Library/pnpm/store' },
  { id: 'pnpm-cache', category: 'web', rel: 'Library/Caches/pnpm' },
  { id: 'yarn-cache', category: 'web', rel: 'Library/Caches/Yarn' },
  { id: 'bun-cache', category: 'web', rel: '.bun/install/cache' },
  { id: 'electron-cache', category: 'web', rel: 'Library/Caches/electron' },
  { id: 'electron-builder-cache', category: 'web', rel: 'Library/Caches/electron-builder' },
  { id: 'playwright', category: 'web', rel: 'Library/Caches/ms-playwright' },
  { id: 'puppeteer', category: 'web', rel: '.cache/puppeteer' },

  // ---- 后端 ----
  { id: 'maven', category: 'backend', rel: '.m2/repository' },
  { id: 'cargo-registry', category: 'backend', rel: '.cargo/registry' },
  { id: 'cargo-git', category: 'backend', rel: '.cargo/git' },
  { id: 'rustup-toolchains', category: 'backend', rel: '.rustup/toolchains' },
  { id: 'go-mod', category: 'backend', rel: 'go/pkg/mod' },
  { id: 'go-build', category: 'backend', rel: 'Library/Caches/go-build' },
  { id: 'nuget', category: 'backend', rel: '.nuget/packages' },
  { id: 'homebrew-cache', category: 'backend', rel: 'Library/Caches/Homebrew' },
  { id: 'konan', category: 'backend', rel: '.konan' },

  // ---- Python 环境 ----
  { id: 'pip-cache', category: 'python', rel: 'Library/Caches/pip' },
  { id: 'uv-cache', category: 'python', rel: '.cache/uv' },
  { id: 'pyenv-versions', category: 'python', rel: '.pyenv/versions' },
  { id: 'miniconda-envs', category: 'python', rel: 'miniconda3/envs' },
  { id: 'anaconda-envs', category: 'python', rel: 'anaconda3/envs' },
  { id: 'virtualenvs', category: 'python', rel: '.virtualenvs' },

  // ---- AI / 模型 ----
  { id: 'ollama-models', category: 'ai', rel: '.ollama/models' },
  { id: 'huggingface', category: 'ai', rel: '.cache/huggingface/hub' },
  { id: 'torch', category: 'ai', rel: '.cache/torch' },

  // ---- 工具 ----
  // 各版本 IDE 的系统目录都在这里，其中有 Local History，丢了无法重建，所以强制确认
  { id: 'jetbrains-cache', category: 'tools', rel: 'Library/Caches/JetBrains', irreplaceable: true }
];

/** 按 id 查预设定义 */
export function findPresetDef(id: string | null | undefined): PresetDef | null {
  if (!id) return null;
  return PRESET_DEFS.find((p) => p.id === id) ?? null;
}

async function isDir(p: string): Promise<boolean> {
  try {
    return (await fs.stat(p)).isDirectory();
  } catch {
    return false;
  }
}

/** 预设相对路径拆成「父目录绝对路径 + 末段」 */
function splitRel(def: PresetDef, home: string): { parent: string; last: string } {
  const parts = def.rel.split('/');
  return { parent: path.join(home, ...parts.slice(0, -1)), last: parts[parts.length - 1] };
}

/**
 * 预设当前指向的目录：固定路径存在则返回它；通配预设返回已存在的、版本最新的那个子目录。
 * 不存在时返回 null —— 通配预设在目录被腾挪后解析不到，要靠 presetOwnsPath 从记录里认。
 */
export async function resolvePresetPath(def: PresetDef, home: string): Promise<string | null> {
  const { parent, last } = splitRel(def, home);
  if (!last.endsWith('*')) {
    const p = path.join(parent, last);
    return (await isDir(p)) ? p : null;
  }
  const prefix = last.slice(0, -1);
  const names = (await fs.readdir(parent).catch((): string[] => []))
    .filter((name) => name.startsWith(prefix))
    .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
  for (const name of names) {
    const p = path.join(parent, name);
    if (await isDir(p)) return p;
  }
  return null;
}

/**
 * 某个路径是否属于该预设：固定路径直接比较；通配预设按父目录 + 名称前缀匹配。
 * 路径比较函数由调用方注入（relocator 里已有 samePath，这里不重复实现）。
 */
export function presetOwnsPath(
  def: PresetDef,
  home: string,
  target: string,
  samePath: (a: string, b: string) => boolean
): boolean {
  const { parent, last } = splitRel(def, home);
  if (!last.endsWith('*')) return samePath(target, path.join(parent, last));
  return (
    samePath(path.dirname(target), parent) && path.basename(target).startsWith(last.slice(0, -1))
  );
}

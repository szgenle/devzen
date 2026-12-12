import path from 'node:path';
import { app } from 'electron';
import { listAll as listHistory } from './history-store.js';

/**
 * 跨模块共享的路径安全准入。
 *
 * 准入分两类，标准不同：
 *  - **操作对象**（要删除、搬走或写入用户既有内容的目录：项目路径、恢复目标、腾挪源目录）
 *    必须位于 home 或某个已扫描根之内（含等于自身）→ ensureInsideAllowedRoot
 *  - **存放目的地**（只用来存放本应用自己生成的文件：备份目录、冷区目录）只要求绝对路径
 *    → ensureAbsoluteDir。冷备的本意就是放到外接盘上，若也卡在 home / 已扫描根内，
 *    用户把备份目录设到 /Volumes/xxx 后打包、迁移都会被误拒
 *
 * 历史教训：早期 cleaner / bundler / archiver 各自硬卡 `os.homedir()` 内才允许操作，
 * 这在 macOS 单盘场景没问题，但在 Windows 多盘工作流（`D:\workspace\...`）下会
 * 把所有合法操作都误拒——因为 `path.relative('C:\\Users\\xxx', 'D:\\...')`
 * 跨盘符返回的就是绝对路径 `D:\...`，触发 `path.isAbsolute(rel)` 判定失败。
 *
 * ensureInsideAllowedRoot 的策略：**target 必须位于 home 或某个已扫描根之内（含等于自身）**。
 * - 已扫描根来自 `history-store` 的 `listAll()`，覆盖 D:\workspace 这类用户主动扫过的目录
 * - home 作为兜底，覆盖 ~/Dev 等典型 macOS / Linux 项目目录
 * - 跨盘符通过对比 normalize 后的字符串解决，不再依赖 `path.relative` 的"绝对路径"语义
 * - Windows 不区分大小写，比较时统一转小写
 *
 * 若需要更严格的子目录白名单（如 cleaner 那样要求"项目根 + `node_modules` 等指定目录名"），
 * 由调用方在通过本校验后再叠加，本模块只负责"边界外不准动"。
 */

const IS_WIN = process.platform === 'win32';

function normalizeForCompare(p: string): string {
  const n = path.normalize(p);
  return IS_WIN ? n.toLowerCase() : n;
}

/** target 是否严格位于 base 之下，或与 base 完全相同 */
export function isInsideOrEqual(target: string, base: string): boolean {
  const t = normalizeForCompare(target);
  const b = normalizeForCompare(base);
  if (t === b) return true;
  const rel = path.relative(b, t);
  // 跨盘符时 rel 是绝对路径；逃逸时以 `..` 开头；空串表示等价（已上方处理）
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

/** 收集所有允许的根：用户家目录 + 历史扫描根 */
function getAllowedBases(): string[] {
  const bases: string[] = [];
  try {
    const home = app.getPath('home');
    if (home) bases.push(path.normalize(home));
  } catch {
    // 主进程未 ready 等极端场景，忽略
  }
  try {
    for (const e of listHistory()) {
      if (e.rootDir) bases.push(path.normalize(e.rootDir));
    }
  } catch {
    // 读历史失败不影响 home 兜底
  }
  return bases;
}

/**
 * 抛错版准入校验（操作对象）：target 必须为绝对路径，且位于 home 或某个已扫描根之内。
 * 适用于 bundler / ipc 等需要中断流程的入口。
 */
export function ensureInsideAllowedRoot(target: string, label = '路径'): void {
  if (!path.isAbsolute(target)) throw new Error(`${label}必须为绝对路径`);
  const bases = getAllowedBases();
  if (bases.length === 0) throw new Error('无法确定允许的根目录');
  const normalized = path.normalize(target);
  if (!bases.some((b) => isInsideOrEqual(normalized, b))) {
    throw new Error(`出于安全考虑，${label}必须位于已扫描的目录或用户家目录内`);
  }
}

/**
 * 返回值版准入校验：通过返回 null，否则返回错误描述。
 * 适用于 archiver 那种需要把校验结果写进结构化结果对象的场景。
 */
export function checkInsideAllowedRoot(
  target: string,
  label = '路径'
): string | null {
  try {
    ensureInsideAllowedRoot(target, label);
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}

/**
 * 布尔版准入判断：通过返回 true，不产生文案，判定规则与 ensureInsideAllowedRoot 完全相同。
 * 供需要按界面语言自带提示的调用方（冷区腾挪）使用。
 */
export function isInsideAllowedRoot(target: string): boolean {
  return checkInsideAllowedRoot(target) === null;
}

/**
 * 「存放目的地」准入：target 必须为绝对路径，此外不做范围限制。
 *
 * 适用于备份目录这类由用户自选、只用来存放本应用自己生成的文件的目录（常在外接盘上）。
 * 本应用在其中只会新建自己的文件、删除自己索引里记录过的文件，不碰用户既有内容，
 * 所以不需要 ensureInsideAllowedRoot 那套边界；目录不可用时由调用方的 mkdir / 写入报错暴露。
 */
export function ensureAbsoluteDir(target: string, label = '目录'): void {
  if (!path.isAbsolute(target)) throw new Error(`${label}必须为绝对路径`);
}

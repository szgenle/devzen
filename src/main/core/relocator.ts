import {
  promises as fs,
  constants as fsConstants,
  createReadStream,
  createWriteStream
} from 'original-fs';
import type { Dirent } from 'node:fs';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import crypto from 'node:crypto';
import { app } from 'electron';
import * as tar from 'tar';
import type {
  AppSettings,
  ColdStorageInfo,
  RelocateResult,
  RelocationPreflightResult,
  RelocationProgress,
  RelocationRecord,
  RelocationStorageMode,
  RelocationPreset,
  RestoreRelocationResult,
  UiLang
} from '@shared/types';
import * as relocationStore from './relocation-store.js';
import * as settingsStore from './settings-store.js';
import { getVolumeInfo, isNativeFileSystem } from './volume-info.js';
import { PRESET_DEFS, presetOwnsPath, resolvePresetPath } from './relocation-presets.js';
import { isInsideAllowedRoot } from './path-safety.js';
import { clearReadonlyRecursive } from './cleaner.js';
import { relocationMessages } from './relocation-messages.js';
import type { ManifestSubject, RelocationMessages } from './relocation-messages.js';

/**
 * 冷区腾挪事务引擎。
 *
 * 一次腾挪 = 校验源目录 → 统计（生成清单）→ 写冷区副本 → 回读校验 → 才删源目录 → 落记录。
 * 任一步失败都不触碰源目录；唯独"删源"这一步失败时副本已经安全落盘，此时保留记录并返回
 * warning，渲染层提供「重试删除原目录」。
 *
 * 三种存储形态：
 *  - tar：macOS 用系统自带 bsdtar（pax + mac-metadata，xattr / 权限 / symlink / hardlink 全保真，
 *    npm tar 会丢全部 xattr）。stdout 经 Node 管道落盘，边写边算 sha256；其他平台退化为 npm tar。
 *    包内布局：devzen-manifest.json + <原目录名>/...
 *  - raw：macOS 用 ditto 整目录复制到冷区临时目录，扫描副本生成清单，与源清单指纹一致后 rename
 *    到正式目录。目标盘为非原生文件系统（exFAT 等）时，比对清单忽略 symlink 与 ._* AppleDouble 条目。
 *  - link：复制方式同 raw，删源后在原位留一个指向副本的软链接——应用仍按原路径访问外接盘上的副本，
 *    盘连接时可直接运行，未连接时打不开。只对 /Applications、~/Applications 下的应用目录开放。
 *
 * 冷区目录布局（storageRoot = 设置里选的外接盘目录）：
 *  <name>-<时间戳>.devzen.tar      tar 副本
 *  <name>-<时间戳>/                 raw / link 副本
 *  <name>-<时间戳>.devzen.json      副本旁的记录（raw 模式附带清单），主盘索引丢失时的找回依据
 *  devzen-cold.json                 整份索引镜像（relocation-store.mirrorTo）
 *
 * 所有删除走 original-fs（asar-aware 的 node:fs 对 .asar 路径会假删除），
 * 并复用 cleaner 的"清只读位后重试"策略。
 *
 * 预检警告与失败原因要跟着界面语言走，而语言偏好只在渲染层：对外入口收 lang（UiLang），
 * 换成 relocation-messages 的文案对象后沿调用链显式往下传，主进程内部不存语言状态。
 */

const MANIFEST_NAME = 'devzen-manifest.json';
const TAR_SUFFIX = '.devzen.tar';
const SIDECAR_SUFFIX = '.devzen.json';
const BSDTAR = '/usr/bin/tar';
const DITTO = '/usr/bin/ditto';
const IS_MAC = process.platform === 'darwin';
const IS_WIN = process.platform === 'win32';
/** 源目录统计并发度 */
const SCAN_CONCURRENCY = 16;
/** 进度推送节流间隔 */
const PROGRESS_INTERVAL_MS = 100;
const execFileAsync = promisify(execFile);

type Emit = (p: RelocationProgress) => void;
type RmError = { error: string; code?: string };

/** 同一时刻只允许一个腾挪 / 恢复事务 */
let busy = false;

/** 复制清单：tar 模式打进包内；raw 模式写在副本旁的 sidecar 里 */
interface CopyManifest {
  version: 1;
  id: string;
  originalPath: string;
  name: string;
  relocatedAt: number;
  sizeBytes: number;
  entryCount: number;
  /** socket 等不会被 tar 归档的条目数（恢复时用来校正期望条目数） */
  skippedSpecials: number;
  /** 清单行：f:<rel>:<size> / d:<rel> / l:<rel>:<target> / o:<rel>
   * （tar 模式打进包内；raw / link 模式写在副本旁的 sidecar 里） */
  entries: string[];
}

/** 副本旁的 sidecar 文件 */
interface SidecarFile {
  version: 1;
  record: RelocationRecord;
  manifest?: CopyManifest;
}

interface TreeScan {
  sizeBytes: number;
  entryCount: number;
  /** socket 等不会被 tar 归档的条目数 */
  skippedSpecials: number;
  /** FIFO / socket / 设备文件总数：ditto 遇到 FIFO 会阻塞在 open()，raw 模式据此直接拒绝 */
  specialCount: number;
  unreadable: number;
  hasSymlinks: boolean;
  lines: string[];
}

// ---------------------------------------------------------------------------
// 基础工具
// ---------------------------------------------------------------------------

async function isDir(p: string): Promise<boolean> {
  try {
    return (await fs.stat(p)).isDirectory();
  } catch {
    return false;
  }
}

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p, fsConstants.F_OK);
    return true;
  } catch {
    return false;
  }
}

/** p 处是否为真实目录；软链接不算（link 模式留在原位的正是软链接） */
async function realDirExists(p: string): Promise<boolean> {
  try {
    return (await fs.lstat(p)).isDirectory();
  } catch {
    return false;
  }
}

/** p 是否是指向 target 的软链接（按字面比较链接目标，不解析） */
async function linkPointsTo(p: string, target: string): Promise<boolean> {
  try {
    if (!(await fs.lstat(p)).isSymbolicLink()) return false;
    return samePath(await fs.readlink(p), target);
  } catch {
    return false;
  }
}

/** 在 linkPath 创建指向 target 的软链接；成功返回 null */
async function createLink(linkPath: string, target: string): Promise<RmError | null> {
  try {
    await fs.symlink(target, linkPath);
    return null;
  } catch (e) {
    return { error: (e as Error).message, code: (e as NodeJS.ErrnoException).code };
  }
}

/** 删除文件 / 目录，失败静默（清理路径用） */
async function safeRm(p: string): Promise<void> {
  try {
    await fs.rm(p, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  } catch {
    // ignore
  }
}

/**
 * 删除文件 / 目录并校验结果。EPERM / EACCES / ENOTEMPTY 时先递归清只读位再重试
 * （macOS 下 DevZen 等打包 app 目录、Windows node_modules 常见）。
 */
async function removePath(target: string, msg: RelocationMessages): Promise<RmError | null> {
  const opts = { recursive: true, force: true, maxRetries: 5, retryDelay: 200 };
  try {
    await fs.rm(target, opts);
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (code !== 'EPERM' && code !== 'EACCES' && code !== 'ENOTEMPTY') {
      return { error: (e as Error).message, code };
    }
    try {
      await clearReadonlyRecursive(target);
      await fs.rm(target, opts);
    } catch (e2) {
      return { error: (e2 as Error).message, code: (e2 as NodeJS.ErrnoException).code };
    }
  }
  if (await pathExists(target)) {
    return { error: msg.partialRemoveFailed };
  }
  return null;
}

async function clearDirContents(dir: string): Promise<void> {
  let entries: string[] = [];
  try {
    entries = await fs.readdir(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    await safeRm(path.join(dir, name));
  }
}

/** Windows 文件名 sanitize：替换非法字符，去除首尾空格/点，限制长度 */
function sanitizeFileName(name: string): string {
  const cleaned = name
    .replace(/[<>:"|?*\\/\x00-\x1f]/g, '_')
    .replace(/^[ .]+|[ .]+$/g, '');
  const safe = cleaned.length > 0 ? cleaned : 'dir';
  return safe.slice(0, 120);
}

/** 时间戳 → YYYYMMDD-HHmmss */
function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
    `-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  );
}

/** 路径比较：macOS 默认不区分大小写，Windows 不区分；统一折叠后比较更严格 */
function foldPath(p: string): string {
  const n = path.normalize(p);
  return IS_WIN || IS_MAC ? n.toLowerCase() : n;
}

function samePath(a: string, b: string): boolean {
  return foldPath(a) === foldPath(b);
}

/** child 是否等于 parent 或严格位于其下 */
function isSameOrInside(child: string, parent: string): boolean {
  const c = foldPath(child);
  const p = foldPath(parent);
  if (c === p) return true;
  const rel = path.relative(p, c);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

/** 提示语里的路径：家目录内显示为 ~/... */
function displayPath(p: string): string {
  let home: string;
  try {
    home = app.getPath('home');
  } catch {
    return p;
  }
  return isSameOrInside(p, home) ? `~${p.slice(home.length)}` : p;
}

/** 进度节流：每 100ms 最多推一次，避免主线程被 IPC 刷爆 */
function makeProgress(id: string, emit: Emit) {
  let last = 0;
  return (
    phase: RelocationProgress['phase'],
    bytesProcessed: number,
    bytesTotal: number,
    currentEntry?: string
  ): void => {
    const now = Date.now();
    if (now - last < PROGRESS_INTERVAL_MS) return;
    last = now;
    emit({ id, phase, bytesProcessed, bytesTotal, currentEntry });
  };
}

async function fileSha256(file: string, onBytes?: (bytes: number, total: number) => void): Promise<string> {
  const total = (await fs.stat(file)).size;
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    let bytes = 0;
    const stream = createReadStream(file);
    stream.on('data', (chunk: string | Buffer) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      hash.update(buf);
      bytes += buf.length;
      onBytes?.(bytes, total);
    });
    stream.on('error', reject);
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

// ---------------------------------------------------------------------------
// 清单：扫描 / 指纹 / 可比形态
// ---------------------------------------------------------------------------

/**
 * 并发遍历目录树，产出体积、条目数、symlink 标记与清单行。
 * 不跟随 symlink（与 tar / ditto 的默认行为一致），lstat 不跟随所以 symlink 目标不计体积。
 */
async function scanTree(root: string, onTick?: (scan: TreeScan, current: string) => void): Promise<TreeScan> {
  const scan: TreeScan = {
    sizeBytes: 0,
    entryCount: 0,
    skippedSpecials: 0,
    specialCount: 0,
    unreadable: 0,
    hasSymlinks: false,
    lines: []
  };
  const queue: Array<{ abs: string; rel: string }> = [{ abs: root, rel: '' }];
  let pending = 0;

  const processDir = async ({ abs, rel }: { abs: string; rel: string }): Promise<void> => {
    let entries: Dirent[];
    try {
      entries = await fs.readdir(abs, { withFileTypes: true });
    } catch {
      scan.unreadable++;
      return;
    }
    for (const e of entries) {
      const childAbs = path.join(abs, e.name);
      const childRel = rel ? `${rel}/${e.name}` : e.name;
      scan.entryCount++;
      if (e.isSymbolicLink()) {
        scan.hasSymlinks = true;
        let target = '';
        try {
          target = await fs.readlink(childAbs);
        } catch {
          scan.unreadable++;
        }
        scan.lines.push(`l:${childRel}:${target}`);
      } else if (e.isDirectory()) {
        scan.lines.push(`d:${childRel}`);
        queue.push({ abs: childAbs, rel: childRel });
      } else if (e.isFile()) {
        let size = -1;
        try {
          size = (await fs.lstat(childAbs)).size;
          scan.sizeBytes += size;
        } catch {
          scan.unreadable++;
        }
        scan.lines.push(size >= 0 ? `f:${childRel}:${size}` : `f:${childRel}:-1`);
      } else {
        // FIFO 会被 tar 归档；socket / 设备文件会被跳过
        scan.specialCount++;
        if (!e.isFIFO()) scan.skippedSpecials++;
        scan.lines.push(`o:${childRel}`);
      }
      if (scan.entryCount % 512 === 0) onTick?.(scan, childRel);
    }
  };

  // 工作池：队列暂时为空不代表结束（其他 worker 可能正在读目录），用 pending 计数判断
  const worker = async (): Promise<void> => {
    for (;;) {
      const item = queue.shift();
      if (!item) {
        if (pending === 0) return;
        await new Promise<void>((r) => setImmediate(r));
        continue;
      }
      pending++;
      try {
        await processDir(item);
      } finally {
        pending--;
      }
    }
  };
  await Promise.all(Array.from({ length: SCAN_CONCURRENCY }, worker));
  return scan;
}

function digestOf(lines: string[]): string {
  return crypto.createHash('sha256').update([...lines].sort().join('\n')).digest('hex');
}

/** 取清单行里的相对路径（rel 含冒号时可能截断，但两侧用同一函数解析，仍可一致比对） */
function relOf(line: string): string {
  const first = line.indexOf(':');
  const second = line.indexOf(':', first + 1);
  return second === -1 ? line.slice(first + 1) : line.slice(first + 1, second);
}

/**
 * 非原生文件系统（exFAT / FAT / NTFS）上，ditto 会把 symlink 变成普通文件（或丢失），
 * 并为带 xattr 的文件生成 ._* AppleDouble 伴生文件。比对时在两侧同时忽略这些差异。
 */
function comparableLines(
  expected: string[],
  actual: string[],
  nativeFs: boolean
): { expected: string[]; actual: string[] } {
  if (nativeFs) return { expected, actual };
  const symlinkRels = new Set(expected.filter((l) => l.startsWith('l:')).map(relOf));
  const keep = (line: string, isActual: boolean): boolean => {
    if (line.startsWith('l:')) return false;
    const rel = relOf(line);
    if (path.basename(rel).startsWith('._')) return false;
    // 源里的 symlink 在副本里可能变成了同名普通文件
    if (isActual && symlinkRels.has(rel)) return false;
    return true;
  };
  return { expected: expected.filter((l) => keep(l, false)), actual: actual.filter((l) => keep(l, true)) };
}

async function isNativeAt(p: string): Promise<boolean> {
  const volume = await getVolumeInfo(p);
  return isNativeFileSystem(volume?.fsType ?? null);
}

/** 冷区需要的空间：tar 每条目 512 字节头 + 最多 511 字节补齐，按 1KB/条目估算再留 1MB 余量 */
function requiredBytes(mode: RelocationStorageMode, scan: TreeScan): number {
  return mode === 'tar' ? scan.sizeBytes + scan.entryCount * 1024 + 1024 * 1024 : scan.sizeBytes + 1024 * 1024;
}

/** raw 模式的特殊文件拦截：ditto 读 FIFO 会永久阻塞，socket / 设备文件也无法复制；tar 模式则能归档 FIFO、跳过 socket */
function rawSpecialError(scan: TreeScan, msg: RelocationMessages): string | null {
  return scan.specialCount > 0 ? msg.specialFiles(scan.specialCount) : null;
}

// ---------------------------------------------------------------------------
// 外部命令：bsdtar / ditto（macOS），npm tar / fs.cp（其他平台）
// ---------------------------------------------------------------------------

/**
 * bsdtar 打包到文件：stdout 经 Node 侧管道计算 sha256 + 字节进度，再落盘。
 * 退出码非 0 视为失败（socket 被跳过等只是 stderr 警告，不影响退出码）。
 */
function bsdtarCreate(
  extraArgs: string[],
  outFile: string,
  onBytes: (n: number) => void,
  msg: RelocationMessages
): Promise<{ sha256: string; bytes: number }> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      BSDTAR,
      ['--format=pax', '--mac-metadata', '--acls', '--xattrs', '-cf', '-', ...extraArgs],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    );
    const hash = crypto.createHash('sha256');
    const out = createWriteStream(outFile);
    let bytes = 0;
    let errText = '';
    let childDone = false;
    let childCode: number | null = null;
    let childSignal: NodeJS.Signals | null = null;
    let outDone = false;
    let settled = false;

    const settle = (): void => {
      if (settled || !childDone || !outDone) return;
      settled = true;
      if (childCode !== 0) {
        reject(new Error(msg.commandFailed('tar', childCode, childSignal, errText)));
      } else {
        resolve({ sha256: hash.digest('hex'), bytes });
      }
    };
    const fail = (err: Error): void => {
      if (settled) return;
      settled = true;
      child.kill();
      out.destroy();
      reject(err);
    };

    child.stderr!.setEncoding('utf8');
    child.stderr!.on('data', (d: string) => {
      errText = (errText + d).slice(-64 * 1024);
    });
    child.stdout!.on('data', (chunk: Buffer) => {
      hash.update(chunk);
      bytes += chunk.length;
      onBytes(chunk.length);
    });
    child.stdout!.on('error', fail);
    out.on('error', fail);
    child.on('error', fail);
    child.on('close', (code, signal) => {
      childCode = code;
      childSignal = signal;
      childDone = true;
      settle();
    });
    out.on('close', () => {
      outDone = true;
      settle();
    });
    child.stdout!.pipe(out);
  });
}

/** bsdtar 解包；`-v` 会把每个条目以 `x ./name` 形式打到 stderr，用来计数进度 */
function bsdtarExtract(
  archive: string,
  dest: string,
  onEntry: (name: string) => void,
  msg: RelocationMessages
): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(BSDTAR, ['-xpvf', archive, '-C', dest], { stdio: ['ignore', 'ignore', 'pipe'] });
    let errText = '';
    let pendingLine = '';
    let settled = false;
    const stderr = child.stderr!;
    stderr.setEncoding('utf8');
    const handle = (text: string): void => {
      for (const line of text.split('\n')) {
        const m = line.match(/^x\s+(.*)$/);
        if (m) onEntry(m[1]);
      }
    };
    stderr.on('data', (d: string) => {
      errText = (errText + d).slice(-16 * 1024);
      pendingLine += d;
      const parts = pendingLine.split('\n');
      pendingLine = parts.pop() ?? '';
      handle(parts.join('\n'));
    });
    stderr.on('end', () => {
      if (pendingLine) handle(pendingLine);
    });
    child.on('error', (err: Error) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
    child.on('close', (code, signal) => {
      if (settled) return;
      settled = true;
      if (code === 0) resolve();
      else reject(new Error(msg.commandFailed('tar', code, signal, errText)));
    });
  });
}

/** 整目录复制：macOS 用 ditto（保留 xattr / 权限 / symlink，`-V` 每个文件一行可作进度）；其他平台 fs.cp */
function rawCopy(src: string, dst: string, onEntry: () => void, msg: RelocationMessages): Promise<void> {
  if (!IS_MAC) {
    return fs.cp(src, dst, { recursive: true, dereference: false, verbatimSymlinks: true, preserveTimestamps: true });
  }
  return new Promise<void>((resolve, reject) => {
    const child = spawn(DITTO, ['-V', src, dst], { stdio: ['ignore', 'ignore', 'pipe'] });
    let errText = '';
    let pendingLine = '';
    const stderr = child.stderr!;
    stderr.setEncoding('utf8');
    stderr.on('data', (d: string) => {
      errText = (errText + d).slice(-16 * 1024);
      pendingLine += d;
      const parts = pendingLine.split('\n');
      pendingLine = parts.pop() ?? '';
      for (const line of parts) {
        if (/^copying (file|dir)/.test(line)) onEntry();
      }
    });
    child.on('error', reject);
    child.on('close', (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(msg.commandFailed('ditto', code, signal, errText)));
    });
  });
}

// ---------------------------------------------------------------------------
// 应用安装目录（macOS）
// ---------------------------------------------------------------------------

/** macOS 应用安装根目录：/Applications 与 ~/Applications */
function appInstallRoots(): string[] {
  if (!IS_MAC) return [];
  const roots = ['/Applications'];
  try {
    roots.push(path.join(app.getPath('home'), 'Applications'));
  } catch {
    // ignore
  }
  return roots;
}

/** source 是否为应用安装根目录的子目录（根本身不算） */
function insideAppInstallRoot(source: string): boolean {
  return appInstallRoots().some((root) => isSameOrInside(source, root) && !samePath(source, root));
}

/** 应用目录对应的 .app 包名（目录本身是 .app，或其下的 .app）；不是应用包时返回 null */
async function appBundleName(source: string): Promise<string | null> {
  if (!insideAppInstallRoot(source)) return null;
  const base = path.basename(source);
  if (base.endsWith('.app')) return base;
  try {
    const entries = await fs.readdir(source);
    return entries.find((n) => n.endsWith('.app')) ?? null;
  } catch {
    return null;
  }
}

/** link 形态只对应用目录开放；不满足时返回拒绝原因 */
function modeAdmissionError(
  source: string,
  mode: RelocationStorageMode,
  msg: RelocationMessages
): string | null {
  if (mode !== 'link') return null;
  return insideAppInstallRoot(source) ? null : msg.linkAppsOnly;
}

/** 正在从 source 目录内运行的进程（按可执行文件路径匹配），返回去重后的 .app 名；查不到视为无 */
async function runningAppsInside(source: string): Promise<string[]> {
  if (!IS_MAC) return [];
  let real = source;
  try {
    real = await fs.realpath(source);
  } catch {
    // ignore
  }
  const prefixes = [path.resolve(source) + path.sep, real + path.sep];
  try {
    const { stdout } = await execFileAsync('ps', ['-axo', 'comm='], {
      timeout: 10000,
      maxBuffer: 16 * 1024 * 1024
    });
    const names = new Set<string>();
    for (const line of stdout.split('\n')) {
      const p = line.trim();
      if (!prefixes.some((pre) => p.startsWith(pre))) continue;
      // .app 可能就是源目录本身，所以要按整条路径找，不能只看源目录之后的部分
      const segments = p.split('/');
      const bundle = segments.find((seg) => seg.endsWith('.app'));
      names.add(bundle ?? segments[segments.length - 1] ?? p);
    }
    return [...names];
  } catch {
    return [];
  }
}

/** link 记录：确保原位有指向副本的软链接（已有且正确则不动）；返回建链错误 */
async function ensureLink(record: RelocationRecord, copyPath = copyPathOf(record)): Promise<RmError | null> {
  if (await linkPointsTo(record.originalPath, copyPath)) return null;
  await fs.unlink(record.originalPath).catch(() => undefined);
  return createLink(record.originalPath, copyPath);
}

// ---------------------------------------------------------------------------
// 源目录准入
// ---------------------------------------------------------------------------

/**
 * 不允许腾挪的目录分两档：
 *  - entire：源既不能等于 / 包含 / 位于其中（凭据、钥匙串、沙盒容器、本应用数据）
 *  - noAncestor：源不能等于或包含它，但可以是它的子目录（家目录、Library、用户标准目录等）
 * 预设里的 ~/Library/Caches/... ~/Library/Developer/... 都属于"子目录放行"。
 * /Applications 整个目录不能搬，它下面的应用目录可以（准入见 insideAppInstallRoot）。
 */
function protectedPaths(): { entire: string[]; noAncestor: string[] } {
  const home = app.getPath('home');
  const lib = path.join(home, 'Library');
  const entire = [
    path.join(home, '.ssh'),
    path.join(home, '.gnupg'),
    path.join(home, '.aws'),
    path.join(home, '.Trash'),
    ...[
      'Keychains',
      'Containers',
      'Group Containers',
      'Mail',
      'Messages',
      'Metadata',
      'Accounts',
      'Calendars',
      'Safari',
      'Mobile Documents',
      'Preferences'
    ].map((d) => path.join(lib, d))
  ];
  const noAncestor = [
    home,
    lib,
    ...['Documents', 'Desktop', 'Downloads', 'Pictures', 'Music', 'Movies', 'Public', 'Applications'].map((d) =>
      path.join(home, d)
    ),
    path.join(home, '.config'),
    ...['Caches', 'Developer', 'Application Support'].map((d) => path.join(lib, d))
  ];
  if (IS_MAC) noAncestor.push('/Applications');
  try {
    entire.push(app.getPath('userData'));
  } catch {
    // ignore
  }
  try {
    // 不能把正在运行的 DevZen 自身搬走（开发模式下即整个工作区）
    entire.push(path.dirname(process.execPath));
  } catch {
    // ignore
  }
  return { entire, noAncestor };
}

async function validateSource(
  source: string,
  storageRoot: string,
  msg: RelocationMessages
): Promise<string | null> {
  if (!path.isAbsolute(source)) return msg.needAbsolutePath;
  // 应用安装目录（/Applications、~/Applications 的子目录）不在 home / 已扫描根内也放行。
  // 准入只取布尔结果、文案由本模块按语言出；取不到允许的根目录时同样按越界处理
  const appDir = insideAppInstallRoot(source);
  if (!appDir && !isInsideAllowedRoot(source)) return msg.sourceOutsideAllowedRoots;

  let st;
  try {
    st = await fs.lstat(source);
  } catch {
    return msg.sourceMissing;
  }
  if (st.isSymbolicLink()) return msg.sourceIsSymlink;
  if (!st.isDirectory()) return msg.sourceNotDir;
  // 应用目录须归当前用户所有，否则删源会失败（系统应用、他人安装的应用）
  if (appDir && typeof process.getuid === 'function' && st.uid !== process.getuid()) {
    return msg.appNotOwned;
  }

  // 同时按字面路径与 realpath 检查，防止用 symlink 绕过黑名单
  const candidates = new Set<string>([foldPath(source)]);
  try {
    candidates.add(foldPath(await fs.realpath(source)));
  } catch {
    // ignore
  }
  const rootCandidates = new Set<string>([foldPath(storageRoot)]);
  try {
    rootCandidates.add(foldPath(await fs.realpath(storageRoot)));
  } catch {
    // ignore
  }

  const { entire, noAncestor } = protectedPaths();
  for (const c of candidates) {
    // 先判"整目录"规则（提示更贴切），再判凭据 / 系统目录
    for (const p of noAncestor) {
      if (c === foldPath(p) || isSameOrInside(p, c)) {
        return msg.cannotMoveWhole(displayPath(p));
      }
    }
    for (const p of entire) {
      if (isSameOrInside(c, p) || isSameOrInside(p, c)) {
        return msg.protectedDir(displayPath(p));
      }
    }
    for (const r of rootCandidates) {
      if (c === r || isSameOrInside(c, r) || isSameOrInside(r, c)) {
        return msg.overlapsColdStorage;
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// 路径推导 / sidecar
// ---------------------------------------------------------------------------

function copyPathOf(record: RelocationRecord): string {
  return path.join(record.storageRoot, record.relativePath);
}

function sidecarPathOf(record: RelocationRecord): string {
  const base = record.relativePath.endsWith(TAR_SUFFIX)
    ? record.relativePath.slice(0, -TAR_SUFFIX.length)
    : record.relativePath;
  return path.join(record.storageRoot, `${base}${SIDECAR_SUFFIX}`);
}

async function uniqueCopyBase(storageRoot: string, name: string, now: number, id: string): Promise<string> {
  const base = `${sanitizeFileName(name)}-${formatTimestamp(now)}`;
  for (const cand of [base, `${base}-${id.slice(0, 8)}`, `${base}-${id}`]) {
    const taken =
      (await pathExists(path.join(storageRoot, cand))) ||
      (await pathExists(path.join(storageRoot, `${cand}${TAR_SUFFIX}`))) ||
      (await pathExists(path.join(storageRoot, `${cand}${SIDECAR_SUFFIX}`)));
    if (!taken) return cand;
  }
  return `${base}-${id}`;
}

async function writeSidecar(sidecarPath: string, record: RelocationRecord, manifest?: CopyManifest): Promise<void> {
  const data: SidecarFile = { version: 1, record, ...(manifest ? { manifest } : {}) };
  await fs.writeFile(sidecarPath, JSON.stringify(data), 'utf8');
}

async function readSidecar(sidecarPath: string): Promise<SidecarFile | null> {
  try {
    const parsed = JSON.parse(await fs.readFile(sidecarPath, 'utf8')) as SidecarFile;
    return parsed && parsed.version === 1 && parsed.record ? parsed : null;
  } catch {
    return null;
  }
}

/** 删除冷区副本（tar 文件或 raw / link 目录）+ sidecar */
async function removeCopyFiles(record: RelocationRecord, msg: RelocationMessages): Promise<RmError | null> {
  const copyPath = copyPathOf(record);
  if (await pathExists(copyPath)) {
    const rm = await removePath(copyPath, msg);
    if (rm) return rm;
  }
  const sidecar = sidecarPathOf(record);
  if (await pathExists(sidecar)) {
    await safeRm(sidecar);
  }
  return null;
}

async function assertColdStorageReady(
  msg: RelocationMessages
): Promise<{ storageRoot: string; error?: string }> {
  const settings = await settingsStore.getSettings();
  const storageRoot = settings.coldStorageDir;
  if (!storageRoot) return { storageRoot: '', error: msg.coldDirNotSet };
  if (!(await isDir(storageRoot))) {
    return { storageRoot, error: msg.coldDirUnreachable(storageRoot) };
  }
  try {
    await fs.access(storageRoot, fsConstants.W_OK);
  } catch {
    return { storageRoot, error: msg.coldDirNotWritable };
  }
  return { storageRoot };
}

// ---------------------------------------------------------------------------
// 预检
// ---------------------------------------------------------------------------

export async function preflight(
  sourcePath: string,
  mode: RelocationStorageMode,
  lang: UiLang
): Promise<RelocationPreflightResult> {
  const msg = relocationMessages(lang);
  const result: RelocationPreflightResult = {
    ok: false,
    sizeBytes: 0,
    entryCount: 0,
    hasSymlinks: false,
    volume: null,
    warnings: [],
    insufficientSpace: false,
    appDir: false,
    appBundle: null
  };
  const { storageRoot, error } = await assertColdStorageReady(msg);
  if (error) {
    result.error = error;
    return result;
  }
  const srcError = await validateSource(sourcePath, storageRoot, msg);
  if (srcError) {
    result.error = srcError;
    return result;
  }
  const source = path.normalize(sourcePath);
  // appDir 先于形态准入填好：渲染层据此决定 link 被拒时是退回 tar 还是直接报错
  result.appDir = insideAppInstallRoot(source);
  result.appBundle = await appBundleName(source);
  const modeError = modeAdmissionError(source, mode, msg);
  if (modeError) {
    result.error = modeError;
    return result;
  }
  if (result.appDir) {
    const running = await runningAppsInside(source);
    if (running.length > 0) result.warnings.push(msg.appsRunningPreflight(running));
  }

  result.volume = await getVolumeInfo(storageRoot);
  const fsType = result.volume?.fsType ?? null;
  if (result.volume?.internal === true) {
    result.warnings.push(msg.internalDiskWarning);
  }
  if (mode !== 'tar' && !isNativeFileSystem(fsType)) {
    const fsLabel = result.volume?.fsName ?? fsType ?? msg.nonNativeFsLabel;
    if (mode === 'link') {
      result.error = msg.linkNeedsNativeFs(fsLabel);
      return result;
    }
    result.warnings.push(msg.rawOnNonNativeFs(fsLabel));
  }
  if (mode === 'link' && /case-sensitive/i.test(result.volume?.fsName ?? '')) {
    result.warnings.push(msg.caseSensitiveFsWarning);
  }
  if (fsType && /msdos|fat/.test(fsType)) {
    result.warnings.push(msg.fat32Warning);
  }

  const scan = await scanTree(source);
  result.sizeBytes = scan.sizeBytes;
  result.entryCount = scan.entryCount;
  result.hasSymlinks = scan.hasSymlinks;
  if (scan.entryCount === 0) {
    result.error = msg.emptySource;
    return result;
  }
  if (scan.unreadable > 0) {
    result.warnings.push(msg.unreadablePreflight(scan.unreadable));
  }
  if (result.volume?.freeBytes != null && result.volume.freeBytes < requiredBytes(mode, scan)) {
    result.insufficientSpace = true;
  }
  const specialError = mode !== 'tar' ? rawSpecialError(scan, msg) : null;
  if (specialError) {
    result.error = specialError;
    return result;
  }
  result.ok = true;
  return result;
}

// ---------------------------------------------------------------------------
// 腾挪
// ---------------------------------------------------------------------------

export async function relocate(
  sourcePath: string,
  mode: RelocationStorageMode,
  presetId: string | null,
  emit: Emit,
  lang: UiLang
): Promise<RelocateResult> {
  const msg = relocationMessages(lang);
  if (busy) return { success: false, error: msg.busy };
  busy = true;
  try {
    return await relocateInner(sourcePath, mode, presetId, emit, msg);
  } finally {
    busy = false;
  }
}

async function relocateInner(
  sourcePath: string,
  mode: RelocationStorageMode,
  presetId: string | null,
  emit: Emit,
  msg: RelocationMessages
): Promise<RelocateResult> {
  const fail = (error: string): RelocateResult => ({ success: false, error });
  const { storageRoot, error } = await assertColdStorageReady(msg);
  if (error) return fail(error);
  const srcError = await validateSource(sourcePath, storageRoot, msg);
  if (srcError) return fail(srcError);
  const source = path.normalize(sourcePath);
  const modeError = modeAdmissionError(source, mode, msg);
  if (modeError) return fail(modeError);
  if (insideAppInstallRoot(source)) {
    const running = await runningAppsInside(source);
    if (running.length > 0) return fail(msg.appsRunningRelocate(running));
  }

  const id = crypto.randomUUID();
  const now = Date.now();
  const name = path.basename(source);
  const volume = await getVolumeInfo(storageRoot);
  const nativeFs = isNativeFileSystem(volume?.fsType ?? null);

  // 1) 统计源目录，同时生成清单
  const progress = makeProgress(id, emit);
  emit({ id, phase: 'scan', bytesProcessed: 0, bytesTotal: 0 });
  const scan = await scanTree(source, (s, current) => progress('scan', s.sizeBytes, 0, current));
  if (scan.unreadable > 0) {
    return fail(msg.unreadableRelocate(scan.unreadable));
  }
  if (scan.entryCount === 0) return fail(msg.emptySource);
  if (mode !== 'tar') {
    const specialError = rawSpecialError(scan, msg);
    if (specialError) return fail(specialError);
  }
  const need = requiredBytes(mode, scan);
  if (volume?.freeBytes != null && volume.freeBytes < need) {
    return fail(msg.insufficientSpace(need, volume.freeBytes));
  }

  const base = await uniqueCopyBase(storageRoot, name, now, id);
  const relativePath = mode === 'tar' ? `${base}${TAR_SUFFIX}` : base;
  const copyPath = path.join(storageRoot, relativePath);
  const sidecarPath = path.join(storageRoot, `${base}${SIDECAR_SUFFIX}`);
  const manifest: CopyManifest = {
    version: 1,
    id,
    originalPath: source,
    name,
    relocatedAt: now,
    sizeBytes: scan.sizeBytes,
    entryCount: scan.entryCount,
    skippedSpecials: scan.skippedSpecials,
    entries: scan.lines
  };

  let sha256: string | null = null;
  let manifestDigest: string | null = null;

  if (mode === 'tar') {
    const stagingDir = path.join(app.getPath('userData'), 'devzen', 'tmp', `relocate-${id}`);
    const tmpPath = `${copyPath}.tmp`;
    try {
      await fs.mkdir(stagingDir, { recursive: true });
      await fs.writeFile(path.join(stagingDir, MANIFEST_NAME), JSON.stringify(manifest), 'utf8');
      // 原目录名与清单同名时换个内部根名，避免解包时冲突
      const rootEntry = name === MANIFEST_NAME ? `${name}.root` : name;
      let written = 0;
      const onBytes = (n: number): void => {
        written += n;
        progress('transfer', written, scan.sizeBytes);
      };
      if (IS_MAC) {
        // manifest 来自 staging，内容直接从父目录视角归档，不需要给源目录建链接
        const res = await bsdtarCreate(
          ['-C', stagingDir, MANIFEST_NAME, '-C', path.dirname(source), rootEntry],
          tmpPath,
          onBytes,
          msg
        );
        sha256 = res.sha256;
      } else {
        await tar.create(
          { file: tmpPath, cwd: path.dirname(source), portable: false } as tar.TarOptionsWithAliasesAsync,
          [rootEntry]
        );
        sha256 = await fileSha256(tmpPath, (bytes) => onBytes(bytes));
      }
      emit({ id, phase: 'transfer', bytesProcessed: scan.sizeBytes, bytesTotal: scan.sizeBytes });

      // 2) .tmp → 正式文件名，然后回读一遍：确认落盘内容与写出时一致
      await fs.rename(tmpPath, copyPath);
      emit({ id, phase: 'verify', bytesProcessed: 0, bytesTotal: scan.sizeBytes });
      const verifySha = await fileSha256(copyPath, (bytes, total) =>
        progress('verify', bytes, total)
      );
      if (sha256 && verifySha !== sha256) {
        throw new Error(msg.shaReadbackMismatch);
      }
      manifestDigest = digestOf(scan.lines);
    } catch (e) {
      await safeRm(tmpPath);
      await safeRm(copyPath);
      await safeRm(stagingDir);
      return fail(msg.writeColdFailed((e as Error).message));
    } finally {
      await safeRm(stagingDir);
    }
  } else {
    const tmpDir = path.join(storageRoot, `.devzen-tmp-${id}`);
    const estimateLines = Math.max(1, scan.entryCount * 2);
    try {
      let lines = 0;
      await rawCopy(source, tmpDir, () => {
        lines++;
        progress('transfer', (Math.min(lines, estimateLines) / estimateLines) * scan.sizeBytes, scan.sizeBytes);
      }, msg);
      emit({ id, phase: 'transfer', bytesProcessed: scan.sizeBytes, bytesTotal: scan.sizeBytes });

      // 2) 扫描副本生成清单，与源清单指纹比对
      emit({ id, phase: 'verify', bytesProcessed: 0, bytesTotal: scan.sizeBytes });
      const copied = await scanTree(tmpDir, (s, current) => progress('verify', s.sizeBytes, scan.sizeBytes, current));
      const cmp = comparableLines(scan.lines, copied.lines, nativeFs);
      if (digestOf(cmp.expected) !== digestOf(cmp.actual)) {
        throw new Error(msg.copyManifestMismatch(cmp.expected.length, cmp.actual.length));
      }
      // 3) 临时目录 → 正式目录（同卷 rename，原子）
      await fs.rename(tmpDir, copyPath);
      manifestDigest = digestOf(scan.lines);
    } catch (e) {
      await safeRm(tmpDir);
      return fail(msg.copyColdFailed((e as Error).message));
    }
  }

  const record: RelocationRecord = {
    id,
    originalPath: source,
    name,
    storageMode: mode,
    storageRoot,
    storageVolumeUuid: volume?.uuid ?? null,
    relativePath,
    sizeBytes: scan.sizeBytes,
    entryCount: scan.entryCount,
    relocatedAt: now,
    sha256,
    manifestDigest,
    restoredAt: null,
    presetId
  };
  // 副本旁留一份记录；主盘索引丢失时拿着外接盘也能手工找回原路径
  await writeSidecar(sidecarPath, record, mode !== 'tar' ? manifest : undefined).catch(() => undefined);

  // 3) 副本已就位并通过回读校验 → 删除源目录。fs.rm 没有进度回调，单独给一个 remove 阶段
  //    （不确定进度），避免大目录删得久时界面一直停在「校验 100%」
  emit({ id, phase: 'remove', bytesProcessed: scan.sizeBytes, bytesTotal: 0 });
  const rm = await removePath(source, msg);
  // link 形态：源删净后在原位建软链接（源没删净时位置还被占着，不能建）
  const linkErr = !rm && mode === 'link' ? await createLink(source, copyPath) : null;
  const stored = await relocationStore.upsert(record);
  await relocationStore.mirrorTo(storageRoot, stored);

  if (rm) {
    return {
      success: true,
      record: { ...record, status: 'available', originalExists: true, copyPath, linkIntact: false },
      warning: msg.removeSourceIncomplete(rm.error),
      errorCode: rm.code,
      warningKind: 'remove-failed'
    };
  }
  if (linkErr) {
    return {
      success: true,
      record: { ...record, status: 'available', originalExists: false, copyPath, linkIntact: false },
      warning: linkErr.error,
      errorCode: linkErr.code,
      warningKind: 'link-failed'
    };
  }
  return {
    success: true,
    record: { ...record, status: 'available', originalExists: false, copyPath, linkIntact: mode === 'link' }
  };
}

// ---------------------------------------------------------------------------
// 恢复
// ---------------------------------------------------------------------------

export async function restore(
  id: string,
  targetDir: string,
  keepCopy: boolean,
  emit: Emit,
  lang: UiLang
): Promise<RestoreRelocationResult> {
  const msg = relocationMessages(lang);
  if (busy) return { success: false, keptCopy: true, error: msg.busy };
  busy = true;
  try {
    return await restoreInner(id, targetDir, keepCopy, emit, msg);
  } finally {
    busy = false;
  }
}

async function restoreInner(
  id: string,
  targetDir: string,
  keepCopy: boolean,
  emit: Emit,
  msg: RelocationMessages
): Promise<RestoreRelocationResult> {
  const fail = (error: string): RestoreRelocationResult => ({ success: false, keptCopy: true, error });
  const record = await relocationStore.findOne(id);
  if (!record) return fail(msg.recordNotFound);
  const copyPath = copyPathOf(record);
  if (!(await pathExists(copyPath))) return fail(msg.copyMissingCannotRestore);
  if (!path.isAbsolute(targetDir)) return fail(msg.targetNeedAbsolutePath);
  // 应用安装目录（/Applications、~/Applications 的子目录）不在 home / 已扫描根内也放行；
  // 准入只取布尔结果，文案由本模块按语言出
  if (!insideAppInstallRoot(targetDir) && !isInsideAllowedRoot(targetDir)) {
    return fail(msg.restoreTargetOutsideAllowedRoots);
  }
  const target = path.normalize(targetDir);
  if (isSameOrInside(target, record.storageRoot)) return fail(msg.targetInsideColdStorage);
  if (isSameOrInside(copyPath, target) || isSameOrInside(target, copyPath)) {
    return fail(msg.targetOverlapsCopy);
  }

  // 目标目录：不存在 → 创建；存在 → 必须为空。
  // link 记录恢复到原位时目标是指向副本的软链接：先复制到同级 staging 校验，再摘链 rename；中途不动软链接
  const replacingLink = record.storageMode === 'link' && (await linkPointsTo(target, copyPath));
  let created = false;
  if (!replacingLink) {
    try {
      const st = await fs.stat(target);
      if (!st.isDirectory()) return fail(msg.targetNotDir);
      if ((await fs.readdir(target)).length > 0) return fail(msg.targetNotEmpty);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') {
        return fail(msg.targetCheckFailed((e as Error).message));
      }
      try {
        await fs.mkdir(target, { recursive: true });
        created = true;
      } catch (e2) {
        return fail(msg.targetCreateFailed((e2 as Error).message));
      }
    }
  }

  const progress = makeProgress(id, emit);
  const rollback = async (): Promise<void> => {
    // 替换软链接的路径上，原位软链接保留到 rename 成功为止，失败时无需回滚
    if (replacingLink) return;
    if (created) await safeRm(target);
    else await clearDirContents(target);
  };

  try {
    if (replacingLink) {
      const sidecar = await readSidecar(sidecarPathOf(record));
      const nativeFs = await isNativeAt(copyPath);
      const manifest = sidecar?.manifest ?? null;
      const check = (lines: string[], subject: ManifestSubject): void => {
        if (manifest) {
          const cmp = comparableLines(manifest.entries, lines, nativeFs);
          if (digestOf(cmp.expected) !== digestOf(cmp.actual)) {
            throw new Error(msg.manifestCheckFailed(subject, cmp.expected.length, cmp.actual.length));
          }
        } else if (record.manifestDigest && nativeFs && digestOf(lines) !== record.manifestDigest) {
          throw new Error(msg.manifestDamaged(subject));
        }
      };

      // 1) 校验冷区副本
      emit({ id, phase: 'verify', bytesProcessed: 0, bytesTotal: record.sizeBytes });
      const copyScan = await scanTree(copyPath, (s, current) =>
        progress('verify', s.sizeBytes, record.sizeBytes, current)
      );
      check(copyScan.lines, 'coldCopy');

      // 2) 复制到目标同级的 staging（同卷 rename），并校验
      const staging = path.join(path.dirname(target), `.devzen-restore-${id}`);
      await safeRm(staging);
      try {
        let lines = 0;
        const estimateLines = Math.max(1, record.entryCount * 2);
        await rawCopy(copyPath, staging, () => {
          lines++;
          progress('restore', (Math.min(lines, estimateLines) / estimateLines) * record.sizeBytes, record.sizeBytes);
        }, msg);
        const stagingScan = await scanTree(staging, (s, current) =>
          progress('restore', s.sizeBytes, record.sizeBytes, current)
        );
        check(stagingScan.lines, 'restored');

        // 3) 摘掉软链接 → staging 原子换入；换入失败则把软链接补回去
        await fs.unlink(target);
        try {
          await fs.rename(staging, target);
        } catch (e) {
          await createLink(target, copyPath);
          throw e;
        }
      } finally {
        await safeRm(staging);
      }
    } else if (record.storageMode === 'tar') {
      // 1) 校验副本 sha256
      if (record.sha256) {
        emit({ id, phase: 'verify', bytesProcessed: 0, bytesTotal: record.sizeBytes });
        const sha = await fileSha256(copyPath, (bytes, total) => progress('verify', bytes, total));
        if (sha !== record.sha256) throw new Error(msg.shaMismatch);
      }

      // 2) 解包到目标同级的 staging（同卷 rename），再把内容逐项移入目标
      const staging = path.join(path.dirname(target), `.devzen-restore-${id}`);
      await safeRm(staging);
      const moved: string[] = [];
      try {
        await fs.mkdir(staging, { recursive: true });
        const total = Math.max(1, record.entryCount + 2);
        let extracted = 0;
        const onEntry = (entryName: string): void => {
          extracted++;
          progress('restore', (extracted / total) * record.sizeBytes, record.sizeBytes, entryName);
        };
        if (IS_MAC) {
          await bsdtarExtract(copyPath, staging, onEntry, msg);
        } else {
          await tar.extract(
            {
              file: copyPath,
              cwd: staging,
              onReadEntry: (entry: { path?: string }) => onEntry(entry.path ?? '')
            } as tar.TarOptionsWithAliasesAsync
          );
        }

        // 3) 用包内 manifest 校验解包条目数
        const manifestPath = path.join(staging, MANIFEST_NAME);
        if (await pathExists(manifestPath)) {
          const m = JSON.parse(await fs.readFile(manifestPath, 'utf8')) as CopyManifest;
          if (!m || m.version !== 1) throw new Error(msg.unsupportedManifest);
          const expected = m.entryCount + 2 - (m.skippedSpecials ?? 0);
          if (extracted !== expected) {
            throw new Error(msg.extractCountMismatch(expected, extracted));
          }
        }
        const stagingEntries = await fs.readdir(staging, { withFileTypes: true });
        const rootEntry = stagingEntries.find((e) => e.isDirectory());
        if (!rootEntry) throw new Error(msg.noContentDir);
        const stagingRoot = path.join(staging, rootEntry.name);
        for (const child of await fs.readdir(stagingRoot)) {
          await fs.rename(path.join(stagingRoot, child), path.join(target, child));
          moved.push(child);
        }
      } catch (e) {
        for (const n of moved) await safeRm(path.join(target, n));
        throw e;
      } finally {
        await safeRm(staging);
      }
    } else {
      const sidecar = await readSidecar(sidecarPathOf(record));
      const nativeFs = await isNativeAt(copyPath);
      const manifest = sidecar?.manifest ?? null;

      // 1) 校验冷区副本：与 sidecar 清单比对（没有 sidecar 时退化为与记录里的指纹比对）
      emit({ id, phase: 'verify', bytesProcessed: 0, bytesTotal: record.sizeBytes });
      const copyScan = await scanTree(copyPath, (s, current) =>
        progress('verify', s.sizeBytes, record.sizeBytes, current)
      );
      if (manifest) {
        const cmp = comparableLines(manifest.entries, copyScan.lines, nativeFs);
        if (digestOf(cmp.expected) !== digestOf(cmp.actual)) {
          throw new Error(msg.manifestDamaged('coldCopy'));
        }
      } else if (record.manifestDigest && nativeFs && digestOf(copyScan.lines) !== record.manifestDigest) {
        throw new Error(msg.manifestDamaged('coldCopy'));
      }

      // 2) 复制到目标
      let lines = 0;
      const estimateLines = Math.max(1, record.entryCount * 2);
      await rawCopy(copyPath, target, () => {
        lines++;
        progress('restore', (Math.min(lines, estimateLines) / estimateLines) * record.sizeBytes, record.sizeBytes);
      }, msg);

      // 3) 校验恢复结果
      const restoredScan = await scanTree(target, (s, current) =>
        progress('restore', s.sizeBytes, record.sizeBytes, current)
      );
      if (manifest) {
        const cmp = comparableLines(manifest.entries, restoredScan.lines, nativeFs);
        if (digestOf(cmp.expected) !== digestOf(cmp.actual)) {
          throw new Error(msg.restoredManifestMismatch(cmp.expected.length, cmp.actual.length));
        }
      } else if (record.manifestDigest && nativeFs && digestOf(restoredScan.lines) !== record.manifestDigest) {
        throw new Error(msg.restoredDigestMismatch);
      }
    }
  } catch (e) {
    await rollback();
    return fail(msg.restoreFailed((e as Error).message));
  }
  emit({ id, phase: 'restore', bytesProcessed: record.sizeBytes, bytesTotal: record.sizeBytes });

  // link 记录恢复到别处：原位软链接一并摘掉，避免留下指向副本的入口
  if (record.storageMode === 'link' && !samePath(target, record.originalPath)) {
    if (await linkPointsTo(record.originalPath, copyPath)) {
      await fs.unlink(record.originalPath).catch(() => undefined);
    }
  }

  // 4) 收尾：保留副本 → 标记 restoredAt；否则删除副本 + 记录
  const now = Date.now();
  if (keepCopy) {
    const stored = await relocationStore.upsert({ ...record, restoredAt: now });
    await relocationStore.mirrorTo(record.storageRoot, stored);
    return { success: true, path: target, keptCopy: true };
  }
  // raw 副本是整棵目录树，删除可能耗时；与删源一样给一个 remove 阶段
  emit({ id, phase: 'remove', bytesProcessed: record.sizeBytes, bytesTotal: 0 });
  const rm = await removeCopyFiles(record, msg);
  if (rm) {
    const stored = await relocationStore.upsert({ ...record, restoredAt: now });
    await relocationStore.mirrorTo(record.storageRoot, stored);
    return {
      success: true,
      path: target,
      keptCopy: true,
      warning: msg.restoredButCopyNotRemoved(rm.error),
      errorCode: rm.code
    };
  }
  const stored = await relocationStore.remove(id);
  await relocationStore.mirrorTo(record.storageRoot, stored);
  return { success: true, path: target, keptCopy: false };
}

// ---------------------------------------------------------------------------
// 校验 / 列表 / 删除
// ---------------------------------------------------------------------------

/** 校验冷区副本完整性：tar 校 sha256；raw / link 校清单指纹 */
export async function verifyRecord(id: string, lang: UiLang): Promise<{ ok: boolean; error?: string }> {
  const msg = relocationMessages(lang);
  const record = await relocationStore.findOne(id);
  if (!record) return { ok: false, error: msg.recordNotFound };
  const copyPath = copyPathOf(record);
  if (!(await pathExists(copyPath))) return { ok: false, error: msg.copyMissing };
  try {
    if (record.storageMode === 'tar') {
      if (!record.sha256) return { ok: true };
      const sha = await fileSha256(copyPath);
      return sha === record.sha256 ? { ok: true } : { ok: false, error: msg.shaMismatch };
    }
    const sidecar = await readSidecar(sidecarPathOf(record));
    const nativeFs = await isNativeAt(copyPath);
    const actual = await scanTree(copyPath);
    if (sidecar?.manifest) {
      const cmp = comparableLines(sidecar.manifest.entries, actual.lines, nativeFs);
      if (digestOf(cmp.expected) === digestOf(cmp.actual)) return { ok: true };
      return { ok: false, error: msg.verifyManifestMismatch(cmp.expected.length, cmp.actual.length) };
    }
    if (record.manifestDigest && digestOf(actual.lines) === record.manifestDigest) return { ok: true };
    if (!nativeFs) {
      return { ok: false, error: msg.noSidecarManifest };
    }
    return { ok: false, error: msg.manifestDigestMismatchRecord };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

/** 列出全部记录并刷新运行时字段（status / originalExists / copyPath / linkIntact） */
export async function listRecords(): Promise<RelocationRecord[]> {
  const list = await relocationStore.listAll();
  const reachableCache = new Map<string, boolean>();
  const volumeCache = new Map<string, Awaited<ReturnType<typeof getVolumeInfo>>>();
  await Promise.all(
    list.map(async (r) => {
      let reachable = reachableCache.get(r.storageRoot);
      if (reachable === undefined) {
        reachable = await isDir(r.storageRoot);
        reachableCache.set(r.storageRoot, reachable);
      }
      // link 记录原位的软链接不算"原目录还在"
      r.originalExists = await realDirExists(r.originalPath);
      r.copyPath = copyPathOf(r);
      if (r.storageMode === 'link') r.linkIntact = await linkPointsTo(r.originalPath, r.copyPath);
      if (!reachable) {
        r.status = 'diskOffline';
        return;
      }
      let volume = volumeCache.get(r.storageRoot);
      if (volume === undefined) {
        volume = await getVolumeInfo(r.storageRoot);
        volumeCache.set(r.storageRoot, volume);
      }
      // 挂载点下换成了别的盘：目录在、副本却不在，按离线处理而不是误报"副本丢失"
      if (r.storageVolumeUuid && volume?.uuid && r.storageVolumeUuid !== volume.uuid) {
        r.status = 'diskOffline';
        return;
      }
      if (!(await pathExists(r.copyPath))) {
        r.status = 'lost';
        return;
      }
      r.status = r.restoredAt != null ? 'restored' : 'available';
    })
  );
  return list;
}

/** 常见开发目录预设，刷新 exists / relocated */
export async function listRelocationPresets(): Promise<RelocationPreset[]> {
  const home = app.getPath('home');
  const records = await listRecords();
  return Promise.all(
    PRESET_DEFS.map(async (def) => {
      const current = await resolvePresetPath(def, home);
      // 目录已被腾挪时不在磁盘上，按预设路径规则从记录里认出来，并展示记录里的原路径。
      // 固定路径的预设以记录为准（工具又把目录建出来也显示「已腾挪」）；
      // 通配预设（目录名带版本号）磁盘上还有新版本目录时优先展示它，不被旧版本的记录挡住。
      const hit =
        current && def.rel.endsWith('*')
          ? undefined
          : records.find(
              (r) =>
                (r.status === 'available' || r.status === 'diskOffline') &&
                presetOwnsPath(def, home, r.originalPath, samePath)
            );
      return {
        id: def.id,
        category: def.category,
        path: hit?.originalPath ?? current ?? path.join(home, ...def.rel.split('/')),
        exists: !hit && current != null,
        relocated: Boolean(hit),
        irreplaceable: Boolean(def.irreplaceable)
      };
    })
  );
}

/** 冷区当前状态：目录是否可达 + 所在卷信息 */
export async function getColdStorageInfo(): Promise<ColdStorageInfo> {
  const dir = (await settingsStore.getSettings()).coldStorageDir;
  const reachable = dir ? await isDir(dir) : false;
  return { dir, reachable, volume: reachable && dir ? await getVolumeInfo(dir) : null };
}

/** 修改冷区目录；同一块卷（UUID 相同）下副本仍在的旧记录一并改指向新目录 */
export async function changeColdStorageDir(
  newDir: string,
  lang: UiLang
): Promise<{ settings: AppSettings; remapped: number }> {
  if (!path.isAbsolute(newDir)) throw new Error(relocationMessages(lang).coldDirNeedAbsolutePath);
  const settings = await settingsStore.setColdStorageDir(newDir);
  const list = await relocationStore.listAll();
  const volume = await getVolumeInfo(newDir);
  let remapped = 0;
  let changed = false;
  for (const r of list) {
    if (samePath(r.storageRoot, newDir)) continue;
    const sameVolume = !r.storageVolumeUuid || !volume?.uuid || r.storageVolumeUuid === volume.uuid;
    const candidate = path.join(newDir, r.relativePath);
    if (sameVolume && (await pathExists(candidate))) {
      // link 记录：原位软链接改指向新冷区下的副本（失败时列表会显示「软链接缺失」，可通过恢复修复）
      if (r.storageMode === 'link' && r.restoredAt == null) await ensureLink({ ...r, storageRoot: newDir });
      r.storageRoot = newDir;
      if (volume?.uuid) r.storageVolumeUuid = volume.uuid;
      changed = true;
      remapped++;
    }
  }
  if (changed) await relocationStore.replaceAll(list);
  await relocationStore.mirrorTo(newDir, list);
  return { settings, remapped };
}

/** 删除冷区副本 + 记录；副本是唯一一份数据时必须 force */
export async function deleteCopy(id: string, force: boolean, lang: UiLang): Promise<void> {
  const msg = relocationMessages(lang);
  const record = await relocationStore.findOne(id);
  if (!record) return;
  // link 记录原位只剩软链接，副本即唯一数据（realDirExists 不把软链接算作原目录还在）
  if (!force && record.restoredAt == null && !(await realDirExists(record.originalPath))) {
    throw new Error(msg.onlyCopyForceRequired);
  }
  // link 记录：先摘掉原位软链接；副本删除失败则把软链接补回去
  const copyPath = copyPathOf(record);
  const hadLink = record.storageMode === 'link' && (await linkPointsTo(record.originalPath, copyPath));
  if (hadLink) await fs.unlink(record.originalPath).catch(() => undefined);
  const rm = await removeCopyFiles(record, msg);
  if (rm) {
    if (hadLink) await createLink(record.originalPath, copyPath);
    throw new Error(msg.deleteCopyFailed(rm.error));
  }
  const stored = await relocationStore.remove(id);
  await relocationStore.mirrorTo(record.storageRoot, stored);
}

/** 重试删除原目录：腾挪时删源失败后的补救；副本不在时拒绝。link 记录删源后补建原位软链接 */
export async function retryRemoveSource(
  id: string,
  lang: UiLang
): Promise<{ ok: boolean; error?: string; errorCode?: string }> {
  const msg = relocationMessages(lang);
  const record = await relocationStore.findOne(id);
  if (!record) return { ok: false, error: msg.recordNotFound };
  if (!(await pathExists(copyPathOf(record)))) return { ok: false, error: msg.copyMissingRefuseRemove };
  if (!(await realDirExists(record.originalPath))) {
    // link 记录：源已删净但原位没有指向副本的软链接（建链失败 / 被误删）→ 补建
    if (record.storageMode === 'link' && record.restoredAt == null) {
      const linkErr = await ensureLink(record);
      if (linkErr) return { ok: false, error: msg.linkCreateFailed(linkErr.error), errorCode: linkErr.code };
    }
    return { ok: true };
  }
  const srcError = await validateSource(record.originalPath, record.storageRoot, msg);
  if (srcError) return { ok: false, error: srcError };
  const rm = await removePath(record.originalPath, msg);
  if (rm) return { ok: false, error: rm.error, errorCode: rm.code };
  if (record.storageMode === 'link') {
    const linkErr = await ensureLink(record);
    if (linkErr) {
      return { ok: false, error: msg.sourceRemovedLinkFailed(linkErr.error), errorCode: linkErr.code };
    }
  }
  return { ok: true };
}

/** 仅移除记录，不动任何文件（副本已丢失 / 盘已不再使用的条目） */
export async function forgetRecord(id: string): Promise<void> {
  const record = await relocationStore.findOne(id);
  const stored = await relocationStore.remove(id);
  if (record) await relocationStore.mirrorTo(record.storageRoot, stored);
}

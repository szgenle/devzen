import { promises as fs } from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import type { RelocationRecord } from '@shared/types';

/**
 * 腾挪记录索引集中存储。
 *
 * 设计要点（与 bundle-store 同构）：
 *  - 文件位置：app.getPath('userData')/devzen/relocations.json
 *  - 串行化读写：单一 promise chain；每次写都先写 .tmp 再 rename
 *  - 只存元信息，status / originalExists / copyPath 等运行时字段不持久化
 *
 * 额外做一件事：每次写入后把整份索引镜像到冷区根目录（devzen-cold.json），
 * 主盘索引损坏时，拿着外接盘也能手工找回每份副本的原始路径。
 */

export const COLD_INDEX_NAME = 'devzen-cold.json';

interface RelocationsFile {
  version: 1;
  records: RelocationRecord[];
}

/** 持久化前剥离运行时字段 */
function stripRuntime(r: RelocationRecord): RelocationRecord {
  const { status: _s, originalExists: _o, copyPath: _c, ...rest } = r;
  return rest;
}

let cachePath: string | null = null;
function getStorePath(): string {
  if (cachePath) return cachePath;
  cachePath = path.join(app.getPath('userData'), 'devzen', 'relocations.json');
  return cachePath;
}

let chain: Promise<unknown> = Promise.resolve();
function exclusive<T>(fn: () => Promise<T>): Promise<T> {
  const next = chain.then(fn, fn);
  chain = next.catch(() => undefined);
  return next;
}

async function readFile(): Promise<RelocationRecord[]> {
  const file = getStorePath();
  try {
    const raw = await fs.readFile(file, 'utf8');
    const parsed = JSON.parse(raw) as RelocationsFile;
    if (parsed && Array.isArray(parsed.records)) {
      return parsed.records.filter(
        (r) => r && typeof r.id === 'string' && typeof r.originalPath === 'string'
      );
    }
    return [];
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') return [];
    if (e instanceof SyntaxError) return [];
    throw e;
  }
}

async function writeFile(records: RelocationRecord[]): Promise<void> {
  const file = getStorePath();
  await fs.mkdir(path.dirname(file), { recursive: true });
  const data: RelocationsFile = { version: 1, records: records.map(stripRuntime) };
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmp, file);
}

/** 把整份索引镜像到冷区根目录；失败静默（冷区可能已拔掉） */
export async function mirrorTo(storageRoot: string, records: RelocationRecord[]): Promise<void> {
  try {
    await fs.mkdir(storageRoot, { recursive: true });
    const data: RelocationsFile = { version: 1, records: records.map(stripRuntime) };
    const tmp = path.join(storageRoot, `.${COLD_INDEX_NAME}.tmp`);
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tmp, path.join(storageRoot, COLD_INDEX_NAME));
  } catch {
    // 镜像是尽力而为：冷区不可写时不影响主流程
  }
}

/** 读取全部记录，按 relocatedAt 倒序（最新在前） */
export function listAll(): Promise<RelocationRecord[]> {
  return exclusive(async () => {
    const list = await readFile();
    return [...list].sort((a, b) => b.relocatedAt - a.relocatedAt);
  });
}

/** 按 id 主键插入或替换 */
export function upsert(record: RelocationRecord): Promise<RelocationRecord[]> {
  return exclusive(async () => {
    const list = await readFile();
    const next = list.filter((r) => r.id !== record.id);
    next.push(record);
    const sorted = next.sort((a, b) => b.relocatedAt - a.relocatedAt);
    await writeFile(sorted);
    return sorted;
  });
}

/** 按 id 主键删除 */
export function remove(id: string): Promise<RelocationRecord[]> {
  return exclusive(async () => {
    const list = await readFile();
    const next = list.filter((r) => r.id !== id);
    await writeFile(next);
    return next;
  });
}

/** 查询单条 */
export function findOne(id: string): Promise<RelocationRecord | null> {
  return exclusive(async () => {
    const list = await readFile();
    return list.find((r) => r.id === id) ?? null;
  });
}

/** 整体替换（用于冷区目录迁移时批量改写 storageRoot） */
export function replaceAll(records: RelocationRecord[]): Promise<void> {
  return exclusive(async () => {
    await writeFile(records);
  });
}

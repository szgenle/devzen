import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { VolumeInfo } from '@shared/types';

const execFileAsync = promisify(execFile);

/**
 * 卷信息：给冷区腾挪判断"外接盘是谁、什么格式、还剩多少"。
 *
 *  - 容量走 fs.statfs，跨平台
 *  - macOS 额外用 `diskutil info -plist <挂载点>` 取卷 UUID / 文件系统 / 是否外置
 *  - diskutil 只认挂载点不认嵌套路径，所以先用 `df -P` 从任意路径反查挂载点
 *  - 路径本身可能还不存在（用户刚选了外接盘根目录、子目录待创建），先回溯到最近存在的祖先
 *
 * 任一步失败都只影响对应字段为 null，不抛错——卷信息是辅助判断，不该阻断主流程。
 */

/** 从 p 逐级向上找到第一个存在的路径；到根都不存在返回 null */
export async function nearestExisting(p: string): Promise<string | null> {
  let cur = path.resolve(p);
  // 防御：最多向上 64 级
  for (let i = 0; i < 64; i++) {
    try {
      await fs.access(cur);
      return cur;
    } catch {
      const parent = path.dirname(cur);
      if (parent === cur) return null;
      cur = parent;
    }
  }
  return null;
}

/** `df -P` 解析挂载点；解析失败返回 null */
async function mountPointOf(existing: string): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync('df', ['-P', existing], {
      timeout: 10000,
      maxBuffer: 1024 * 1024
    });
    const lines = stdout.split('\n').filter((l) => l.trim().length > 0);
    const last = lines[lines.length - 1] ?? '';
    // 列：Filesystem 512-blocks Used Avail Capacity Mounted on
    // 文件系统名可能带空格（map auto_home），挂载点也可能带空格，所以中间数字列做锚点
    const m = last.match(/^(\S.*?)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)%\s+(.+)$/);
    if (!m) return null;
    return m[6].trim() || null;
  } catch {
    return null;
  }
}

function plistString(plist: string, key: string): string | null {
  const re = new RegExp(`<key>${key.replace(/[()]/g, '\\$&')}</key>\\s*<(?:string|integer)>([^<]*)<`);
  const m = plist.match(re);
  return m ? m[1] : null;
}

function plistBool(plist: string, key: string): boolean | null {
  const re = new RegExp(`<key>${key.replace(/[()]/g, '\\$&')}</key>\\s*<(true|false)\\s*/>`);
  const m = plist.match(re);
  return m ? m[1] === 'true' : null;
}

function plistInt(plist: string, key: string): number | null {
  const s = plistString(plist, key);
  if (s == null) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** 取路径所在卷的信息；路径不可达时返回 null */
export async function getVolumeInfo(p: string): Promise<VolumeInfo | null> {
  const existing = await nearestExisting(p);
  if (!existing) return null;

  const info: VolumeInfo = {
    mountPoint: null,
    volumeName: null,
    uuid: null,
    fsType: null,
    fsName: null,
    internal: null,
    ejectable: null,
    totalBytes: null,
    freeBytes: null
  };

  try {
    const st = await fs.statfs(existing);
    info.totalBytes = st.blocks * st.bsize;
    info.freeBytes = st.bavail * st.bsize;
  } catch {
    // 极老运行时没有 statfs；容量留空
  }

  if (process.platform !== 'darwin') return info;

  info.mountPoint = await mountPointOf(existing);
  if (!info.mountPoint) return info;

  try {
    const { stdout } = await execFileAsync('diskutil', ['info', '-plist', info.mountPoint], {
      timeout: 10000,
      maxBuffer: 4 * 1024 * 1024
    });
    // diskutil 对无法识别的目标会返回带 Error 键的 plist 而不是非零退出码
    if (/<key>Error<\/key>/.test(stdout)) return info;
    info.volumeName = plistString(stdout, 'VolumeName');
    info.uuid = plistString(stdout, 'VolumeUUID');
    const fsType = plistString(stdout, 'Type (Bundle)') ?? plistString(stdout, 'FilesystemType');
    info.fsType = fsType ? fsType.toLowerCase() : null;
    info.fsName = plistString(stdout, 'FilesystemName');
    info.internal = plistBool(stdout, 'Internal');
    info.ejectable = plistBool(stdout, 'Ejectable');
    const total = plistInt(stdout, 'TotalSize');
    if (total) info.totalBytes = total;
  } catch {
    // diskutil 不可用或超时：仅保留 statfs 的容量信息
  }
  return info;
}

/**
 * 文件系统是否"原生"支持 symlink / xattr / 权限——决定 raw 模式是否安全。
 * macOS 上 apfs / hfs 安全；exFAT / FAT / NTFS / 网络盘都会丢元数据。
 */
export function isNativeFileSystem(fsType: string | null): boolean {
  if (!fsType) return true; // 未知时不制造噪音
  return fsType === 'apfs' || fsType === 'hfs' || fsType === 'apfsx' || fsType === 'apfs_case';
}

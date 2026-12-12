import type { UiLang } from '@shared/types';

/**
 * 冷区腾挪在主进程产生的用户可见文案：预检警告、失败原因、系统对话框标题，中英各一份。
 *
 * 界面语言只存在渲染层（localStorage），主进程无从得知，所以由调用方在每次 IPC 调用时
 * 把语言传进来；对外入口用 relocationMessages(lang) 换成这份文案对象，再沿调用链往下传。
 *
 *  - 两份都以 RelocationMessages 为类型：新增文案漏写任何一种语言，TS 就会报错
 *  - 带变量的写成函数：中英文的语序、单复数（entry / entries）不同，不能靠字符串拼接
 *  - 底层错误（Node 的 `EPERM: ...`、tar / ditto 的 stderr）保持系统原样，不在这里翻译
 */

/** 清单校验的对象：冷区副本 / 恢复到目标目录后的结果 */
export type ManifestSubject = 'coldCopy' | 'restored';

export interface RelocationMessages {
  // ---- 冷区目录 ----
  coldDirNotSet: string;
  coldDirUnreachable(dir: string): string;
  coldDirNotWritable: string;
  coldDirNeedAbsolutePath: string;
  /** 冷区目录不能为空 */
  coldDirEmpty: string;
  /** 系统目录选择框的标题 */
  pickColdDirTitle: string;

  // ---- 源目录准入 ----
  needAbsolutePath: string;
  sourceOutsideAllowedRoots: string;
  sourceMissing: string;
  sourceIsSymlink: string;
  sourceNotDir: string;
  appNotOwned: string;
  cannotMoveWhole(dir: string): string;
  protectedDir(dir: string): string;
  overlapsColdStorage: string;
  linkAppsOnly: string;

  // ---- 预检 ----
  /** 应用目录里有进程在运行（预检：提醒退出） */
  appsRunningPreflight(names: string[]): string;
  internalDiskWarning: string;
  /** 文件系统名未知时显示的占位 */
  nonNativeFsLabel: string;
  linkNeedsNativeFs(fsLabel: string): string;
  rawOnNonNativeFs(fsLabel: string): string;
  caseSensitiveFsWarning: string;
  fat32Warning: string;
  emptySource: string;
  unreadablePreflight(count: number): string;
  /** raw / link 形态处理不了 FIFO、socket 等特殊文件 */
  specialFiles(count: number): string;

  // ---- 腾挪执行 ----
  busy: string;
  /** 应用目录里有进程在运行（执行：直接中止） */
  appsRunningRelocate(names: string[]): string;
  unreadableRelocate(count: number): string;
  insufficientSpace(needBytes: number, freeBytes: number): string;
  /** tar / ditto 非零退出或被信号终止；errText 为 stderr 末尾 */
  commandFailed(cmd: string, code: number | null, signal: NodeJS.Signals | null, errText: string): string;
  shaReadbackMismatch: string;
  copyManifestMismatch(expected: number, actual: number): string;
  writeColdFailed(detail: string): string;
  copyColdFailed(detail: string): string;
  /** rm 没报错但目标仍在 */
  partialRemoveFailed: string;
  removeSourceIncomplete(detail: string): string;

  // ---- 恢复 ----
  recordNotFound: string;
  copyMissing: string;
  copyMissingCannotRestore: string;
  targetNeedAbsolutePath: string;
  restoreTargetOutsideAllowedRoots: string;
  targetInsideColdStorage: string;
  targetOverlapsCopy: string;
  targetNotDir: string;
  targetNotEmpty: string;
  targetCheckFailed(detail: string): string;
  targetCreateFailed(detail: string): string;
  manifestCheckFailed(subject: ManifestSubject, expected: number, actual: number): string;
  manifestDamaged(subject: ManifestSubject): string;
  restoredManifestMismatch(expected: number, actual: number): string;
  restoredDigestMismatch: string;
  shaMismatch: string;
  unsupportedManifest: string;
  extractCountMismatch(expected: number, actual: number): string;
  noContentDir: string;
  restoreFailed(detail: string): string;
  restoredButCopyNotRemoved(detail: string): string;

  // ---- 校验 / 删除副本 / 重试删源 ----
  verifyManifestMismatch(expected: number, actual: number): string;
  noSidecarManifest: string;
  manifestDigestMismatchRecord: string;
  onlyCopyForceRequired: string;
  deleteCopyFailed(detail: string): string;
  copyMissingRefuseRemove: string;
  linkCreateFailed(detail: string): string;
  sourceRemovedLinkFailed(detail: string): string;
}

/** stderr 最后一行：命令失败时附在原因后面 */
function lastLine(s: string): string {
  const lines = s.trim().split('\n');
  return lines[lines.length - 1] ?? '';
}

/** 英文单复数：1 entry / 2 entries */
function enCount(n: number, singular: string, plural = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

const SUBJECT_ZH: Record<ManifestSubject, string> = { coldCopy: '冷区副本', restored: '恢复结果' };
const SUBJECT_EN: Record<ManifestSubject, string> = { coldCopy: 'Cold copy', restored: 'Restored copy' };

const zh: RelocationMessages = {
  // ---- 冷区目录 ----
  coldDirNotSet: '尚未设置冷区目录，请先在设置中选择外接盘上的目录',
  coldDirUnreachable: (dir) => `冷区目录不可访问：${dir}（请确认外接盘已连接）`,
  coldDirNotWritable: '冷区目录不可写入',
  coldDirNeedAbsolutePath: '冷区目录必须为绝对路径',
  coldDirEmpty: '冷区目录不能为空',
  pickColdDirTitle: '选择冷区目录（外接盘上的目录）',

  // ---- 源目录准入 ----
  needAbsolutePath: '请输入绝对路径',
  sourceOutsideAllowedRoots: '出于安全考虑，源目录必须位于已扫描的目录或用户家目录内',
  sourceMissing: '源目录不存在或无法访问',
  sourceIsSymlink: '源目录是符号链接，请选择真实目录',
  sourceNotDir: '源路径不是目录',
  appNotOwned: '该应用目录属于系统或其他用户，没有删除所需的权限，无法腾挪',
  cannotMoveWhole: (dir) => `不能腾挪整个 ${dir}，可以选择它下面的子目录`,
  protectedDir: (dir) => `出于安全考虑，不能腾挪系统或凭据目录 ${dir}`,
  overlapsColdStorage: '源目录与冷区目录重叠',
  linkAppsOnly: '「外置运行」只适用于 /Applications（或 ~/Applications）下的应用目录',

  // ---- 预检 ----
  appsRunningPreflight: (names) => `${names.join('、')} 正在运行，腾挪前请先退出`,
  internalDiskWarning: '冷区位于内置磁盘；若它与主盘是同一块物理磁盘，腾挪不会释放空间',
  nonNativeFsLabel: '非原生',
  linkNeedsNativeFs: (fsLabel) =>
    `目标盘为 ${fsLabel} 格式，无法保留符号链接与扩展属性，不能外置运行；请改用 tar 打包或换一块盘`,
  rawOnNonNativeFs: (fsLabel) =>
    `目标盘为 ${fsLabel} 格式，直接移动会丢失符号链接、扩展属性与权限位；建议改用 tar 打包`,
  caseSensitiveFsWarning:
    '目标盘的文件名区分大小写；个别应用默认不区分大小写，外置后请先启动一次确认正常，异常就恢复回来',
  fat32Warning: 'FAT32 不支持大于 4GB 的单个文件，大目录请使用直接移动或换盘',
  emptySource: '源目录是空目录，无需腾挪',
  unreadablePreflight: (count) => `有 ${count} 个条目无法读取（权限不足），执行时会被中止`,
  specialFiles: (count) =>
    `源目录含 ${count} 个命名管道 / socket 等特殊文件，直接移动无法处理；请改用 tar 打包`,

  // ---- 腾挪执行 ----
  busy: '已有腾挪 / 恢复操作正在进行，请稍候',
  appsRunningRelocate: (names) => `${names.join('、')} 正在运行，请先退出后再腾挪（源目录未改动）`,
  unreadableRelocate: (count) => `有 ${count} 个条目无法读取（权限不足），已中止；源目录未改动`,
  insufficientSpace: (needBytes, freeBytes) =>
    `冷区剩余空间不足：需要约 ${needBytes} 字节，仅剩 ${freeBytes} 字节`,
  commandFailed: (cmd, code, signal, errText) => {
    const tail = errText ? `：${lastLine(errText)}` : '';
    return code === null ? `${cmd} 被信号 ${signal ?? '?'} 终止${tail}` : `${cmd} 退出码 ${code}${tail}`;
  },
  shaReadbackMismatch: '回读 sha256 与写入时不一致，冷区磁盘可能不可靠',
  copyManifestMismatch: (expected, actual) =>
    `副本清单与源目录不一致（源 ${expected} 项 / 副本 ${actual} 项）`,
  writeColdFailed: (detail) => `写入冷区失败：${detail}（源目录未改动）`,
  copyColdFailed: (detail) => `复制到冷区失败：${detail}（源目录未改动）`,
  partialRemoveFailed: '部分文件未能删除（可能被占用或权限不足）',
  removeSourceIncomplete: (detail) => `副本已写入冷区并通过校验，但原目录未能完全删除：${detail}`,

  // ---- 恢复 ----
  recordNotFound: '未找到该条腾挪记录',
  copyMissing: '冷区副本已不存在',
  copyMissingCannotRestore: '冷区副本已不存在，无法恢复（请确认外接盘已连接）',
  targetNeedAbsolutePath: '目标路径必须为绝对路径',
  restoreTargetOutsideAllowedRoots: '出于安全考虑，恢复目标目录必须位于已扫描的目录或用户家目录内',
  targetInsideColdStorage: '恢复目标不能位于冷区目录内',
  targetOverlapsCopy: '恢复目标与冷区副本路径重叠',
  targetNotDir: '目标位置已存在但不是目录',
  targetNotEmpty: '目标目录非空，请选择空目录或不存在的路径',
  targetCheckFailed: (detail) => `目标目录检查失败：${detail}`,
  targetCreateFailed: (detail) => `创建目标目录失败：${detail}`,
  manifestCheckFailed: (subject, expected, actual) =>
    `${SUBJECT_ZH[subject]}清单校验失败（期望 ${expected} 项 / 实际 ${actual} 项）`,
  manifestDamaged: (subject) => `${SUBJECT_ZH[subject]}清单校验失败，副本可能已损坏`,
  restoredManifestMismatch: (expected, actual) => `恢复结果清单不一致（期望 ${expected} 项 / 实际 ${actual} 项）`,
  restoredDigestMismatch: '恢复结果与清单指纹不一致',
  shaMismatch: 'sha256 校验失败，副本可能已损坏',
  unsupportedManifest: '不支持的 manifest 版本',
  extractCountMismatch: (expected, actual) => `解包条目数不符（期望 ${expected}，实际 ${actual}）`,
  noContentDir: '副本内缺少内容目录',
  restoreFailed: (detail) => `恢复失败：${detail}`,
  restoredButCopyNotRemoved: (detail) => `已恢复到原位，但删除冷区副本失败：${detail}`,

  // ---- 校验 / 删除副本 / 重试删源 ----
  verifyManifestMismatch: (expected, actual) => `清单不一致（期望 ${expected} 项 / 实际 ${actual} 项）`,
  noSidecarManifest: '副本旁缺少清单文件，无法在非原生文件系统上校验',
  manifestDigestMismatchRecord: '副本清单与记录指纹不一致',
  onlyCopyForceRequired: '原目录已不存在，这是当前唯一的一份数据；如确认不再需要，请选择强制删除',
  deleteCopyFailed: (detail) => `删除冷区副本失败：${detail}`,
  copyMissingRefuseRemove: '冷区副本已不存在，拒绝删除原目录',
  linkCreateFailed: (detail) => `原位软链接创建失败：${detail}`,
  sourceRemovedLinkFailed: (detail) => `原目录已删除，但原位软链接创建失败：${detail}`
};

const en: RelocationMessages = {
  // ---- Cold storage directory ----
  coldDirNotSet: 'Cold storage directory is not set; choose a directory on the external disk in Preferences first',
  coldDirUnreachable: (dir) => `Cold storage directory is unreachable: ${dir} (make sure the external disk is connected)`,
  coldDirNotWritable: 'Cold storage directory is not writable',
  coldDirNeedAbsolutePath: 'The cold storage directory must be an absolute path',
  coldDirEmpty: 'Cold storage directory cannot be empty',
  pickColdDirTitle: 'Choose a cold storage directory (on the external disk)',

  // ---- Source admission ----
  needAbsolutePath: 'Please enter an absolute path',
  sourceOutsideAllowedRoots: 'For safety, the source directory must be inside a scanned directory or your home directory',
  sourceMissing: 'The source directory does not exist or cannot be accessed',
  sourceIsSymlink: 'The source directory is a symlink; choose the real directory',
  sourceNotDir: 'The source path is not a directory',
  appNotOwned: 'This app directory belongs to the system or another user; without permission to delete it, it cannot be relocated',
  cannotMoveWhole: (dir) => `All of ${dir} cannot be relocated; pick a subdirectory underneath it instead`,
  protectedDir: (dir) => `For safety, system and credential directories cannot be relocated: ${dir}`,
  overlapsColdStorage: 'The source directory overlaps the cold storage directory',
  linkAppsOnly: '"External, keep a symlink" only applies to app directories under /Applications (or ~/Applications)',

  // ---- Preflight ----
  appsRunningPreflight: (names) =>
    `${names.join(', ')} ${names.length > 1 ? 'are' : 'is'} running; quit before relocating`,
  internalDiskWarning:
    'Cold storage is on the internal disk; if it is the same physical disk as the main one, relocating will not free any space',
  nonNativeFsLabel: 'non-native',
  linkNeedsNativeFs: (fsLabel) =>
    `The target disk is formatted as ${fsLabel}, which cannot keep symlinks or extended attributes, so the app cannot run from there; use "tar archive" instead or choose another disk`,
  rawOnNonNativeFs: (fsLabel) =>
    `The target disk is formatted as ${fsLabel}; "Raw copy" would lose symlinks, extended attributes and permission bits. "tar archive" is recommended instead`,
  caseSensitiveFsWarning:
    'File names on the target disk are case-sensitive; some apps expect case-insensitive names, so launch the app once after relocating to confirm it works, and restore it if anything is wrong',
  fat32Warning: 'FAT32 cannot hold a single file larger than 4GB; use "Raw copy" for large directories or choose another disk',
  emptySource: 'The source directory is empty — nothing to relocate',
  unreadablePreflight: (count) =>
    `${enCount(count, 'entry', 'entries')} cannot be read (permission denied); the operation will be aborted if you continue`,
  specialFiles: (count) =>
    `The source directory contains ${enCount(count, 'special file')} such as named pipes or sockets, which "Raw copy" cannot handle; use "tar archive" instead`,

  // ---- Relocate ----
  busy: 'A relocate / restore operation is already in progress; please wait',
  appsRunningRelocate: (names) =>
    `${names.join(', ')} ${names.length > 1 ? 'are' : 'is'} running; quit before relocating (source directory untouched)`,
  unreadableRelocate: (count) =>
    `${enCount(count, 'entry', 'entries')} cannot be read (permission denied); aborted — the source directory is untouched`,
  insufficientSpace: (needBytes, freeBytes) =>
    `Not enough free space in cold storage: about ${needBytes} bytes needed, only ${freeBytes} bytes free`,
  commandFailed: (cmd, code, signal, errText) => {
    const tail = errText ? `: ${lastLine(errText)}` : '';
    return code === null
      ? `${cmd} was terminated by signal ${signal ?? '?'}${tail}`
      : `${cmd} exited with code ${code}${tail}`;
  },
  shaReadbackMismatch: 'sha256 read back from cold storage differs from what was written; the cold storage disk may be unreliable',
  copyManifestMismatch: (expected, actual) =>
    `The cold copy does not match the source directory (source ${expected} entries / copy ${actual} entries)`,
  writeColdFailed: (detail) => `Failed to write to cold storage: ${detail} (source directory untouched)`,
  copyColdFailed: (detail) => `Failed to copy to cold storage: ${detail} (source directory untouched)`,
  partialRemoveFailed: 'Some files could not be deleted (they may be in use or lack permission)',
  removeSourceIncomplete: (detail) =>
    `The cold copy was written to cold storage and verified, but the original directory could not be removed completely: ${detail}`,

  // ---- Restore ----
  recordNotFound: 'Relocation record not found',
  copyMissing: 'The cold copy no longer exists',
  copyMissingCannotRestore: 'The cold copy no longer exists and cannot be restored (make sure the external disk is connected)',
  targetNeedAbsolutePath: 'The target path must be an absolute path',
  restoreTargetOutsideAllowedRoots: 'For safety, the restore target must be inside a scanned directory or your home directory',
  targetInsideColdStorage: 'The restore target cannot be inside the cold storage directory',
  targetOverlapsCopy: 'The restore target overlaps the cold copy path',
  targetNotDir: 'The target location already exists but is not a directory',
  targetNotEmpty: 'The target directory is not empty; choose an empty directory or a path that does not exist yet',
  targetCheckFailed: (detail) => `Failed to check the target directory: ${detail}`,
  targetCreateFailed: (detail) => `Failed to create the target directory: ${detail}`,
  manifestCheckFailed: (subject, expected, actual) =>
    `${SUBJECT_EN[subject]} manifest check failed (expected ${expected} entries / found ${actual})`,
  manifestDamaged: (subject) => `${SUBJECT_EN[subject]} manifest check failed; the copy may be damaged`,
  restoredManifestMismatch: (expected, actual) =>
    `The restored copy does not match the manifest (expected ${expected} entries / found ${actual})`,
  restoredDigestMismatch: 'The restored copy does not match the manifest digest',
  shaMismatch: 'sha256 check failed; the copy may be damaged',
  unsupportedManifest: 'Unsupported manifest version',
  extractCountMismatch: (expected, actual) => `Extracted entry count mismatch (expected ${expected}, found ${actual})`,
  noContentDir: 'The cold copy has no content directory',
  restoreFailed: (detail) => `Restore failed: ${detail}`,
  restoredButCopyNotRemoved: (detail) =>
    `Restored to the original location, but the cold copy could not be deleted: ${detail}`,

  // ---- Verify / delete copy / retry remove ----
  verifyManifestMismatch: (expected, actual) => `Manifest mismatch (expected ${expected} entries / found ${actual})`,
  noSidecarManifest: 'The manifest file next to the copy is missing, so the copy cannot be verified on a non-native file system',
  manifestDigestMismatchRecord: 'The cold copy does not match the manifest digest on record',
  onlyCopyForceRequired:
    'The original directory no longer exists, so this copy is the only remaining data; to delete it anyway, choose force delete',
  deleteCopyFailed: (detail) => `Failed to delete the cold copy: ${detail}`,
  copyMissingRefuseRemove: 'The cold copy no longer exists; refusing to delete the original directory',
  linkCreateFailed: (detail) => `Failed to create the symlink at the original location: ${detail}`,
  sourceRemovedLinkFailed: (detail) =>
    `The original directory was deleted, but the symlink at the original location could not be created: ${detail}`
};

const TABLES: Record<UiLang, RelocationMessages> = { zh, en };

/** IPC 传来的语言只认 'en'，其余（undefined / 拼写错误）一律按中文 */
export function toUiLang(value: unknown): UiLang {
  return value === 'en' ? 'en' : 'zh';
}

export function relocationMessages(lang: UiLang): RelocationMessages {
  return TABLES[lang] ?? zh;
}

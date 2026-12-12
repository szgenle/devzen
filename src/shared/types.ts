/**
 * 共享类型：主进程与渲染进程通过 IPC 交换的数据形态。
 */

/**
 * 界面语言。偏好只存在渲染层（localStorage），主进程不知道当前用的是哪种；
 * 需要出面向用户的文案时（冷区腾挪的预检警告、失败原因等），由渲染层随每次 IPC 调用传入。
 */
export type UiLang = 'zh' | 'en';

/** 项目所属生态的唯一标识 */
export type EcosystemId =
  | 'node'
  | 'rust'
  | 'go'
  | 'python'
  | 'java-maven'
  | 'java-gradle'
  | 'apple-xcode'
  | 'apple-spm'
  | 'android'
  | 'godot'
  | 'unknown';

/** 一个可清理的目录 */
export interface CleanableDir {
  /** 目录绝对路径 */
  path: string;
  /** 目录名（如 node_modules） */
  name: string;
  /** 该目录字节大小 */
  size: number;
  /** 所属生态 */
  ecosystem: EcosystemId;
  /** 简短说明（"npm install 可恢复"） */
  hint: string;
}

/**
 * 项目来源：影响"删了就没了"的提示强度。
 * - github：可重新 clone
 * - remote：有其他远程（GitLab/Codeup 等），可重新 clone
 * - local：无远程或非 git 仓库，删除后无法恢复
 */
export type ProjectSource = 'github' | 'remote' | 'local';

/** 识别到的远程仓库托管商 */
export type RemoteProvider =
  | 'github'
  | 'gitlab'
  | 'bitbucket'
  | 'gitee'
  | 'codeup'
  | 'coding'
  | 'unknown';

/** 重复项目组信息（扫描后由分组逻辑填充） */
export interface DuplicateGroup {
  /** 组 ID（标准化后的 remote URL） */
  groupId: string;
  /** 该组内的项目路径列表（含自身） */
  members: string[];
}

/** 扫描得到的项目 */
export interface ProjectInfo {
  /** 项目根目录绝对路径 */
  path: string;
  /** 显示名（默认目录名） */
  name: string;
  /** 一句话描述。来自 package.json description 或 README 首段。 */
  description: string | null;
  /** 识别到的生态（一个项目可能匹配多个 marker） */
  ecosystems: EcosystemId[];
  /** Git remote URL（若为 Git 仓库） */
  gitRemote: string | null;
  /** 是否为 Git 仓库（即使没有 remote，也可能是本地 git init） */
  isGitRepo: boolean;
  /** 项目来源分类，决定删除时的提醒强度 */
  source: ProjectSource;
  /** 识别到的远程托管商列表（可能有多个 remote 对应不同平台） */
  remoteProviders: RemoteProvider[];
  /** 是否有未提交的修改；非 git 仓库或检测失败为 null */
  gitDirty: boolean | null;
  /** 最近修改时间（毫秒时间戳，取 marker 文件 mtime） */
  lastModified: number | null;
  /** 可清理目录列表 */
  cleanables: CleanableDir[];
  /** 该项目可清理总字节数 */
  cleanableSize: number;
  /** 所属重复组（扫描后由 grouping 逻辑填充；无重复则为 null） */
  duplicateGroup: DuplicateGroup | null;
  /**
   * 根据项目根目录特征文件推断的"建议编辑器"（macOS .app 名）。
   * 例：存在 .qoder/ → 'Qoder'；.trae/ → 'Trae'；.cursor/ 或 .cursorrules → 'Cursor'。
   * 未识别到任何特征时为 undefined。仅作渲染层的"默认启动应用"兜底建议，用户实际选过的会覆盖。
   */
  suggestedEditor?: string;
}

/** 扫描进度事件 */
export interface ScanProgress {
  scannedDirs: number;
  foundProjects: number;
  currentPath: string;
}

/** 清理结果 */
export interface CleanResult {
  path: string;
  success: boolean;
  freedBytes: number;
  error?: string;
  /** 失败时的底层错误码（如 EPERM / EACCES），供渲染层识别权限问题 */
  errorCode?: string;
}

/** 清理进度事件：逐个目录上报，phase 区分开始处理与处理完成 */
export interface CleanProgress {
  /** 当前第几个（1-based） */
  index: number;
  /** 总数 */
  total: number;
  /** 正在处理的目录绝对路径 */
  path: string;
  /** 目录名，如 node_modules */
  name: string;
  /** start=开始删除该目录；done=该目录处理完成 */
  phase: 'start' | 'done';
  /** phase==='done' 时携带该目录的清理结果 */
  result?: CleanResult;
}

/**
 * 归档记录：用于"卸载本地保留远程"功能的元信息。
 * 列表渲染时会动态校验 path 是否仍存在，所以 pathExists 不持久化到 JSON。
 */
export interface ArchiveRecord {
  /** 原项目根绝对路径，作为索引主键 */
  path: string;
  /** 显示名 */
  name: string;
  /** 归档时记录的首个 git remote URL，用于展示与万一 .git 损坏时的兜底恢复 */
  remoteUrl: string;
  /** 归档时识别到的远程托管商 */
  remoteProviders: RemoteProvider[];
  /** 归档时识别到的项目生态，用于恢复后给出 followUpHints */
  ecosystems: EcosystemId[];
  /** 归档时间戳（毫秒） */
  archivedAt: number;
  /** 本次归档实际释放的字节数 */
  freedBytes: number;
  /** 列表渲染时刷新；不持久化 */
  pathExists?: boolean;
}

/** 归档执行结果 */
export interface ArchiveResult {
  path: string;
  success: boolean;
  freedBytes: number;
  error?: string;
}

/** 恢复执行结果 */
export interface RestoreResult {
  path: string;
  success: boolean;
  error?: string;
  /** 后续建议执行的命令（npm install / cargo build 等），仅作展示 */
  followUpHints: string[];
}

/** 项目详细信息（按需加载，用于重复对比视图） */
export interface ProjectDetail {
  /** 项目路径 */
  path: string;
  /** 最近一次 git commit 的时间戳（毫秒）；非 git 仓库为 null */
  lastCommitTime: number | null;
  /** 本地有多少未推送的 commit；无 upstream 时为本地全部 commit 数 */
  unpushedCount: number;
  /** 项目总大小（字节），不含 .git 目录 */
  totalSize: number;
  /** 当前所在分支名；非 git 仓库或 detached HEAD 为 null */
  branch: string | null;
}

/** 项目脏状态详情，用于归档前置确认 */
export interface ProjectDirtyInfo {
  /** 是否存在已修改/新增/删除但未提交的 tracked 改动 */
  hasUncommitted: boolean;
  /** 是否存在 untracked 但未被 ignored 的文件（用户尚未 add 的脏文件） */
  hasUntrackedNonIgnored: boolean;
  /** 是否存在未推送的本地 commit（包含没有上游分支的情况） */
  hasUnpushed: boolean;
  /** 给用户看的多行文本说明 */
  detail: string;
}

/**
 * 冷备包（bundle）：归档项目压缩为单一 .tar.gz 文件后的元信息。
 *
 * 与 ArchiveRecord 解耦，因为 bundle 是用户主动产出的「冷备份」：
 *  - 同一项目允许多次打包，按 archivedAt + bundledAt 区分版本（id 全局唯一）
 *  - 即使原归档目录被恢复或删除，bundle 仍可独立存在
 *  - bundle 内嵌 devzen-manifest.json，索引丢失时可手动 unbundle 还原
 */
export interface BundleRecord {
  /** uuid v4，主键 */
  id: string;
  /** 归档时的原项目根目录绝对路径，恢复时作为默认目标位置 */
  originalPath: string;
  /** 显示名（项目根目录名） */
  name: string;
  /** .tar.gz 绝对路径（位于用户配置的备份目录下） */
  bundlePath: string;
  /** 打包时间戳（毫秒） */
  bundledAt: number;
  /** 压缩包字节数 */
  sizeBytes: number;
  /** bundle 文件 sha256，恢复前校验 */
  sha256: string;
  /** 原归档时记录的远程 URL */
  remoteUrl: string;
  /** 原归档时识别到的远程托管商 */
  remoteProviders: RemoteProvider[];
  /** 原归档时识别到的项目生态，用于恢复后给出 followUpHints */
  ecosystems: EcosystemId[];
  /** 原归档时间（从 ArchiveRecord 复制） */
  archivedAt: number;
  /** 列表渲染时刷新；不持久化。bundle 文件是否仍存在 */
  bundleExists?: boolean;
}

/** 打包/解包/迁移过程的进度事件 */
export interface BundleProgress {
  /** 操作 id（压缩时为归档路径，解包时为 bundle id；迁移时固定为 'migrate'） */
  id: string;
  /** 'bundle' = 正在压缩；'restore' = 正在解压恢复；'migrate' = 正在迁入新的备份目录 */
  phase: 'bundle' | 'restore' | 'migrate';
  /** 已处理字节数 */
  bytesProcessed: number;
  /** 总字节数（压缩时为源文件总大小，解压时为 bundle 大小） */
  bytesTotal: number;
  /** 当前正在处理的文件相对路径（可空） */
  currentEntry?: string;
}

/** 打包结果 */
export interface BundleResult {
  success: boolean;
  record?: BundleRecord;
  error?: string;
}

/** 解包恢复结果 */
export interface RestoreBundleResult {
  success: boolean;
  /** 解压后的项目目录 */
  path?: string;
  /** 是否完成最终的 git restore（一步到位时为 true） */
  restoredFromGit: boolean;
  /** 后续建议执行的命令（npm install / cargo build 等） */
  followUpHints: string[];
  error?: string;
}

/** 冷备包迁移结果：对「不在目标目录内」的记录逐条处理后的分类计数 */
export interface MigrateBundlesResult {
  /** 目标备份目录 */
  targetDir: string;
  /** 实际搬移（同卷 rename，或跨卷 复制 → 二次校验 → 删源）的条数 */
  moved: number;
  /** 目标目录已有同名且 sha256 一致的文件，仅把记录改指向新目录的条数 */
  repointed: number;
  /** 源文件已不存在、目标也没有同名，无从处理的条数 */
  skipped: number;
  /** 逐条失败原因（对应记录保持不变，可重新迁移修复） */
  failed: { name: string; error: string }[];
}

/** ---------------- 冷区腾挪（relocation） ---------------- */

/**
 * 腾挪副本在冷区上的存储形态
 *  - tar：打包成单个文件，恢复前不可用
 *  - raw：目录原样复制，恢复前不可用
 *  - link：目录原样复制 + 原位留软链接（仅应用目录），外接盘连接时应用照原路径可用
 */
export type RelocationStorageMode = 'tar' | 'raw' | 'link';

/**
 * 冷区条目的运行时状态（列表渲染时刷新；不持久化）：
 *  - available：冷区可访问且副本完好 → 可恢复
 *  - diskOffline：冷区目录不可访问（外接盘未连接 / 挂载点变了 / 换成了别的盘）
 *  - restored：已恢复到原位且副本仍保留
 *  - lost：冷区可访问但副本已不存在（被手动删了）
 */
export type RelocationStatus = 'available' | 'diskOffline' | 'restored' | 'lost';

/** 卷信息：macOS 走 diskutil 取 UUID / 文件系统；其他平台仅有容量 */
export interface VolumeInfo {
  /** 挂载点，如 /Volumes/OiZone */
  mountPoint: string | null;
  volumeName: string | null;
  /** 卷 UUID，用于绑定外接盘身份：挂载点变了仍能认出是同一块盘 */
  uuid: string | null;
  /** 文件系统类型短名：apfs / exfat / hfs / msdos / ntfs ... */
  fsType: string | null;
  /** 文件系统显示名：APFS / ExFAT ... */
  fsName: string | null;
  /** 是否内置盘 */
  internal: boolean | null;
  /** 是否可弹出 */
  ejectable: boolean | null;
  totalBytes: number | null;
  freeBytes: number | null;
}

/**
 * 腾挪记录：一个目录从主盘搬到冷区后的清单条目。
 * 与 BundleRecord / ArchiveRecord 解耦——腾挪的对象是任意目录，不要求是项目或归档。
 */
export interface RelocationRecord {
  /** uuid v4，主键 */
  id: string;
  /** 原始目录绝对路径，恢复时的默认目标 */
  originalPath: string;
  /** 显示名（原目录名） */
  name: string;
  storageMode: RelocationStorageMode;
  /** 冷区根目录（如 /Volumes/X/DevZenCold） */
  storageRoot: string;
  /** 冷区卷 UUID；无法获取时为 null */
  storageVolumeUuid: string | null;
  /** 副本相对 storageRoot 的路径（tar：文件名；raw / link：目录名） */
  relativePath: string;
  /** 原始目录字节数 */
  sizeBytes: number;
  /** 原始目录的文件 + 目录条目数 */
  entryCount: number;
  /** 搬移时间戳（毫秒） */
  relocatedAt: number;
  /** tar 模式：整包 sha256，恢复前校验 */
  sha256: string | null;
  /** raw / link 模式：清单指纹（相对路径 + 类型 + 大小 + symlink 目标） */
  manifestDigest: string | null;
  /** 恢复时间戳；null 表示尚未恢复 */
  restoredAt: number | null;
  /** 来源预设 id；null 表示用户自选目录 */
  presetId: string | null;
  /** 以下为运行时刷新字段，不持久化 */
  status?: RelocationStatus;
  /** 原目录是否仍存在（删源未完成时为 true 且 restoredAt 为 null）；link 模式原位的软链接不算 */
  originalExists?: boolean;
  /** 副本绝对路径，渲染层定位 / 展示用 */
  copyPath?: string;
  /** link 模式：原位软链接仍在且指向本副本（运行时刷新，不持久化） */
  linkIntact?: boolean;
}

/** 腾挪 / 恢复过程进度 */
export interface RelocationProgress {
  /** 操作 id（与 RelocationRecord.id 一致） */
  id: string;
  /** scan=统计源目录；transfer=写入冷区；verify=校验；restore=恢复到原位；remove=收尾删除（源目录 / 冷区副本） */
  phase: 'scan' | 'transfer' | 'verify' | 'restore' | 'remove';
  bytesProcessed: number;
  bytesTotal: number;
  currentEntry?: string;
}

/** 预设的常见开发目录分类 */
export type RelocationPresetCategory =
  | 'mobile'
  | 'apple'
  | 'web'
  | 'backend'
  | 'python'
  | 'ai'
  | 'tools';

/**
 * 常见开发目录预设 id。主进程的预设定义（src/main/core/relocation-presets.ts）和渲染层的
 * 展示名与「搬走后的影响」说明（src/renderer/src/utils/i18n.ts）都以它为键：新增预设时两边都必须补上，否则 TS 报错。
 */
export type RelocationPresetId =
  | 'android-sdk'
  | 'android-avd'
  | 'android-studio-cache'
  | 'gradle-caches'
  | 'gradle-wrapper'
  | 'xcode-derived-data'
  | 'xcode-device-support'
  | 'xcode-archives'
  | 'simulator-caches'
  | 'cocoapods-specs'
  | 'cocoapods-cache'
  | 'unity-cache'
  | 'unity-upm-cache'
  | 'godot-templates'
  | 'npm-cache'
  | 'pnpm-store'
  | 'pnpm-cache'
  | 'yarn-cache'
  | 'bun-cache'
  | 'electron-cache'
  | 'electron-builder-cache'
  | 'playwright'
  | 'puppeteer'
  | 'maven'
  | 'cargo-registry'
  | 'cargo-git'
  | 'rustup-toolchains'
  | 'go-mod'
  | 'go-build'
  | 'nuget'
  | 'homebrew-cache'
  | 'konan'
  | 'pip-cache'
  | 'uv-cache'
  | 'pyenv-versions'
  | 'miniconda-envs'
  | 'anaconda-envs'
  | 'virtualenvs'
  | 'ollama-models'
  | 'huggingface'
  | 'torch'
  | 'jetbrains-cache';

/** 预设的常见开发目录；展示名由渲染层按 id 取（i18n 的 getPresetLabel），随界面语言切换 */
export interface RelocationPreset {
  id: RelocationPresetId;
  category: RelocationPresetCategory;
  /** 本机绝对路径 */
  path: string;
  /** 本机是否存在（列表时刷新） */
  exists: boolean;
  /** 已有指向该路径的腾挪记录且副本仍在（列表时刷新） */
  relocated: boolean;
  /** 含不可再生内容（如 Xcode Archives），搬移前给更强的提示 */
  irreplaceable: boolean;
}

/** 腾挪前的预检结果 */
export interface RelocationPreflightResult {
  /** false 时 error 说明拒绝原因（路径不合法 / 冷区未设置等） */
  ok: boolean;
  error?: string;
  sizeBytes: number;
  entryCount: number;
  /** 源目录含符号链接：raw 模式落到 exFAT 时会丢失 */
  hasSymlinks: boolean;
  /** 冷区所在卷的信息 */
  volume: VolumeInfo | null;
  /** 不阻断但需用户知情的提示（exFAT 丢元数据、非本地卷等） */
  warnings: string[];
  /** 冷区剩余空间不足 */
  insufficientSpace: boolean;
  /** 源目录位于应用安装目录（/Applications、~/Applications）内：可选「外置运行」，并显示应用专属说明 */
  appDir: boolean;
  /** appDir 时其中的 .app 名称（源目录本身或其直接子项），用于说明文案；没有则为 null */
  appBundle: string | null;
}

/** 腾挪执行结果 */
export interface RelocateResult {
  success: boolean;
  record?: RelocationRecord;
  error?: string;
  /** 非致命问题（如副本已就位但原目录删除未完成） */
  warning?: string;
  /** warning 对应的底层错误码（EPERM / EACCES 时渲染层给权限引导） */
  errorCode?: string;
  /** warning 的类别；缺省为删源未完成，link 模式另可能是原位软链接创建失败（两者文案不同） */
  warningKind?: 'remove-failed' | 'link-failed';
}

/** 恢复执行结果 */
export interface RestoreRelocationResult {
  success: boolean;
  path?: string;
  error?: string;
  warning?: string;
  /** warning 对应的底层错误码（EPERM / EACCES 时渲染层给权限引导） */
  errorCode?: string;
  /** 是否保留了冷区副本 */
  keptCopy: boolean;
}

/** 冷区当前状态（设置页 / 冷区页头部展示） */
export interface ColdStorageInfo {
  /** 设置中的冷区目录；null 表示尚未设置 */
  dir: string | null;
  /** 目录当前是否可访问（外接盘已连接） */
  reachable: boolean;
  volume: VolumeInfo | null;
}

/** 用户首选项中的存储设置 */
export interface AppSettings {
  /** 冷备包统一存放目录；null 表示尚未配置 */
  backupDir: string | null;
  /** 冷区根目录（外接盘上的腾挪副本存放处）；null 表示尚未配置 */
  coldStorageDir: string | null;
}

/** 选择目录的结果 */
export interface PickDirResult {
  /** null 表示用户取消 */
  path: string | null;
}

/** 扫描历史条目（主进程 history.json 的单元，也是 IPC 传输形态） */
export interface HistoryEntry {
  /** 扫描根目录绝对路径，作为索引主键 */
  rootDir: string;
  /** 该次扫描得到的项目快照 */
  projects: ProjectInfo[];
  /** 扫描时间戳（毫秒） */
  scannedAt: number;
}

/** preload 暴露给渲染层的 API */
export interface DevZenAPI {
  /** 当前运行平台（与 Node.js process.platform 一致），用于渲染层做差异化 UI */
  platform: 'darwin' | 'win32' | 'linux' | 'aix' | 'freebsd' | 'openbsd' | 'sunos' | 'cygwin' | 'netbsd' | 'haiku';
  /** 默认建议的扫描根目录（一般为用户主目录） */
  getDefaultRootDir(): Promise<string>;
  /** 选择扫描根目录（打开系统目录选择对话框） */
  pickRootDir(): Promise<string | null>;
  /** 扫描指定目录下的所有项目 */
  scanProjects(rootDir: string): Promise<ProjectInfo[]>;
  /** 订阅扫描进度（返回取消函数） */
  onScanProgress(cb: (p: ScanProgress) => void): () => void;
  /** 清理指定目录列表（projectRoots 为当前已扫描的项目根列表，用于安全准入校验） */
  cleanDirs(paths: string[], projectRoots: string[]): Promise<CleanResult[]>;
  /** 请求取消正在进行的清理（当前目录会先删完，后续目录不再处理） */
  cancelClean(): Promise<void>;
  /** 订阅清理进度（返回取消函数） */
  onCleanProgress(cb: (p: CleanProgress) => void): () => void;
  /** 在 Finder 中显示该路径 */
  revealInFinder(path: string): Promise<void>;
  /** 检测项目脏状态（用于归档前置确认） */
  checkProjectDirty(path: string): Promise<ProjectDirtyInfo>;
  /** 归档项目（删 tracked + 白名单 ignored；保留 .git/untracked/敏感配置） */
  archiveProject(path: string, force: boolean): Promise<ArchiveResult>;
  /** 列出全部归档记录（自动刷新 pathExists） */
  listArchives(): Promise<ArchiveRecord[]>;
  /** 离线恢复：git restore . 把 tracked 文件还原 */
  restoreProject(path: string): Promise<RestoreResult>;
  /** 仅从索引中删除该条目，不动文件 */
  forgetArchive(path: string): Promise<void>;
  /** 获取项目详细信息（按需加载，用于重复对比视图） */
  getProjectDetail(path: string): Promise<ProjectDetail>;
  /**
   * 轻量刷新单个项目的 git dirty 状态。
   * 用于详情面板打开 / 手动刷新场景，避免全量重扫。
   * 返回 true=有未提交修改；false=工作区干净；null=非 git 仓库或检测失败。
   */
  refreshProjectDirty(path: string): Promise<boolean | null>;
  /** 用指定 macOS 应用打开项目目录（编辑器场景，例如 "Visual Studio Code"）；空串表示用系统默认行为 `open path` */
  openWithEditor(path: string, editor: string): Promise<void>;
  /** 在指定终端应用中打开项目目录（例如 "Terminal" / "iTerm" / "Warp"） */
  openWithTerminal(path: string, terminal: string): Promise<void>;
  /** 读取扫描历史（按 scannedAt 倒序） */
  listHistory(): Promise<HistoryEntry[]>;
  /** 按 rootDir 主键插入或替换一条扫描历史，返回排序后的新列表 */
  upsertHistory(entry: HistoryEntry): Promise<HistoryEntry[]>;
  /** 按 rootDir 主键删除一条扫描历史，返回剩余列表 */
  removeHistory(rootDir: string): Promise<HistoryEntry[]>;
  /** 一次性把若干历史条目合并入主进程存档，用于从旧 localStorage 迁移 */
  bulkMergeHistory(entries: HistoryEntry[]): Promise<HistoryEntry[]>;

  // ---------------- 冷备包（bundle） ----------------
  /** 读取应用配置（含备份目录） */
  getSettings(): Promise<AppSettings>;
  /** 设置备份目录（绝对路径），返回更新后的 settings */
  setBackupDir(dir: string): Promise<AppSettings>;
  /** 打开系统目录选择对话框，让用户选备份目录 */
  pickBackupDir(): Promise<string | null>;
  /** 通用目录选择对话框（用于选恮复目标目录等场景） */
  pickDir(title: string): Promise<string | null>;
  /** 将一个已归档项目压缩为冷备包（写入用户配置的备份目录） */
  bundleArchive(archivePath: string): Promise<BundleResult>;
  /**
   * 完全归档：打 bundle → 二次校验 sha256 → 删除原项目目录。
   * 三步事务化：任一步失败都不会触碰原目录。
   */
  bundleAndRemove(archivePath: string): Promise<BundleResult>;
  /** 列出全部冷备包（自动刷新 bundleExists） */
  listBundles(): Promise<BundleRecord[]>;
  /** 校验单个 bundle 的 sha256 完整性 */
  verifyBundle(bundleId: string): Promise<{ ok: boolean; error?: string }>;
  /** 从冷备包恢复到目标目录（不存在则创建；存在且非空则报错） */
  restoreBundle(bundleId: string, targetDir: string): Promise<RestoreBundleResult>;
  /** 删除冷备包（删除 .tar.gz 文件 + 索引条目） */
  deleteBundle(bundleId: string): Promise<void>;
  /**
   * 把不在当前配置的备份目录内的冷备包迁入该目录（每条记录独立事务；进度走 onBundleProgress）。
   * 目标目录由主进程从 settings 读取，渲染层不传路径
   */
  migrateBundles(): Promise<MigrateBundlesResult>;
  /** 订阅打包/解包/迁移进度（返回取消函数） */
  onBundleProgress(cb: (p: BundleProgress) => void): () => void;

  // ---------------- 冷区腾挪（relocation） ----------------
  // 本组的 lang 为当前界面语言（UiLang）：主进程产生的提示与报错据此取中英文，缺省不保证语言
  /** 冷区目录设置与所在卷信息（外接盘是否连接、剩余空间） */
  getColdStorageInfo(): Promise<ColdStorageInfo>;
  /** 设置冷区目录；若同一块卷（UUID 相同）下已有旧记录会一并改指向新目录，返回迁移条数 */
  setColdStorageDir(dir: string, lang: UiLang): Promise<{ settings: AppSettings; remapped: number }>;
  /** 打开系统目录选择对话框挑选冷区目录 */
  pickColdStorageDir(lang: UiLang): Promise<string | null>;
  /** 列出常见开发目录预设（刷新 exists / relocated） */
  listRelocationPresets(): Promise<RelocationPreset[]>;
  /** 腾挪前预检：统计体积、检查冷区卷、给出风险提示 */
  relocationPreflight(sourcePath: string, storageMode: RelocationStorageMode, lang: UiLang): Promise<RelocationPreflightResult>;
  /** 腾挪：写入冷区 → 校验 → 删除原目录（任一步失败都不动原目录） */
  relocate(sourcePath: string, storageMode: RelocationStorageMode, presetId: string | null, lang: UiLang): Promise<RelocateResult>;
  /** 列出全部腾挪记录（自动刷新 status / originalExists / copyPath） */
  listRelocations(): Promise<RelocationRecord[]>;
  /** 恢复到目标目录（不存在则创建；存在且非空则报错） */
  restoreRelocation(id: string, targetDir: string, keepCopy: boolean, lang: UiLang): Promise<RestoreRelocationResult>;
  /** 校验冷区副本完整性（tar 校 sha256；raw 校清单指纹） */
  verifyRelocation(id: string, lang: UiLang): Promise<{ ok: boolean; error?: string }>;
  /** 删除冷区副本 + 记录；副本是唯一一份数据时需要 force 才会执行 */
  deleteRelocationCopy(id: string, force: boolean, lang: UiLang): Promise<void>;
  /** 重试删除原目录（腾挪时删源失败后的补救） */
  retryRelocationRemove(id: string, lang: UiLang): Promise<{ ok: boolean; error?: string; errorCode?: string }>;
  /** 仅移除记录，不动任何文件 */
  forgetRelocation(id: string): Promise<void>;
  /** 订阅腾挪 / 恢复进度（返回取消函数） */
  onRelocationProgress(cb: (p: RelocationProgress) => void): () => void;

  /** 在系统默认浏览器打开使用说明（GitHub 上的 docs/使用说明.md） */
  openHelp(): Promise<void>;

  /**
   * 打开系统的「完全磁盘访问权限」设置面板（仅 macOS 有意义）。
   * 用于清理因 TCC 权限被拒时，引导用户为 DevZen 授权。
   */
  openFullDiskAccess(): Promise<void>;
}

declare global {
  interface Window {
    devzen: DevZenAPI;
  }
}

export {};

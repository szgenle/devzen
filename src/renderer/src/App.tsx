import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AppSettings,
  ArchiveRecord,
  BundleProgress,
  BundleRecord,
  CleanResult,
  ColdStorageInfo,
  ProjectInfo,
  RelocateResult,
  RelocationPreset,
  RelocationPresetId,
  RelocationProgress,
  RelocationRecord,
  RestoreResult,
  ScanProgress
} from '@shared/types';
import { OverviewList } from './components/OverviewList';
import { CleanupList } from './components/CleanupList';
import { CleanProgressDialog, type CleanProgressItem } from './components/CleanProgressDialog';
import { ProjectDetailPanel } from './components/ProjectDetailPanel';
import { HomeScreen } from './components/HomeScreen';
import { ScanScreen } from './components/ScanScreen';
import { ResultsHeader } from './components/ResultsHeader';
import { ActionBar } from './components/ActionBar';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ArchiveDialog } from './components/ArchiveDialog';
import { RestoreResultDialog } from './components/RestoreResultDialog';
import { BundleProgressDialog } from './components/BundleProgressDialog';
import { RestoreBundleDialog } from './components/RestoreBundleDialog';
import { DuplicateCompare } from './components/DuplicateCompare';
import { ArchivesScreen } from './components/ArchivesScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { ColdStorageScreen } from './components/ColdStorageScreen';
import { RelocateDialog } from './components/RelocateDialog';
import { RestoreRelocationDialog } from './components/RestoreRelocationDialog';
import { RelocationProgressDialog } from './components/RelocationProgressDialog';
import { FilterBar, EMPTY_FILTER, applyFilter, isFilterActive, type FilterState } from './components/FilterBar';
import { formatBytes, ipcErrorMessage, isPathInside } from './utils/format';
import {
  loadHistory,
  upsertHistoryEntry,
  removeHistoryEntry,
  type HistoryEntry
} from './utils/storage';
import {
  loadStore,
  assignCategory,
  unassignCategory,
  addCustomCategory,
  removeCustomCategory,
  type Category,
  type CategoryStore
} from './utils/categories';
import {
  loadTagStore,
  createTag,
  deleteTag,
  addTagToProject,
  removeTagFromProject,
  type Tag,
  type TagStore
} from './utils/tags';
import {
  loadPreferences,
  savePreferences,
  resolveTheme,
  type ThemeMode,
  type Lang
} from './utils/preferences';
import { setRecentEditor, setRecentTerminal } from './utils/launchApps';
import { getMessages } from './utils/i18n';

type View = 'home' | 'scanning' | 'results' | 'settings' | 'archives' | 'cold';
export type ViewMode = 'list' | 'card';

const VIEW_MODE_KEY = 'devzen.viewMode.v1';
function loadViewMode(): ViewMode {
  const v = localStorage.getItem(VIEW_MODE_KEY);
  return v === 'list' ? 'list' : 'card';
}
function saveViewMode(mode: ViewMode): void {
  localStorage.setItem(VIEW_MODE_KEY, mode);
}

export function App() {
  const [view, setView] = useState<View>('home');
  const [rootDir, setRootDir] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectInfo[]>([]);
  const [progress, setProgress] = useState<ScanProgress | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [lastResults, setLastResults] = useState<CleanResult[] | null>(null);
  // 清理进度弹窗：实时展示逐个目录的删除状态，结束后在同一弹窗汇总结果
  const [cleanProgressItems, setCleanProgressItems] = useState<CleanProgressItem[]>([]);
  const [cleanProgressTotal, setCleanProgressTotal] = useState(0);
  const [cleanProgressOpen, setCleanProgressOpen] = useState(false);
  const [cleanDone, setCleanDone] = useState(false);
  // 取消清理：用户主动中断时置位。canceling 表示请求已发出但当前目录未删完。
  const [cleanCanceling, setCleanCanceling] = useState(false);
  const [cleanCanceled, setCleanCanceled] = useState(false);
  // 当前结果页是否处于「清理详情」子视图：从确认框点击「查看列表」进入。
  // 该视图下主区渲染 CleanupList，底部带 ActionBar，项目集合固定为进入时的筛选范围。
  const [cleanupView, setCleanupView] = useState(false);
  const [cleanupSnapshot, setCleanupSnapshot] = useState<ProjectInfo[] | null>(null);
  // 上次扫描时间戳；用于在结果页头部展示"上次扫描于 X"，提示数据新鲜度
  const [scannedAt, setScannedAt] = useState<number | null>(null);
  // 扫描历史列表：首页以列表形式呈现，用户自己决定查看或重扫
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  // 项目分类存档（内置分类 + 自定义分类 + 项目分配）
  const [categoryStore, setCategoryStore] = useState<CategoryStore>(() => loadStore());
  // 项目标签存档（标签定义 + 项目关联）
  const [tagStore, setTagStore] = useState<TagStore>(() => loadTagStore());
  // 概览页视图模式：列表 / 卡片
  const [viewMode, setViewMode] = useState<ViewMode>(loadViewMode);
  // 当前打开详情侧边栏的项目；null 表示未打开
  const [detailProject, setDetailProject] = useState<ProjectInfo | null>(null);
  // 用户偏好设置（主题 / 语言）
  const [prefs, setPrefs] = useState(() => loadPreferences());
  const t = useMemo(() => getMessages(prefs.lang), [prefs.lang]);
  // 概览页筛选状态
  const [filter, setFilter] = useState<FilterState>(EMPTY_FILTER);
  // 已归档项目列表（由主进程的 archive-store 驱动）
  const [archives, setArchives] = useState<ArchiveRecord[]>([]);
  // 当前打开归档对话框的目标项目
  const [archiveTarget, setArchiveTarget] = useState<ProjectInfo | null>(null);
  // 恢复操作的结果对话框
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null);
  // 正在恢复的归档路径，用于禁用按钮 / 显示 loading
  const [restoringPath, setRestoringPath] = useState<string | null>(null);
  // 当前打开的重复对比视图的组 ID；null 表示未打开
  const [compareGroupId, setCompareGroupId] = useState<string | null>(null);

  // ---------------- 冷备包（bundle） ----------------
  // 备份设置：最重要的是 backupDir / coldStorageDir 是否设置
  const [settings, setSettings] = useState<AppSettings>({ backupDir: null, coldStorageDir: null });
  // 冷备包列表
  const [bundles, setBundles] = useState<BundleRecord[]>([]);
  // 正在压缩中的归档路径，用于禁用按钮
  const [bundlingPath, setBundlingPath] = useState<string | null>(null);
  // 打包/解包进度，驱动 BundleProgressDialog
  const [bundleProgress, setBundleProgress] = useState<BundleProgress | null>(null);
  const [bundlePhase, setBundlePhase] = useState<'bundle' | 'restore'>('bundle');
  // 当前打开的恢复对话框目标 bundle
  const [restoreBundleTarget, setRestoreBundleTarget] = useState<BundleRecord | null>(null);
  const [restoreBundleBusy, setRestoreBundleBusy] = useState(false);

  // ---------------- 冷区腾挪（relocation） ----------------
  // 冷区条目清单（由主进程的 relocation-store 驱动，每次列出时刷新运行时状态）
  const [relocations, setRelocations] = useState<RelocationRecord[]>([]);
  // 常见开发目录预设（冷区页快捷入口）
  const [relocationPresets, setRelocationPresets] = useState<RelocationPreset[]>([]);
  // 冷区目录与所在卷状态
  const [coldInfo, setColdInfo] = useState<ColdStorageInfo | null>(null);
  // 当前打开的腾挪对话框目标（路径 + 来源预设）；null 表示未打开
  const [relocateTarget, setRelocateTarget] = useState<{
    path: string;
    presetId: RelocationPresetId | null;
    irreplaceable: boolean;
  } | null>(null);
  // 当前打开的恢复对话框目标记录
  const [restoreRelocationTarget, setRestoreRelocationTarget] = useState<RelocationRecord | null>(null);
  // 正在恢复 / 校验 / 删除 / 重试删源的记录 id，用于禁用该行的按钮
  const [relocationBusyId, setRelocationBusyId] = useState<string | null>(null);
  // 腾挪 / 恢复进度，驱动 RelocationProgressDialog
  const [relocationProgress, setRelocationProgress] = useState<RelocationProgress | null>(null);
  const [relocationPhase, setRelocationPhase] = useState<'relocate' | 'restore'>('relocate');

  /** 刷新冷区页三项数据：条目清单、冷区目录状态、预设目录 */
  const refreshRelocations = useCallback(async () => {
    try {
      const [list, info, presets] = await Promise.all([
        window.devzen.listRelocations(),
        window.devzen.getColdStorageInfo(),
        window.devzen.listRelocationPresets()
      ]);
      setRelocations(list);
      setColdInfo(info);
      setRelocationPresets(presets);
    } catch {
      // 冷区列表刷新失败不阻断其他功能
    }
  }, []);

  // 应用主题到 <html> 标签
  useEffect(() => {
    const resolved = resolveTheme(prefs.theme);
    document.documentElement.setAttribute('data-theme', resolved);
    // system 模式下监听系统主题变化
    if (prefs.theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: light)');
      const handler = () => {
        document.documentElement.setAttribute('data-theme', mq.matches ? 'light' : 'dark');
      };
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
  }, [prefs.theme]);

  // 启动时加载历史与默认主目录，但保持在首页：
  // 清理是低频操作，没必要每次进入都自动扫描。
  useEffect(() => {
    loadHistory().then(setHistory).catch(() => setHistory([]));
    window.devzen.getDefaultRootDir().then((dir) => {
      setRootDir((curr) => curr ?? dir);
    });
    // 加载归档列表
    window.devzen.listArchives().then(setArchives).catch(() => undefined);
    // 加载 settings 与 bundle 列表
    window.devzen.getSettings().then(setSettings).catch(() => undefined);
    window.devzen.listBundles().then(setBundles).catch(() => undefined);
    // 冷区条目数驱动首页入口卡片的标题
    window.devzen.listRelocations().then(setRelocations).catch(() => undefined);
  }, []);

  // 订阅扫描进度
  useEffect(() => {
    const off = window.devzen.onScanProgress((p) => setProgress(p));
    return off;
  }, []);

  // 订阅冷备包进度
  useEffect(() => {
    const off = window.devzen.onBundleProgress((p) => setBundleProgress(p));
    return off;
  }, []);

  // 订阅冷区腾挪 / 恢复进度
  useEffect(() => {
    const off = window.devzen.onRelocationProgress((p) => setRelocationProgress(p));
    return off;
  }, []);

  // 订阅清理进度：start 追加一条进行中，done 更新对应条目为最终结果
  useEffect(() => {
    const off = window.devzen.onCleanProgress((p) => {
      setCleanProgressItems((prev) => {
        if (p.phase === 'start') {
          return [...prev, { path: p.path, name: p.name, done: false }];
        }
        // done：更新匹配 path 的最后一条进行中记录
        const next = [...prev];
        for (let i = next.length - 1; i >= 0; i--) {
          if (next[i].path === p.path && !next[i].done) {
            next[i] = {
              path: p.path,
              name: p.name,
              done: true,
              success: p.result?.success ?? false,
              freedBytes: p.result?.freedBytes ?? 0,
              error: p.result?.error,
              errorCode: p.result?.errorCode
            };
            break;
          }
        }
        return next;
      });
    });
    return off;
  }, []);

  const handleScan = useCallback(async () => {
    if (!rootDir) return;
    setView('scanning');
    setProjects([]);
    setSelected(new Set());
    setLastResults(null);
    setFilter(EMPTY_FILTER);
    setProgress({ scannedDirs: 0, foundProjects: 0, currentPath: rootDir });
    try {
      const list = await window.devzen.scanProjects(rootDir);
      const ts = Date.now();
      setProjects(list);
      setScannedAt(ts);
      // 扫描成功后写回历史，让下次进入首页能看到这条记录
      const next = await upsertHistoryEntry({ rootDir, projects: list, scannedAt: ts });
      setHistory(next);
      setView('results');
    } catch {
      setView('home');
    }
  }, [rootDir]);

  // 从历史进入查看上次扫描结果，不重新扫描
  const handleViewEntry = useCallback((entry: HistoryEntry) => {
    setRootDir(entry.rootDir);
    setProjects(entry.projects);
    setScannedAt(entry.scannedAt);
    setSelected(new Set());
    setLastResults(null);
    setView('results');
  }, []);

  // 从历史列表里以某个路径为起点重新扫描
  const handleRescanEntry = useCallback(
    (entry: HistoryEntry) => {
      setRootDir(entry.rootDir);
      // 状态更新是异步的，用 setTimeout 让 setRootDir 先生效，
      // 避免 handleScan 里读到旧的 rootDir。
      setTimeout(() => {
        if (entry.rootDir) {
          setView('scanning');
          setProjects([]);
          setSelected(new Set());
          setLastResults(null);
          setProgress({ scannedDirs: 0, foundProjects: 0, currentPath: entry.rootDir });
          window.devzen
            .scanProjects(entry.rootDir)
            .then(async (list) => {
              const ts = Date.now();
              setProjects(list);
              setScannedAt(ts);
              const next = await upsertHistoryEntry({
                rootDir: entry.rootDir,
                projects: list,
                scannedAt: ts
              });
              setHistory(next);
              setView('results');
            })
            .catch(() => setView('home'));
        }
      }, 0);
    },
    []
  );

  // 删除某条历史，仅动本地存档，不会变动实际文件系统
  const handleRemoveEntry = useCallback((rootDir: string) => {
    removeHistoryEntry(rootDir).then(setHistory).catch(() => undefined);
  }, []);

  // 返回首页：仅切换视图，历史与当前结果均保留，用户可从历史重新点进查看
  const handleBackHome = useCallback(() => {
    setView('home');
    setSelected(new Set());
    setProgress(null);
    setLastResults(null);
    setDetailProject(null);
  }, []);

  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    saveViewMode(mode);
  }, []);

  // ---------------- 偏好设置 ----------------
  const handleThemeChange = useCallback((mode: ThemeMode) => {
    setPrefs((prev) => {
      const next = { ...prev, theme: mode };
      savePreferences(next);
      return next;
    });
  }, []);

  const handleLangChange = useCallback((lang: Lang) => {
    setPrefs((prev) => {
      const next = { ...prev, lang };
      savePreferences(next);
      return next;
    });
  }, []);

  /** 用指定的 macOS 应用打开项目目录（编辑器场景）；失败用 alert 反馈 */
  const handleOpenWithEditor = useCallback(
    async (project: ProjectInfo, app: string) => {
      try {
        await window.devzen.openWithEditor(project.path, app);
        setRecentEditor(project.path, app);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        alert(t.detailLaunchFailed.replace('{err}', msg));
      }
    },
    [t]
  );

  /** 用指定的 macOS 应用打开项目目录（终端场景）；失败用 alert 反馈 */
  const handleOpenWithTerminal = useCallback(
    async (project: ProjectInfo, app: string) => {
      try {
        await window.devzen.openWithTerminal(project.path, app);
        setRecentTerminal(project.path, app);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        alert(t.detailLaunchFailed.replace('{err}', msg));
      }
    },
    [t]
  );

  const handleOpenSettings = useCallback(() => setView('settings'), []);
  const handleBackFromSettings = useCallback(() => setView('home'), []);

  // 打开/关闭 已归档项目独立页
  const handleOpenArchives = useCallback(() => setView('archives'), []);
  const handleBackFromArchives = useCallback(() => setView('home'), []);

  // ---------------- 分类管理 ----------------
  const handleAssignCategory = useCallback((p: ProjectInfo, categoryId: string) => {
    setCategoryStore((prev) => assignCategory(p.path, categoryId, prev));
  }, []);

  const handleUnassignCategory = useCallback((p: ProjectInfo) => {
    setCategoryStore((prev) => unassignCategory(p.path, prev));
  }, []);

  const handleAddCategory = useCallback((name: string): Category => {
    let created: Category | null = null;
    setCategoryStore((prev) => {
      const { store, category } = addCustomCategory(name, prev);
      created = category;
      return store;
    });
    // setState 同步调用 updater，addCustomCategory 一定会赋值 created
    return created as unknown as Category;
  }, []);

  const handleRemoveCategory = useCallback((id: string) => {
    setCategoryStore((prev) => removeCustomCategory(id, prev));
  }, []);

  // ---------------- 标签管理 ----------------
  const handleCreateTag = useCallback((name: string): Tag => {
    let created: Tag | null = null;
    setTagStore((prev) => {
      const { store, tag } = createTag(name, prev);
      created = tag;
      return store;
    });
    return created as unknown as Tag;
  }, []);

  const handleDeleteTag = useCallback((id: string) => {
    setTagStore((prev) => deleteTag(id, prev));
  }, []);

  const handleAddTagToProject = useCallback((p: ProjectInfo, tagId: string) => {
    setTagStore((prev) => addTagToProject(p.path, tagId, prev));
  }, []);

  const handleRemoveTagFromProject = useCallback((p: ProjectInfo, tagId: string) => {
    setTagStore((prev) => removeTagFromProject(p.path, tagId, prev));
  }, []);

  // ---------------- 重复项目对比 ----------------
  const handleCompareDuplicates = useCallback((groupId: string) => {
    setCompareGroupId(groupId);
  }, []);

  // 已归档项目路径集合：用于在概览/清理派生时把它们从扫描结果中剔除。
  // 归档保留了 .git，重新扫描或从历史快照进入都会再次出现，需要在此统一拦截。
  const archivedPathSet = useMemo(
    () => new Set(archives.map((a) => a.path)),
    [archives]
  );

  // 扣掉已归档项目后的可见项目列表（视为概览的真实数据源）
  const visibleProjects = useMemo(
    () => projects.filter((p) => !archivedPathSet.has(p.path)),
    [projects, archivedPathSet]
  );

  // 当前对比视图要展示的项目列表
  const compareProjects = useMemo<ProjectInfo[]>(() => {
    if (!compareGroupId) return [];
    return visibleProjects.filter(
      (p) => p.duplicateGroup?.groupId === compareGroupId
    );
  }, [compareGroupId, visibleProjects]);

  // 详情面板要展示的是当前 projects 列表里的最新数据，
  // 防止外部状态变更后面板里还指着旧引用。
  const detailLatest = useMemo<ProjectInfo | null>(() => {
    if (!detailProject) return null;
    return projects.find((p) => p.path === detailProject.path) ?? detailProject;
  }, [detailProject, projects]);

  // 概览页经过筛选后的项目列表
  const filteredProjects = useMemo(
    () => applyFilter(visibleProjects, filter, categoryStore, tagStore),
    [visibleProjects, filter, categoryStore, tagStore]
  );
  const filterActive = isFilterActive(filter);

  // 「清理」按钮的作用范围：筛选有效时仅限定于筛选后的项目，
  // 否则针对全部可见项目（已扣除归档）。在该范围内收集所有 cleanables 路径与总大小。
  const cleanScope = useMemo(() => {
    const targetProjects = filterActive ? filteredProjects : visibleProjects;
    const paths: string[] = [];
    let size = 0;
    for (const p of targetProjects) {
      for (const c of p.cleanables) {
        paths.push(c.path);
        size += c.size;
      }
    }
    return { paths, size, projectCount: targetProjects.length };
  }, [filterActive, filteredProjects, visibleProjects]);

  const selectedSize = useMemo(() => {
    let total = 0;
    // 清理视图中以 cleanupSnapshot 为准，否则用 visibleProjects
    const source = cleanupView && cleanupSnapshot ? cleanupSnapshot : visibleProjects;
    for (const p of source) {
      for (const c of p.cleanables) {
        if (selected.has(c.path)) total += c.size;
      }
    }
    return total;
  }, [visibleProjects, selected, cleanupView, cleanupSnapshot]);

  /** 选中目录所属项目中，source === 'local' 的项目。
   *  这些项目没有远程备份，清理前需要在确认框里加强提醒。
   *  注意：我们清理的只是构建产物目录，不会删项目根，
   *  但仍要告知用户"这个项目只在本地"，让其知情确认。
   */
  const localOnlyProjects = useMemo(() => {
    const list: ProjectInfo[] = [];
    for (const p of projects) {
      if (p.source !== 'local') continue;
      const hit = p.cleanables.some((c) => selected.has(c.path));
      if (hit) list.push(p);
    }
    return list;
  }, [projects, selected]);

  const toggleDir = useCallback((dirPath: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(dirPath)) next.delete(dirPath);
      else next.add(dirPath);
      return next;
    });
  }, []);

  const toggleProject = useCallback((p: ProjectInfo, allOn: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const c of p.cleanables) {
        if (allOn) next.add(c.path);
        else next.delete(c.path);
      }
      return next;
    });
  }, []);

  /** 清理详情页顶部「全选」复选框：一次性对快照内所有 cleanables 设为全选/全取消。 */
  const toggleAllInCleanup = useCallback(
    (allOn: boolean) => {
      const snapshot = cleanupSnapshot;
      if (!snapshot) return;
      setSelected(() => {
        if (!allOn) return new Set();
        const next = new Set<string>();
        for (const p of snapshot) {
          for (const c of p.cleanables) next.add(c.path);
        }
        return next;
      });
    },
    [cleanupSnapshot]
  );

  /** 点击顶部「清理」按钮：直接进入清理列表视图，项目集合冻结为当前 cleanScope 对应的项目，
   *  默认全选，用户可在详情页逐个取消不需要的目录。跳过中间确认弹窗。 */
  const handleCleanFromHeader = useCallback(() => {
    if (cleanScope.paths.length === 0) return;
    const snapshot = filterActive ? filteredProjects : projects;
    setCleanupSnapshot(snapshot.filter((p) => p.cleanables.length > 0));
    setSelected(new Set(cleanScope.paths));
    setCleanupView(true);
  }, [cleanScope.paths, filterActive, filteredProjects, projects]);

  /** 确认框「查看列表」：切到清理详情视图，项目集合冻结为当前 cleanScope 对应的项目，
   *  默认全选，用户可在详情页逐个取消不需要的目录。 */
  const handleViewCleanupList = useCallback(() => {
    if (cleanScope.paths.length === 0) return;
    const snapshot = filterActive ? filteredProjects : projects;
    setCleanupSnapshot(snapshot.filter((p) => p.cleanables.length > 0));
    setSelected(new Set(cleanScope.paths));
    setConfirmOpen(false);
    setCleanupView(true);
  }, [cleanScope.paths, filterActive, filteredProjects, projects]);

  /** 从清理详情视图返回概览：释放快照与选中。 */
  const handleBackToOverview = useCallback(() => {
    setCleanupView(false);
    setCleanupSnapshot(null);
    setSelected(new Set());
  }, []);

  const handleClean = useCallback(async () => {
    if (selected.size === 0) return;
    setCleaning(true);
    // 重置并打开进度弹窗，直到用户点「完成」才关闭
    setCleanProgressItems([]);
    setCleanProgressTotal(selected.size);
    setCleanDone(false);
    setCleanCanceling(false);
    setCleanCanceled(false);
    setCleanProgressOpen(true);
    try {
      const projectRoots = projects.map((p) => p.path);
      const results = await window.devzen.cleanDirs(Array.from(selected), projectRoots);
      setLastResults(results);
      // 重新扫描以刷新状态，同时更新该路径的历史记录
      if (rootDir) {
        const list = await window.devzen.scanProjects(rootDir);
        const ts = Date.now();
        setProjects(list);
        setScannedAt(ts);
        const next = await upsertHistoryEntry({ rootDir, projects: list, scannedAt: ts });
        setHistory(next);
        // 同步刷新清理快照：用最新数据替换旧快照，已清理的目录大小会变为 0 或被移除
        setCleanupSnapshot((prev) => {
          if (!prev) return prev;
          const prevPaths = new Set(prev.map((p) => p.path));
          return list
            .filter((p) => prevPaths.has(p.path))
            .filter((p) => p.cleanables.length > 0);
        });
      }
      setSelected(new Set());
      // 清理完成后停留在当前界面，让用户查看结果
    } finally {
      setCleaning(false);
      setConfirmOpen(false);
      // 标记完成，弹窗切换为汇总视图
      setCleanDone(true);
    }
  }, [selected, rootDir, projects]);

  /** 进度弹窗「完成」：关闭并清空进度状态。 */
  const handleCloseCleanProgress = useCallback(() => {
    setCleanProgressOpen(false);
    setCleanProgressItems([]);
    setCleanProgressTotal(0);
    setCleanDone(false);
    setCleanCanceling(false);
    setCleanCanceled(false);
  }, []);

  /** 请求取消清理：当前目录会先删完，后续目录不再处理。 */
  const handleCancelClean = useCallback(async () => {
    setCleanCanceling(true);
    setCleanCanceled(true);
    try {
      await window.devzen.cancelClean();
    } catch {
      // 取消失败不阻断流程：最多是继续删完剩余目录
    }
  }, []);

  /** 打开系统「完全磁盘访问权限」设置面板（仅 macOS）。 */
  const handleOpenFullDiskAccess = useCallback(() => {
    window.devzen.openFullDiskAccess().catch(() => undefined);
  }, []);

  // 首页点击"换个目录"：仅更新当前 rootDir，
  // 不动历史中其他路径的存档。
  const handlePickRootDir = useCallback(async () => {
    const dir = await window.devzen.pickRootDir();
    if (!dir) return;
    setRootDir(dir);
  }, []);

  // ---------------- 单项状态刷新——避免全量重扫 ----------------
  /**
   * 轻量刷新单个项目的 git dirty 状态。
   * 用户在外部 commit 后不应需要重扫整个目录。详情面板打开时
   * 自动调用，用户也可点刷新按钮手动触发。
   *
   * 状态变化后同步要做两件事：
   *  1. patch 内存中的 projects 数组，主列表的 dirty tag 会随之更新。
   *  2. 同步写回 history，以免下次从历史进入查看时又看到旧状态。scannedAt 不会被刷新，
   *     表示这只是局部修正不是一次重新扫描。
   */
  const handleRefreshDirty = useCallback(
    async (project: ProjectInfo) => {
      try {
        const dirty = await window.devzen.refreshProjectDirty(project.path);
        // 单项项目不是 git 仓库或读取失败时保持原状态，避免闪烁
        if (dirty == null && project.gitDirty == null) return;
        setProjects((prev) => {
          let changed = false;
          const next = prev.map((p) => {
            if (p.path !== project.path) return p;
            if (p.gitDirty === dirty) return p;
            changed = true;
            return { ...p, gitDirty: dirty };
          });
          if (!changed) return prev;
          // 写回 history：仅在当前 rootDir 还能对上号、且 scannedAt 存在时才作数
          if (rootDir && scannedAt != null) {
            void upsertHistoryEntry({
              rootDir,
              projects: next,
              scannedAt
            }).then(setHistory).catch(() => undefined);
          }
          return next;
        });
      } catch {
        // 刷新失败静默重试不仅意义不大，保持原状态给用户看即可
      }
    },
    [rootDir, scannedAt]
  );

  // ---------------- 归档 / 恢复 ----------------
  // 详情面板触发归档：仅打开对话框，实际删除由对话框内部调用
  const handleOpenArchive = useCallback((p: ProjectInfo) => {
    setArchiveTarget(p);
  }, []);

  // 归档成功后：刷新归档列表、关闭对话框、关闭详情面板、
  // 若当前停留在结果页则把该项目从列表中剔除（已被卸载）
  const handleArchived = useCallback(
    async (_freedBytes: number) => {
      const target = archiveTarget;
      setArchiveTarget(null);
      setDetailProject(null);
      try {
        const next = await window.devzen.listArchives();
        setArchives(next);
      } catch {
        // 忽略列表刷新失败：不影响已完成的归档动作
      }
      if (target) {
        setProjects((prev) => prev.filter((p) => p.path !== target.path));
      }
    },
    [archiveTarget]
  );

  // 首页点击"恢复"：调用 restoreProject，结果展示在 RestoreResultDialog
  const handleRestoreArchive = useCallback(async (rec: ArchiveRecord) => {
    setRestoringPath(rec.path);
    try {
      const result = await window.devzen.restoreProject(rec.path);
      setRestoreResult(result);
      // 恢复后刷新归档列表（pathExists 可能变化；恢复成功后通常仍保留在列表）
      try {
        const next = await window.devzen.listArchives();
        setArchives(next);
      } catch {
        // ignore
      }
    } catch (e) {
      setRestoreResult({
        path: rec.path,
        success: false,
        error: (e as Error).message,
        followUpHints: []
      });
    } finally {
      setRestoringPath(null);
    }
  }, []);

  // 首页"忘记"：仅从索引移除，不动本地文件
  const handleForgetArchive = useCallback(
    async (path: string) => {
      const ok = window.confirm(t.forgetConfirm);
      if (!ok) return;
      try {
        await window.devzen.forgetArchive(path);
        const next = await window.devzen.listArchives();
        setArchives(next);
      } catch {
        // ignore
      }
    },
    [t.forgetConfirm]
  );

  // ---------------- 冷备包 handler ----------------
  /** 完全归档：打 bundle → 二次校验 sha256 → 删除原项目目录（事务化，三步任一失败均不动原目录）。 */
  const handleBundleAndRemove = useCallback(
    async (rec: ArchiveRecord) => {
      if (!settings.backupDir) {
        alert(t.bundleBtnDisabledNoBackupDir);
        return;
      }
      const ok = window.confirm(t.bundleAndRemoveConfirm);
      if (!ok) return;
      setBundlingPath(rec.path);
      setBundlePhase('bundle');
      setBundleProgress({
        id: rec.path,
        phase: 'bundle',
        bytesProcessed: 0,
        bytesTotal: 0
      });
      try {
        const result = await window.devzen.bundleAndRemove(rec.path);
        if (!result.success) {
          alert(t.bundleAndRemoveFailed.replace('{err}', result.error ?? ''));
        } else {
          // 删目录后 archives 的 pathExists 会变 false，bundles 多一条；二者都要刷新
          const [a, b] = await Promise.all([
            window.devzen.listArchives(),
            window.devzen.listBundles()
          ]);
          setArchives(a);
          setBundles(b);
        }
      } catch (e) {
        alert(t.bundleAndRemoveFailed.replace('{err}', (e as Error).message));
      } finally {
        setBundlingPath(null);
        setBundleProgress(null);
      }
    },
    [
      settings.backupDir,
      t.bundleBtnDisabledNoBackupDir,
      t.bundleAndRemoveConfirm,
      t.bundleAndRemoveFailed
    ]
  );

  /** 打开从冷备包恢复的对话框 */
  const handleOpenRestoreBundle = useCallback((b: BundleRecord) => {
    setRestoreBundleTarget(b);
  }, []);

  /** 对话框点「开始恢复」 */
  const handleConfirmRestoreBundle = useCallback(
    async (targetDir: string) => {
      if (!restoreBundleTarget) return;
      const bundle = restoreBundleTarget;
      setRestoreBundleBusy(true);
      setBundlePhase('restore');
      setBundleProgress({
        id: bundle.id,
        phase: 'restore',
        bytesProcessed: 0,
        bytesTotal: bundle.sizeBytes
      });
      try {
        const result = await window.devzen.restoreBundle(bundle.id, targetDir);
        setRestoreBundleTarget(null);
        if (!result.success) {
          alert(t.restoreBundleFailed.replace('{err}', result.error ?? ''));
        } else {
          // 恢复后同时刷新 archives 与 bundles
          const [a, b2] = await Promise.all([
            window.devzen.listArchives(),
            window.devzen.listBundles()
          ]);
          setArchives(a);
          setBundles(b2);
          // 以复用现有 RestoreResultDialog 呈现后续建议
          setRestoreResult({
            path: result.path ?? targetDir,
            success: true,
            followUpHints: result.followUpHints
          });
        }
      } catch (e) {
        alert(t.restoreBundleFailed.replace('{err}', (e as Error).message));
      } finally {
        setRestoreBundleBusy(false);
        setBundleProgress(null);
      }
    },
    [restoreBundleTarget, t.restoreBundleFailed]
  );

  /** 删除冷备包 */
  const handleDeleteBundle = useCallback(
    async (b: BundleRecord) => {
      const fileName = b.bundlePath.split(/[\\/]/).pop() ?? b.name;
      const ok = window.confirm(
        t.bundleDeleteConfirm.replace('{name}', fileName)
      );
      if (!ok) return;
      try {
        await window.devzen.deleteBundle(b.id);
        const next = await window.devzen.listBundles();
        setBundles(next);
      } catch (e) {
        alert((e as Error).message);
      }
    },
    [t.bundleDeleteConfirm]
  );

  /** 校验冷备包完整性 */
  const handleVerifyBundle = useCallback(
    async (b: BundleRecord) => {
      try {
        const result = await window.devzen.verifyBundle(b.id);
        if (result.ok) {
          alert(t.bundleVerifyOk);
        } else {
          alert(t.bundleVerifyFail.replace('{err}', result.error ?? ''));
        }
      } catch (e) {
        alert(t.bundleVerifyFail.replace('{err}', (e as Error).message));
      }
    },
    [t.bundleVerifyOk, t.bundleVerifyFail]
  );

  /**
   * 把不在当前备份目录内的冷备包迁入该目录（目录由主进程从 settings 读取）。每条记录在主进程
   * 独立事务；这里负责进度状态的建立与清空、结果摘要与列表刷新。
   * 进度契约：主进程没有「结束」事件，所有路径都必须显式清空。
   */
  const handleMigrateBundles = useCallback(
    async () => {
      setBundleProgress({
        id: 'migrate',
        phase: 'migrate',
        bytesProcessed: 0,
        bytesTotal: 0
      });
      try {
        const r = await window.devzen.migrateBundles();
        // 先收进度框再弹摘要：alert 是阻塞的，不能让进度框压在下面等着
        setBundleProgress(null);
        setBundles(await window.devzen.listBundles());
        const lines = [
          t.bundleSettingsMigrateDone
            .replace('{moved}', String(r.moved))
            .replace('{repointed}', String(r.repointed))
            .replace('{skipped}', String(r.skipped))
        ];
        for (const f of r.failed) {
          lines.push(
            t.bundleSettingsMigrateFailedItem.replace('{name}', f.name).replace('{err}', f.error)
          );
        }
        alert(lines.join('\n'));
      } catch (e) {
        setBundleProgress(null);
        alert(t.bundleSettingsMigrateFailed.replace('{err}', ipcErrorMessage(e)));
      }
    },
    [
      t.bundleSettingsMigrateDone,
      t.bundleSettingsMigrateFailedItem,
      t.bundleSettingsMigrateFailed
    ]
  );

  /**
   * 切换备份目录：有冷备包不在新目录内时询问是否一并搬移。
   * 先改配置再迁移：迁移中途失败时每条记录仍指向各自真实位置，不会出现「文件在新目录、配置指旧目录」。
   */
  const handleChangeBackupDir = useCallback(
    async (dir: string) => {
      const outside = bundles.filter((b) => !isPathInside(b.bundlePath, dir));
      let doMigrate = false;
      if (outside.length > 0) {
        const size = outside.reduce((sum, b) => sum + b.sizeBytes, 0);
        doMigrate = window.confirm(
          t.bundleSettingsMigrateConfirm
            .replace('{count}', String(outside.length))
            .replace('{size}', formatBytes(size))
        );
      }
      const next = await window.devzen.setBackupDir(dir);
      setSettings(next);
      if (doMigrate) await handleMigrateBundles();
      return next;
    },
    [bundles, t.bundleSettingsMigrateConfirm, handleMigrateBundles]
  );

  // ---------------- 冷区腾挪 handler ----------------
  /** 权限类错误（EPERM / EACCES）在 macOS 上附带「完全磁盘访问」引导，其余直接 alert */
  const alertWithPermHint = useCallback(
    (message: string, errorCode?: string) => {
      if (window.devzen.platform === 'darwin' && (errorCode === 'EPERM' || errorCode === 'EACCES')) {
        const open = window.confirm(`${message}\n\n${t.cleanPermHintMac}\n${t.cleanPermOpenSettings}?`);
        if (open) window.devzen.openFullDiskAccess().catch(() => undefined);
        return;
      }
      window.alert(message);
    },
    [t.cleanPermHintMac, t.cleanPermOpenSettings]
  );

  const handleOpenColdStorage = useCallback(() => setView('cold'), []);
  const handleBackFromColdStorage = useCallback(() => setView('home'), []);

  /** 打开腾挪对话框（预设入口），带入预设路径 */
  const handleOpenRelocate = useCallback((preset: RelocationPreset) => {
    setRelocateTarget({
      path: preset.path,
      presetId: preset.id,
      irreplaceable: preset.irreplaceable
    });
  }, []);

  /**
   * 自选目录腾挪：先弹系统选择框，选中后再打开腾挪对话框。
   * 选中的目录恰好是某个预设时按预设处理，「搬走后的影响」说明和强制确认不会因为换了个入口就丢。
   */
  const handlePickRelocateDir = useCallback(async () => {
    try {
      const dir = await window.devzen.pickDir(t.relocateDialogTitle);
      if (!dir) return;
      const trimSlash = (p: string) => p.replace(/\/+$/, '');
      const preset = relocationPresets.find((p) => trimSlash(p.path) === trimSlash(dir));
      setRelocateTarget({
        path: dir,
        presetId: preset?.id ?? null,
        irreplaceable: preset?.irreplaceable ?? false
      });
    } catch {
      // 选择框打不开时按取消处理，不打断当前页面
    }
  }, [t, relocationPresets]);

  /** 腾挪成功：关对话框、刷新列表；删源未完成时给警告 + 权限引导 */
  const handleRelocateDone = useCallback(
    async (result: RelocateResult) => {
      setRelocateTarget(null);
      if (result.warning) {
        // link 形态建链失败的善后入口是「恢复」，与删源失败的「重试删除」不同
        const template = result.warningKind === 'link-failed' ? t.relocateDoneLinkWarning : t.relocateDoneWarning;
        alertWithPermHint(template.replace('{err}', result.warning), result.errorCode);
      }
      await refreshRelocations();
    },
    [alertWithPermHint, refreshRelocations, t.relocateDoneLinkWarning, t.relocateDoneWarning]
  );

  /** 打开从冷区恢复的对话框 */
  const handleOpenRestoreRelocation = useCallback((record: RelocationRecord) => {
    setRestoreRelocationTarget(record);
  }, []);

  /** 对话框点「开始恢复」：关对话框 → 进度 → 结果 alert → 刷新列表 */
  const handleConfirmRestoreRelocation = useCallback(
    async (targetDir: string, keepCopy: boolean) => {
      if (!restoreRelocationTarget) return;
      const record = restoreRelocationTarget;
      setRestoreRelocationTarget(null);
      setRelocationBusyId(record.id);
      setRelocationPhase('restore');
      setRelocationProgress({ id: record.id, phase: 'verify', bytesProcessed: 0, bytesTotal: record.sizeBytes });
      try {
        const result = await window.devzen.restoreRelocation(record.id, targetDir, keepCopy, prefs.lang);
        if (!result.success) {
          alertWithPermHint(t.restoreRelocationFailed.replace('{err}', result.error ?? ''), result.errorCode);
        } else {
          const msg = (result.keptCopy ? t.restoreRelocationSuccessKept : t.restoreRelocationSuccess)
            .replace('{path}', result.path ?? targetDir);
          alertWithPermHint(result.warning ? `${msg}\n${result.warning}` : msg, result.errorCode);
        }
      } catch (e) {
        alert(t.restoreRelocationFailed.replace('{err}', ipcErrorMessage(e)));
      } finally {
        setRelocationBusyId(null);
        setRelocationProgress(null);
        await refreshRelocations();
      }
    },
    [
      restoreRelocationTarget,
      alertWithPermHint,
      refreshRelocations,
      prefs.lang,
      t.restoreRelocationFailed,
      t.restoreRelocationSuccess,
      t.restoreRelocationSuccessKept
    ]
  );

  /** 校验冷区副本完整性 */
  const handleVerifyRelocation = useCallback(
    async (record: RelocationRecord) => {
      setRelocationBusyId(record.id);
      try {
        const result = await window.devzen.verifyRelocation(record.id, prefs.lang);
        alert(result.ok ? t.coldVerifyOk : t.coldVerifyFail.replace('{err}', result.error ?? ''));
      } catch (e) {
        alert(t.coldVerifyFail.replace('{err}', ipcErrorMessage(e)));
      } finally {
        setRelocationBusyId(null);
      }
    },
    [prefs.lang, t.coldVerifyOk, t.coldVerifyFail]
  );

  /** 删除冷区副本：主进程会在「副本是唯一一份数据」时拒绝，此时二次确认后强制删除 */
  const handleDeleteRelocationCopy = useCallback(
    async (record: RelocationRecord) => {
      // link 形态（外置运行）：删副本会连带摘掉原位软链接，确认框里要说清楚
      const linkNote = record.storageMode === 'link' ? `\n${t.coldDeleteCopyLinkNote}` : '';
      const ok = window.confirm(t.coldDeleteCopyConfirm.replace('{name}', record.name) + linkNote);
      if (!ok) return;
      setRelocationBusyId(record.id);
      try {
        try {
          await window.devzen.deleteRelocationCopy(record.id, false, prefs.lang);
        } catch (e) {
          const msg = ipcErrorMessage(e);
          const force = window.confirm(
            `${msg}\n\n${t.coldDeleteCopyForceConfirm.replace('{name}', record.name)}${linkNote}`
          );
          if (!force) return;
          await window.devzen.deleteRelocationCopy(record.id, true, prefs.lang);
        }
        await refreshRelocations();
      } catch (e) {
        alert(t.coldDeleteCopyFailed.replace('{err}', ipcErrorMessage(e)));
      } finally {
        setRelocationBusyId(null);
      }
    },
    [
      refreshRelocations,
      prefs.lang,
      t.coldDeleteCopyConfirm,
      t.coldDeleteCopyForceConfirm,
      t.coldDeleteCopyFailed,
      t.coldDeleteCopyLinkNote
    ]
  );

  /** 重试删除原目录（腾挪时删源失败的补救） */
  const handleRetryRelocationRemove = useCallback(
    async (record: RelocationRecord) => {
      const ok = window.confirm(t.coldRetryRemoveConfirm);
      if (!ok) return;
      setRelocationBusyId(record.id);
      try {
        const result = await window.devzen.retryRelocationRemove(record.id, prefs.lang);
        if (result.ok) {
          alert(t.coldRetryRemoveOk);
        } else {
          alertWithPermHint(
            t.coldRetryRemoveFailed.replace('{err}', result.error ?? ''),
            result.errorCode
          );
        }
      } catch (e) {
        alert(t.coldRetryRemoveFailed.replace('{err}', ipcErrorMessage(e)));
      } finally {
        setRelocationBusyId(null);
        await refreshRelocations();
      }
    },
    [
      alertWithPermHint,
      refreshRelocations,
      prefs.lang,
      t.coldRetryRemoveConfirm,
      t.coldRetryRemoveOk,
      t.coldRetryRemoveFailed
    ]
  );

  /** 仅移除记录，不动任何文件 */
  const handleForgetRelocation = useCallback(
    async (record: RelocationRecord) => {
      const ok = window.confirm(t.coldForgetConfirm);
      if (!ok) return;
      try {
        await window.devzen.forgetRelocation(record.id);
      } catch {
        // ignore
      }
      await refreshRelocations();
    },
    [refreshRelocations, t.coldForgetConfirm]
  );

  // 进入首页 / 归档页 / 冷区页时重拉 settings，以便备份目录、冷区目录变更后各页面能提交按钮
  useEffect(() => {
    if (view === 'home' || view === 'archives' || view === 'cold') {
      window.devzen.getSettings().then(setSettings).catch(() => undefined);
    }
  }, [view]);

  // 进入冷区页时刷新清单、卷状态与预设
  useEffect(() => {
    if (view === 'cold') refreshRelocations();
  }, [view, refreshRelocations]);

  return (
    <div
      className={`app app-${view === 'settings' || view === 'archives' || view === 'cold' ? 'home' : view}`}
    >
      {view === 'home' && (
        <HomeScreen
          rootDir={rootDir}
          history={history}
          archives={archives}
          t={t}
          onPickDir={handlePickRootDir}
          onScan={handleScan}
          onViewEntry={handleViewEntry}
          onRescanEntry={handleRescanEntry}
          onRemoveEntry={handleRemoveEntry}
          onOpenSettings={handleOpenSettings}
          onOpenArchives={handleOpenArchives}
          relocationCount={relocations.length}
          onOpenColdStorage={handleOpenColdStorage}
        />
      )}

      {view === 'cold' && (
        <ColdStorageScreen
          info={coldInfo}
          records={relocations}
          presets={relocationPresets}
          busyId={relocationBusyId}
          t={t}
          onBack={handleBackFromColdStorage}
          onRefresh={refreshRelocations}
          onOpenSettings={handleOpenSettings}
          onRelocate={handleOpenRelocate}
          onPickCustomDir={handlePickRelocateDir}
          onRestore={handleOpenRestoreRelocation}
          onVerify={handleVerifyRelocation}
          onDeleteCopy={handleDeleteRelocationCopy}
          onRetryRemove={handleRetryRelocationRemove}
          onForget={handleForgetRelocation}
          onReveal={(p) => window.devzen.revealInFinder(p)}
        />
      )}

      {view === 'archives' && (
        <ArchivesScreen
          archives={archives}
          bundles={bundles}
          bundlingPath={bundlingPath}
          hasBackupDir={Boolean(settings.backupDir)}
          categoryStore={categoryStore}
          tagStore={tagStore}
          viewMode={viewMode}
          t={t}
          restoringPath={restoringPath}
          onBack={handleBackFromArchives}
          onViewModeChange={handleViewModeChange}
          onRestore={handleRestoreArchive}
          onForget={handleForgetArchive}
          onReveal={(p) => window.devzen.revealInFinder(p)}
          onBundleAndRemove={handleBundleAndRemove}
          onRestoreBundle={handleOpenRestoreBundle}
          onDeleteBundle={handleDeleteBundle}
          onVerifyBundle={handleVerifyBundle}
        />
      )}

      {view === 'settings' && (
        <SettingsScreen
          theme={prefs.theme}
          lang={prefs.lang}
          t={t}
          bundles={bundles}
          onThemeChange={handleThemeChange}
          onLangChange={handleLangChange}
          onBack={handleBackFromSettings}
          onChangeBackupDir={handleChangeBackupDir}
          onMigrateBundles={handleMigrateBundles}
        />
      )}

      {view === 'scanning' && <ScanScreen progress={progress} t={t} />}

      {view === 'results' && (
        <>
          <ResultsHeader
            rootDir={rootDir}
            cleaning={cleaning}
            scannedAt={scannedAt}
            viewMode={viewMode}
            cleanDisabled={cleanScope.paths.length === 0}
            cleanTitle={
              cleanScope.paths.length === 0
                ? t.cleanBtnTitleEmpty
                : filterActive
                ? t.cleanBtnTitleFiltered
                : t.cleanBtnTitleAll
            }
            t={t}
            onViewModeChange={handleViewModeChange}
            onBackHome={handleBackHome}
            onBackToOverview={cleanupView ? handleBackToOverview : undefined}
            onRescan={handleScan}
            onClean={cleanupView ? undefined : handleCleanFromHeader}
          />

          <main className="main">
            {cleanupView && cleanupSnapshot ? (
              <CleanupList
                projects={cleanupSnapshot}
                selected={selected}
                t={t}
                onToggleDir={toggleDir}
                onToggleProject={toggleProject}
                onToggleAll={toggleAllInCleanup}
                onReveal={(p) => window.devzen.revealInFinder(p)}
              />
            ) : (
              <>
                <FilterBar
                  projects={visibleProjects}
                  filter={filter}
                  categoryStore={categoryStore}
                  tagStore={tagStore}
                  t={t}
                  onChange={setFilter}
                />
                {filterActive && filteredProjects.length === 0 ? (
                  <div className="overview-empty muted">{t.filterNoResults}</div>
                ) : (
                  <OverviewList
                    projects={filteredProjects}
                    categoryStore={categoryStore}
                    tagStore={tagStore}
                    viewMode={viewMode}
                    t={t}
                    onReveal={(p: string) => window.devzen.revealInFinder(p)}
                    onSelectProject={(p: ProjectInfo) => setDetailProject(p)}
                    onCompareDuplicates={handleCompareDuplicates}
                    onOpenWithEditor={handleOpenWithEditor}
                  />
                )}
              </>
            )}
          </main>

          {cleanupView && cleanupSnapshot && (
            <ActionBar
              projectCount={cleanupSnapshot.length}
              totalCleanable={cleanupSnapshot.reduce((s, p) => s + p.cleanableSize, 0)}
              selectedCount={selected.size}
              selectedSize={selectedSize}
              cleaning={cleaning}
              lastResults={lastResults}
              t={t}
              onCleanClick={() => setConfirmOpen(true)}
              onClearSelection={() => setSelected(new Set())}
            />
          )}
        </>
      )}

      <ProjectDetailPanel
        project={detailLatest}
        categoryStore={categoryStore}
        tagStore={tagStore}
        t={t}
        onClose={() => setDetailProject(null)}
        onAssignCategory={handleAssignCategory}
        onUnassignCategory={handleUnassignCategory}
        onAddCategory={handleAddCategory}
        onRemoveCategory={handleRemoveCategory}
        onAddTagToProject={handleAddTagToProject}
        onRemoveTagFromProject={handleRemoveTagFromProject}
        onCreateTag={handleCreateTag}
        onDeleteTag={handleDeleteTag}
        onReveal={(p) => window.devzen.revealInFinder(p)}
        onArchive={handleOpenArchive}
        onRefreshDirty={handleRefreshDirty}
        onOpenWithEditor={handleOpenWithEditor}
        onOpenWithTerminal={handleOpenWithTerminal}
      />

      {confirmOpen && (
        <ConfirmDialog
          title={t.confirmTitle}
          message={
            <>
              <p>
                {t.confirmDeleteCount} <strong>{selected.size}</strong> {t.confirmDirsEstimate}{' '}
                <strong>{formatBytes(selectedSize)}</strong>。
                <br />
                <span className="muted">
                  {t.confirmSafeNote}
                </span>
              </p>
              {localOnlyProjects.length > 0 && (
                <div className="warn-block">
                  <strong>{t.confirmLocalWarn}</strong>
                  <ul style={{ maxHeight: 160, overflowY: 'auto' }}>
                    {localOnlyProjects.map((p) => (
                      <li key={p.path}>{p.name}</li>
                    ))}
                  </ul>
                  <span className="muted">
                    {t.confirmLocalNote}
                  </span>
                </div>
              )}
            </>
          }
          confirmText={cleaning ? t.cleaning : t.confirmBtn}
          cancelText={t.cancel}
          secondaryText={cleanupView ? undefined : t.confirmViewList}
          onSecondary={cleanupView ? undefined : handleViewCleanupList}
          confirmDisabled={cleaning}
          onConfirm={handleClean}
          onCancel={() => setConfirmOpen(false)}
        />
      )}

      {archiveTarget && (
        <ArchiveDialog
          project={archiveTarget}
          t={t}
          onClose={() => setArchiveTarget(null)}
          onArchived={handleArchived}
        />
      )}

      {restoreResult && (
        <RestoreResultDialog
          result={restoreResult}
          t={t}
          onClose={() => setRestoreResult(null)}
          onReveal={(p) => window.devzen.revealInFinder(p)}
        />
      )}

      {compareGroupId && compareProjects.length >= 2 && (
        <DuplicateCompare
          projects={compareProjects}
          t={t}
          onClose={() => setCompareGroupId(null)}
          onReveal={(p) => window.devzen.revealInFinder(p)}
          onArchive={(p) => {
            setCompareGroupId(null);
            handleOpenArchive(p);
          }}
        />
      )}

      {cleanProgressOpen && (
        <CleanProgressDialog
          items={cleanProgressItems}
          total={cleanProgressTotal}
          done={cleanDone}
          canceled={cleanCanceled}
          canceling={cleanCanceling}
          platform={window.devzen.platform}
          t={t}
          onClose={handleCloseCleanProgress}
          onCancel={handleCancelClean}
          onOpenFullDiskAccess={handleOpenFullDiskAccess}
        />
      )}

      {restoreBundleTarget && (
        <RestoreBundleDialog
          bundle={restoreBundleTarget}
          busy={restoreBundleBusy}
          t={t}
          onCancel={() => setRestoreBundleTarget(null)}
          onConfirm={handleConfirmRestoreBundle}
        />
      )}

      {relocateTarget && (
        <RelocateDialog
          initialPath={relocateTarget.path}
          presetId={relocateTarget.presetId}
          irreplaceable={relocateTarget.irreplaceable}
          hasColdDir={Boolean(settings.coldStorageDir)}
          t={t}
          onClose={() => setRelocateTarget(null)}
          onOpenSettings={() => {
            setRelocateTarget(null);
            setView('settings');
          }}
          onDone={handleRelocateDone}
          onSettled={() => setRelocationProgress(null)}
        />
      )}

      {restoreRelocationTarget && (
        <RestoreRelocationDialog
          record={restoreRelocationTarget}
          t={t}
          onCancel={() => setRestoreRelocationTarget(null)}
          onConfirm={handleConfirmRestoreRelocation}
        />
      )}

      {/* 进度框放在所有对话框之后，保证叠在最上层 */}
      <BundleProgressDialog progress={bundleProgress} phase={bundlePhase} t={t} />
      <RelocationProgressDialog progress={relocationProgress} mode={relocationPhase} t={t} />
    </div>
  );
}

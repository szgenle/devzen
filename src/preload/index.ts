import { contextBridge, ipcRenderer } from 'electron';
import { IpcChannels } from '@shared/ipc-channels.js';
import type {
  AppSettings,
  ArchiveRecord,
  ArchiveResult,
  BundleProgress,
  BundleRecord,
  BundleResult,
  CleanProgress,
  CleanResult,
  ColdStorageInfo,
  DevZenAPI,
  HistoryEntry,
  MigrateBundlesResult,
  ProjectDetail,
  ProjectDirtyInfo,
  ProjectInfo,
  RelocateResult,
  RelocationPreflightResult,
  RelocationPreset,
  RelocationProgress,
  RelocationRecord,
  RelocationStorageMode,
  RestoreBundleResult,
  RestoreRelocationResult,
  RestoreResult,
  ScanProgress
} from '@shared/types';

const api: DevZenAPI = {
  platform: process.platform as DevZenAPI['platform'],

  getDefaultRootDir: () =>
    ipcRenderer.invoke(IpcChannels.GetDefaultRootDir) as Promise<string>,

  pickRootDir: () => ipcRenderer.invoke(IpcChannels.PickRootDir) as Promise<string | null>,

  scanProjects: (rootDir: string) =>
    ipcRenderer.invoke(IpcChannels.ScanProjects, rootDir) as Promise<ProjectInfo[]>,

  onScanProgress: (cb: (p: ScanProgress) => void) => {
    const listener = (_e: unknown, payload: ScanProgress) => cb(payload);
    ipcRenderer.on(IpcChannels.ScanProgress, listener);
    return () => {
      ipcRenderer.removeListener(IpcChannels.ScanProgress, listener);
    };
  },

  cleanDirs: (paths: string[], projectRoots: string[]) =>
    ipcRenderer.invoke(IpcChannels.CleanDirs, paths, projectRoots) as Promise<CleanResult[]>,

  cancelClean: () => ipcRenderer.invoke(IpcChannels.CleanCancel) as Promise<void>,

  onCleanProgress: (cb: (p: CleanProgress) => void) => {
    const listener = (_e: unknown, payload: CleanProgress) => cb(payload);
    ipcRenderer.on(IpcChannels.CleanProgress, listener);
    return () => {
      ipcRenderer.removeListener(IpcChannels.CleanProgress, listener);
    };
  },

  revealInFinder: (target: string) =>
    ipcRenderer.invoke(IpcChannels.RevealInFinder, target) as Promise<void>,

  checkProjectDirty: (target: string) =>
    ipcRenderer.invoke(IpcChannels.CheckProjectDirty, target) as Promise<ProjectDirtyInfo>,

  archiveProject: (target: string, force: boolean) =>
    ipcRenderer.invoke(IpcChannels.ArchiveProject, target, force) as Promise<ArchiveResult>,

  listArchives: () =>
    ipcRenderer.invoke(IpcChannels.ListArchives) as Promise<ArchiveRecord[]>,

  restoreProject: (target: string) =>
    ipcRenderer.invoke(IpcChannels.RestoreProject, target) as Promise<RestoreResult>,

  forgetArchive: (target: string) =>
    ipcRenderer.invoke(IpcChannels.ForgetArchive, target) as Promise<void>,

  getProjectDetail: (target: string) =>
    ipcRenderer.invoke(IpcChannels.GetProjectDetail, target) as Promise<ProjectDetail>,

  refreshProjectDirty: (target: string) =>
    ipcRenderer.invoke(IpcChannels.RefreshProjectDirty, target) as Promise<boolean | null>,

  openWithEditor: (target: string, editor: string) =>
    ipcRenderer.invoke(IpcChannels.OpenWithEditor, target, editor) as Promise<void>,

  openWithTerminal: (target: string, terminal: string) =>
    ipcRenderer.invoke(IpcChannels.OpenWithTerminal, target, terminal) as Promise<void>,

  listHistory: () =>
    ipcRenderer.invoke(IpcChannels.ListHistory) as Promise<HistoryEntry[]>,

  upsertHistory: (entry: HistoryEntry) =>
    ipcRenderer.invoke(IpcChannels.UpsertHistory, entry) as Promise<HistoryEntry[]>,

  removeHistory: (rootDir: string) =>
    ipcRenderer.invoke(IpcChannels.RemoveHistory, rootDir) as Promise<HistoryEntry[]>,

  bulkMergeHistory: (entries: HistoryEntry[]) =>
    ipcRenderer.invoke(IpcChannels.BulkMergeHistory, entries) as Promise<HistoryEntry[]>,

  // ---------------- 冷备包（bundle） ----------------
  getSettings: () =>
    ipcRenderer.invoke(IpcChannels.GetSettings) as Promise<AppSettings>,

  setBackupDir: (dir: string) =>
    ipcRenderer.invoke(IpcChannels.SetBackupDir, dir) as Promise<AppSettings>,

  pickBackupDir: () =>
    ipcRenderer.invoke(IpcChannels.PickBackupDir) as Promise<string | null>,

  pickDir: (title: string) =>
    ipcRenderer.invoke(IpcChannels.PickDir, title) as Promise<string | null>,

  bundleArchive: (archivePath: string) =>
    ipcRenderer.invoke(IpcChannels.BundleArchive, archivePath) as Promise<BundleResult>,

  bundleAndRemove: (archivePath: string) =>
    ipcRenderer.invoke(IpcChannels.BundleAndRemove, archivePath) as Promise<BundleResult>,

  listBundles: () =>
    ipcRenderer.invoke(IpcChannels.ListBundles) as Promise<BundleRecord[]>,

  verifyBundle: (bundleId: string) =>
    ipcRenderer.invoke(IpcChannels.VerifyBundle, bundleId) as Promise<{ ok: boolean; error?: string }>,

  restoreBundle: (bundleId: string, targetDir: string) =>
    ipcRenderer.invoke(IpcChannels.RestoreBundle, bundleId, targetDir) as Promise<RestoreBundleResult>,

  deleteBundle: (bundleId: string) =>
    ipcRenderer.invoke(IpcChannels.DeleteBundle, bundleId) as Promise<void>,

  migrateBundles: (targetDir: string) =>
    ipcRenderer.invoke(IpcChannels.MigrateBundles, targetDir) as Promise<MigrateBundlesResult>,

  onBundleProgress: (cb: (p: BundleProgress) => void) => {
    const listener = (_e: unknown, payload: BundleProgress) => cb(payload);
    ipcRenderer.on(IpcChannels.BundleProgress, listener);
    return () => {
      ipcRenderer.removeListener(IpcChannels.BundleProgress, listener);
    };
  },

  // ---------------- 冷区腾挪（relocation） ----------------
  getColdStorageInfo: () =>
    ipcRenderer.invoke(IpcChannels.GetColdStorageInfo) as Promise<ColdStorageInfo>,

  setColdStorageDir: (dir: string) =>
    ipcRenderer.invoke(IpcChannels.SetColdStorageDir, dir) as Promise<{
      settings: AppSettings;
      remapped: number;
    }>,

  pickColdStorageDir: () =>
    ipcRenderer.invoke(IpcChannels.PickColdStorageDir) as Promise<string | null>,

  listRelocationPresets: () =>
    ipcRenderer.invoke(IpcChannels.ListRelocationPresets) as Promise<RelocationPreset[]>,

  relocationPreflight: (sourcePath: string, storageMode: RelocationStorageMode) =>
    ipcRenderer.invoke(
      IpcChannels.RelocationPreflight,
      sourcePath,
      storageMode
    ) as Promise<RelocationPreflightResult>,

  relocate: (sourcePath: string, storageMode: RelocationStorageMode, presetId: string | null) =>
    ipcRenderer.invoke(
      IpcChannels.Relocate,
      sourcePath,
      storageMode,
      presetId
    ) as Promise<RelocateResult>,

  listRelocations: () =>
    ipcRenderer.invoke(IpcChannels.ListRelocations) as Promise<RelocationRecord[]>,

  restoreRelocation: (id: string, targetDir: string, keepCopy: boolean) =>
    ipcRenderer.invoke(
      IpcChannels.RestoreRelocation,
      id,
      targetDir,
      keepCopy
    ) as Promise<RestoreRelocationResult>,

  verifyRelocation: (id: string) =>
    ipcRenderer.invoke(IpcChannels.VerifyRelocation, id) as Promise<{ ok: boolean; error?: string }>,

  deleteRelocationCopy: (id: string, force: boolean) =>
    ipcRenderer.invoke(IpcChannels.DeleteRelocationCopy, id, force) as Promise<void>,

  retryRelocationRemove: (id: string) =>
    ipcRenderer.invoke(IpcChannels.RetryRelocationRemove, id) as Promise<{
      ok: boolean;
      error?: string;
      errorCode?: string;
    }>,

  forgetRelocation: (id: string) =>
    ipcRenderer.invoke(IpcChannels.ForgetRelocation, id) as Promise<void>,

  onRelocationProgress: (cb: (p: RelocationProgress) => void) => {
    const listener = (_e: unknown, payload: RelocationProgress) => cb(payload);
    ipcRenderer.on(IpcChannels.RelocationProgress, listener);
    return () => {
      ipcRenderer.removeListener(IpcChannels.RelocationProgress, listener);
    };
  },

  openHelp: () => ipcRenderer.invoke(IpcChannels.OpenHelp) as Promise<void>,

  openFullDiskAccess: () =>
    ipcRenderer.invoke(IpcChannels.OpenFullDiskAccess) as Promise<void>
};

contextBridge.exposeInMainWorld('devzen', api);

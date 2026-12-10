import { useEffect, useState } from 'react';
import type { AppSettings, BundleRecord } from '@shared/types';
import type { ThemeMode, Lang } from '../utils/preferences';
import type { Messages } from '../utils/i18n';
import { ipcErrorMessage, isPathInside } from '../utils/format';

interface Props {
  theme: ThemeMode;
  lang: Lang;
  t: Messages;
  /** 当前冷备包列表：用于统计「不在备份目录内」的旧包，决定是否显示迁移入口 */
  bundles: BundleRecord[];
  onThemeChange: (mode: ThemeMode) => void;
  onLangChange: (lang: Lang) => void;
  onBack: () => void;
  /** 切换备份目录（App 负责询问是否搬移旧包、推进度与刷新列表），返回更新后的 settings */
  onChangeBackupDir: (dir: string) => Promise<AppSettings>;
  /** 把不在当前备份目录内的冷备包迁入指定目录（进度、摘要与列表刷新都由 App 负责） */
  onMigrateBundles: (dir: string) => Promise<void>;
}

/**
 * 首选项页面。
 * 当前提供主题、语言、冷备包备份目录、冷区目录四项设置。
 *
 * 两个目录字段独立从主进程 settings.json 加载与持久化，与主题/语言（localStorage）解耦。
 * 切换备份目录时若有旧包不在新目录内，由 App 询问是否一并搬移；此处另给一个常驻的迁移入口。
 */
export function SettingsScreen({
  theme,
  lang,
  t,
  bundles,
  onThemeChange,
  onLangChange,
  onBack,
  onChangeBackupDir,
  onMigrateBundles
}: Props) {
  const [backupDir, setBackupDir] = useState<string | null>(null);
  // 正在把旧冷备包迁入当前目录：期间禁用目录相关按钮
  const [migrating, setMigrating] = useState(false);
  // 冷区目录及其可达性（外接盘未连接时提示但不阻止保存）
  const [coldDir, setColdDir] = useState<string | null>(null);
  const [coldReachable, setColdReachable] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    window.devzen
      .getSettings()
      .then((s) => {
        if (!cancelled) {
          setBackupDir(s.backupDir);
          setColdDir(s.coldStorageDir);
        }
        return s.coldStorageDir ? window.devzen.getColdStorageInfo() : null;
      })
      .then((info) => {
        if (!cancelled) setColdReachable(info ? info.reachable : null);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const pickBackupDir = async () => {
    const dir = await window.devzen.pickBackupDir();
    if (!dir) return;
    try {
      const next = await onChangeBackupDir(dir);
      setBackupDir(next.backupDir);
    } catch (e) {
      alert(ipcErrorMessage(e));
    }
  };

  /** 把之前留在旧目录（或上次迁移失败）的冷备包迁入当前目录 */
  const migrateOld = async () => {
    if (!backupDir) return;
    setMigrating(true);
    try {
      await onMigrateBundles(backupDir);
    } catch (e) {
      alert(ipcErrorMessage(e));
    } finally {
      setMigrating(false);
    }
  };

  // 不在当前备份目录内的旧包（含文件已不存在的）：它们仍可用，但可以一键迁入
  const outsideCount = backupDir
    ? bundles.filter((b) => !isPathInside(b.bundlePath, backupDir)).length
    : 0;

  const reveal = () => {
    if (backupDir) window.devzen.revealInFinder(backupDir);
  };

  const pickColdDir = async () => {
    const dir = await window.devzen.pickColdStorageDir();
    if (!dir) return;
    try {
      const { settings, remapped } = await window.devzen.setColdStorageDir(dir);
      setColdDir(settings.coldStorageDir);
      // 目录可达性按刚选中的目录重新判断（pickColdStorageDir 出来的目录一定存在）
      setColdReachable(true);
      if (remapped > 0) {
        alert(t.coldSettingsRemapped.replace('{count}', String(remapped)));
      }
    } catch (e) {
      alert(ipcErrorMessage(e));
    }
  };

  const revealColdDir = () => {
    if (coldDir) window.devzen.revealInFinder(coldDir);
  };

  return (
    <div className="settings-screen">
      <div className="settings-card">
        <div className="settings-head">
          <button className="link-btn back-btn" onClick={onBack}>
            ← {t.back}
          </button>
          <h1 className="settings-title">{t.settingsTitle}</h1>
        </div>

        {/* 主题 */}
        <section className="settings-group">
          <label className="settings-label">{t.settingsTheme}</label>
          <div className="settings-options">
            {([
              ['system', t.themeSystem],
              ['dark', t.themeDark],
              ['light', t.themeLight]
            ] as [ThemeMode, string][]).map(([value, label]) => (
              <button
                key={value}
                className={`settings-option ${theme === value ? 'active' : ''}`}
                onClick={() => onThemeChange(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* 语言 */}
        <section className="settings-group">
          <label className="settings-label">{t.settingsLang}</label>
          <div className="settings-options">
            {([
              ['zh', t.langZh],
              ['en', t.langEn]
            ] as [Lang, string][]).map(([value, label]) => (
              <button
                key={value}
                className={`settings-option ${lang === value ? 'active' : ''}`}
                onClick={() => onLangChange(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* 冷备包备份目录 */}
        <section className="settings-group">
          <label className="settings-label">{t.bundleSettingsTitle}</label>
          <div className="settings-desc muted">{t.bundleSettingsDesc}</div>
          <div className="settings-backup-row">
            <div className="settings-backup-path" title={backupDir ?? ''}>
              {loading ? t.homeLoading : backupDir ?? t.bundleSettingsNotSet}
            </div>
            <div className="settings-backup-actions">
              {backupDir && (
                <button
                  className="link-btn"
                  onClick={reveal}
                  title={t.bundleSettingsReveal}
                  disabled={migrating}
                >
                  {t.reveal}
                </button>
              )}
              <button className="settings-option" onClick={pickBackupDir} disabled={migrating}>
                {backupDir ? t.bundleSettingsChange : t.bundleSettingsPick}
              </button>
            </div>
          </div>
          {backupDir && outsideCount > 0 && (
            <div className="settings-desc muted">
              <button className="link-btn" onClick={migrateOld} disabled={migrating}>
                {t.bundleSettingsMigrateBtn.replace('{count}', String(outsideCount))}
              </button>
            </div>
          )}
          <div className="warn-block warn-soft">{t.bundleSettingsWarn}</div>
        </section>

        {/* 冷区腾挪：外接盘上的目录 */}
        <section className="settings-group">
          <label className="settings-label">{t.coldSettingsTitle}</label>
          <div className="settings-desc muted">{t.coldSettingsDesc}</div>
          <div className="settings-backup-row">
            <div className="settings-backup-path" title={coldDir ?? ''}>
              {loading ? t.homeLoading : coldDir ?? t.bundleSettingsNotSet}
            </div>
            <div className="settings-backup-actions">
              {coldDir && coldReachable && (
                <button
                  className="link-btn"
                  onClick={revealColdDir}
                  title={t.bundleSettingsReveal}
                >
                  {t.reveal}
                </button>
              )}
              <button className="settings-option" onClick={pickColdDir}>
                {coldDir ? t.coldSettingsChange : t.bundleSettingsPick}
              </button>
            </div>
          </div>
          {coldDir && coldReachable === false && (
            <div className="warn-block warn-soft">{t.coldOffline}</div>
          )}
        </section>
      </div>
    </div>
  );
}

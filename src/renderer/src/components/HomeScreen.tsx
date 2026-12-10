import { shortenPath, formatRelative, formatBytes } from '../utils/format';
import type { HistoryEntry } from '../utils/storage';
import type { ArchiveRecord } from '@shared/types';
import type { Messages } from '../utils/i18n';

interface Props {
  rootDir: string | null;
  history: HistoryEntry[];
  archives: ArchiveRecord[];
  /** 冷区腾挪条目数（驱动首页入口卡片的标题） */
  relocationCount: number;
  t: Messages;
  onPickDir: () => void;
  onScan: () => void;
  onViewEntry: (entry: HistoryEntry) => void;
  onRescanEntry: (entry: HistoryEntry) => void;
  onRemoveEntry: (rootDir: string) => void;
  onOpenSettings: () => void;
  onOpenArchives: () => void;
  onOpenColdStorage: () => void;
}

/**
 * 首页：
 *  - 没有任何扫描历史时，保持原来的居中欢迎卡片（弹窗式引导首次扫描）。
 *  - 有历史时，改为列表式：上方简单介绍 + 历史路径条目（可查看/重扫/删除），
 *    底部提供「扫描新目录」按钮。这样清理这种低频操作不会强制每次都走扫描流程。
 */
export function HomeScreen({
  rootDir,
  history,
  archives,
  relocationCount,
  t,
  onPickDir,
  onScan,
  onViewEntry,
  onRescanEntry,
  onRemoveEntry,
  onOpenSettings,
  onOpenArchives,
  onOpenColdStorage
}: Props) {
  if (history.length === 0 && archives.length === 0) {
    return (
      <WelcomeCard
        rootDir={rootDir}
        relocationCount={relocationCount}
        t={t}
        onPickDir={onPickDir}
        onScan={onScan}
        onOpenSettings={onOpenSettings}
        onOpenColdStorage={onOpenColdStorage}
      />
    );
  }

  // 汇总：所有历史合计的项目数 + 累计可清理体积，让头部信息更饱满，缓解空旷感
  const totalProjects = history.reduce((s, e) => s + e.projects.length, 0);
  const totalCleanableAll = history.reduce(
    (s, e) => s + e.projects.reduce((ss, p) => ss + p.cleanableSize, 0),
    0
  );

  // 冷区腾挪入口：与归档入口同款卡片；没有条目时也保留入口，这是该功能的唯一入口
  const coldEntry = (
    <button
      type="button"
      className="home-archived-entry"
      onClick={onOpenColdStorage}
      title={t.homeColdEntryHint}
    >
      <div className="home-archived-entry-icon" aria-hidden>❄️</div>
      <div className="home-archived-entry-main">
        <div className="home-archived-entry-title">
          {relocationCount > 0
            ? t.homeColdEntryTitle.replace('{count}', String(relocationCount))
            : t.homeColdEntryNone}
        </div>
        <div className="home-archived-entry-meta muted">{t.homeColdEntryHint}</div>
      </div>
      <div className="home-archived-entry-arrow" aria-hidden>→</div>
    </button>
  );

  return (
    <div className="home-screen home-screen--list">
      <div className="home-list-card">
        <div className="home-list-head">
          <div>
            <div className="home-brand">⌬ DevZen</div>
            <h1 className="home-list-title">{t.homeHistoryTitle}</h1>
            <p className="home-list-tagline muted">
              {t.homeHistoryTagline}
            </p>
          </div>
          <div className="home-head-actions">
            <button
              className="icon-btn settings-btn"
              onClick={() => window.devzen.openHelp()}
              title={t.helpTitle}
              aria-label={t.help}
            >
              ?
            </button>
            <button
              className="icon-btn settings-btn"
              onClick={onOpenSettings}
              title={t.settings}
              aria-label={t.settings}
            >
              ⚙
            </button>
          </div>
        </div>

        {history.length > 0 && (
          <>
            <div className="home-list-stats">
              <div className="home-list-stat">
                <span className="home-list-stat-label">{t.homeHistoryTitle}</span>
                <span className="home-list-stat-value">{history.length}</span>
              </div>
              <div className="home-list-stat-divider" />
              <div className="home-list-stat">
                <span className="home-list-stat-label">{t.overviewProjectCount}</span>
                <span className="home-list-stat-value">{totalProjects}</span>
              </div>
              <div className="home-list-stat-divider" />
              <div className="home-list-stat">
                <span className="home-list-stat-label">{t.cleanable}</span>
                <span className="home-list-stat-value is-accent">{formatBytes(totalCleanableAll)}</span>
              </div>
            </div>

            <ul className="history-list">
              {history.map((entry) => {
                const totalCleanable = entry.projects.reduce((s, p) => s + p.cleanableSize, 0);
                return (
                  <li
                    key={entry.rootDir}
                    className="history-item"
                    onClick={() => onViewEntry(entry)}
                    title={t.homeClickToView}
                  >
                    <div className="history-item-icon" aria-hidden>📁</div>
                    <div className="history-item-main">
                      <div className="history-item-path" title={entry.rootDir}>
                        {shortenPath(entry.rootDir, 64)}
                      </div>
                      <div className="history-item-meta muted">
                        {entry.projects.length} {t.overviewProjectCount} · {t.cleanable} {formatBytes(totalCleanable)} ·
                        {t.scannedAtPrefix} {formatRelative(entry.scannedAt, t._lang as 'zh' | 'en')}
                      </div>
                    </div>
                    <div className="history-item-actions" onClick={(e) => e.stopPropagation()}>
                      <button className="link-btn" onClick={() => onViewEntry(entry)}>
                        {t.homeView}
                      </button>
                      <button className="link-btn" onClick={() => onRescanEntry(entry)}>
                        {t.homeRescan}
                      </button>
                      <button
                        className="icon-btn history-remove"
                        onClick={() => onRemoveEntry(entry.rootDir)}
                        title={t.homeRemove}
                        aria-label={t.homeRemove}
                      >
                        ×
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {archives.length > 0 && (
          <button
            type="button"
            className="home-archived-entry"
            onClick={onOpenArchives}
            title={t.homeArchivedEntryHint}
          >
            <div className="home-archived-entry-icon" aria-hidden>📦</div>
            <div className="home-archived-entry-main">
              <div className="home-archived-entry-title">
                {t.homeArchivedEntryTitle.replace('{count}', String(archives.length))}
              </div>
              <div className="home-archived-entry-meta muted">
                {t.archivesTotalFreed} {formatBytes(archives.reduce((s, r) => s + r.freedBytes, 0))}
                {' · '}
                {t.homeArchivedEntryHint}
              </div>
            </div>
            <div className="home-archived-entry-arrow" aria-hidden>→</div>
          </button>
        )}

        {coldEntry}

        <div className="home-list-foot">
          <div className="home-path">
            <span className="home-path-label">{t.homeScanNew}</span>
            <span className="home-path-value" title={rootDir ?? ''}>
              {rootDir ? shortenPath(rootDir, 50) : t.homeLoading}
            </span>
            <button className="link-btn" onClick={onPickDir}>
              {t.homeChangeDir}
            </button>
          </div>
          <button className="primary" onClick={onScan} disabled={!rootDir}>
            {t.homeScan}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * 首次进入或历史被清空时的欢迎卡片：
 * 居中弹窗式引导，让用户第一眼就知道接下来要做什么。
 */
function WelcomeCard({
  rootDir,
  relocationCount,
  t,
  onPickDir,
  onScan,
  onOpenSettings,
  onOpenColdStorage
}: Pick<Props, 'rootDir' | 'relocationCount' | 't' | 'onPickDir' | 'onScan' | 'onOpenSettings' | 'onOpenColdStorage'>) {
  return (
    <div className="home-screen">
      <div className="home-card">
        <div className="home-card-top">
          <div className="home-brand">⌬ DevZen</div>
          <div className="home-head-actions">
            <button
              className="icon-btn settings-btn"
              onClick={() => window.devzen.openHelp()}
              title={t.helpTitle}
              aria-label={t.help}
            >
              ?
            </button>
            <button
              className="icon-btn settings-btn"
              onClick={onOpenSettings}
              title={t.settings}
              aria-label={t.settings}
            >
              ⚙
            </button>
          </div>
        </div>
        <h1 className="home-title">{t.homeWelcome}</h1>
        <p className="home-tagline">{t.homeTagline}</p>

        <div className="home-path">
          <span className="home-path-label">{t.homePathLabel}</span>
          <span className="home-path-value" title={rootDir ?? ''}>
            {rootDir ? shortenPath(rootDir, 60) : t.homeLoading}
          </span>
          <button className="link-btn" onClick={onPickDir}>
            {t.homeChangeDir}
          </button>
        </div>

        <button className="primary home-cta" onClick={onScan} disabled={!rootDir}>
          {t.homeScan}
        </button>

        {/* 冷区腾挪入口：不想走扫描流程、只想把目录搬到外接盘时从这里进 */}
        <button
          type="button"
          className="home-archived-entry home-cold-entry"
          onClick={onOpenColdStorage}
          title={t.homeColdEntryHint}
        >
          <div className="home-archived-entry-icon" aria-hidden>❄️</div>
          <div className="home-archived-entry-main">
            <div className="home-archived-entry-title">
              {relocationCount > 0
                ? t.homeColdEntryTitle.replace('{count}', String(relocationCount))
                : t.homeColdEntryNone}
            </div>
            <div className="home-archived-entry-meta muted">{t.homeColdEntryHint}</div>
          </div>
          <div className="home-archived-entry-arrow" aria-hidden>→</div>
        </button>

        <div className="home-foot muted">
          {t.homeTip}
        </div>
      </div>
    </div>
  );
}

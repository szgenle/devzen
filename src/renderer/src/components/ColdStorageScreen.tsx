import { useMemo } from 'react';
import type {
  ColdStorageInfo,
  RelocationPreset,
  RelocationRecord,
  RelocationStatus
} from '@shared/types';
import { IMPACT_LEVEL_KEY, getPresetImpact, getPresetLabel, type Messages } from '../utils/i18n';
import { shortenPath, formatRelative, formatBytes } from '../utils/format';

interface Props {
  /** 冷区目录与所在卷状态；null 表示尚未加载 */
  info: ColdStorageInfo | null;
  records: RelocationRecord[];
  presets: RelocationPreset[];
  /** 正在恢复 / 校验 / 删除中的记录 id，用于禁用该行的按钮 */
  busyId: string | null;
  t: Messages;
  onBack: () => void;
  onRefresh: () => void;
  onOpenSettings: () => void;
  /** 点预设卡片：带入预设路径打开腾挪对话框 */
  onRelocate: (preset: RelocationPreset) => void;
  /** 自选目录腾挪：先弹系统选择框，选中后再打开腾挪对话框 */
  onPickCustomDir: () => void;
  onRestore: (record: RelocationRecord) => void;
  onVerify: (record: RelocationRecord) => void;
  onDeleteCopy: (record: RelocationRecord) => void;
  onRetryRemove: (record: RelocationRecord) => void;
  onForget: (record: RelocationRecord) => void;
  onReveal: (path: string) => void;
}

const STATUS_KEY: Record<RelocationStatus, string> = {
  available: 'coldStatusAvailable',
  diskOffline: 'coldStatusOffline',
  restored: 'coldStatusRestored',
  lost: 'coldStatusLost'
};

const STATUS_CLASS: Record<RelocationStatus, string> = {
  available: 'is-available',
  diskOffline: 'is-offline',
  restored: 'is-restored',
  lost: 'is-lost'
};

/**
 * 冷区腾挪独立页：
 *  - 头部：冷区目录、所在卷与连接状态（外接盘未连接 / 未设置时引导去首选项）
 *  - 常见开发目录预设：一键带入路径打开腾挪对话框；已腾挪的置灰；
 *    卡片上标出「搬走后的影响」等级，悬停可见完整说明
 *  - 自选目录：右上角按钮和预设区末尾的「选择其他目录」卡片，先弹系统选择框再进腾挪对话框
 *  - 冷区条目清单：四态（在冷区 / 外接盘未连接 / 已恢复 / 副本丢失），link 形态在冷区时再按原位软链接是否完好
 *    分「已外置运行 / 软链接缺失」；操作有恢复、校验、删除副本、重试删除原目录、忘记
 */
export function ColdStorageScreen({
  info,
  records,
  presets,
  busyId,
  t,
  onBack,
  onRefresh,
  onOpenSettings,
  onRelocate,
  onPickCustomDir,
  onRestore,
  onVerify,
  onDeleteCopy,
  onRetryRemove,
  onForget,
  onReveal
}: Props) {
  const lang = t._lang as 'zh' | 'en';

  const sorted = useMemo(() => [...records].sort((a, b) => b.relocatedAt - a.relocatedAt), [records]);

  // 本机存在或已腾挪的预设才有意义；不存在的预设不展示
  const visiblePresets = useMemo(
    () => presets.filter((p) => p.exists || p.relocated),
    [presets]
  );

  const totalSize = useMemo(() => records.reduce((s, r) => s + r.sizeBytes, 0), [records]);

  const volume = info?.volume ?? null;
  const dirSet = Boolean(info?.dir);
  const reachable = Boolean(info?.reachable);
  const volumeText = [
    volume?.volumeName,
    volume?.fsName,
    volume?.freeBytes != null ? `${t.coldFree} ${formatBytes(volume.freeBytes)}` : null
  ].filter(Boolean).join(' · ');

  const renderRecord = (rec: RelocationRecord) => {
    const status: RelocationStatus = rec.status ?? 'available';
    const isBusy = busyId === rec.id;
    // 腾挪时删源未完成：副本已在冷区，原目录仍在——给「重试删除」入口
    const pendingRemove = status === 'available' && rec.originalExists === true;
    // link 形态（外置运行）：在冷区时按原位软链接是否完好显示「已外置运行 / 软链接缺失」
    const linkLive = rec.storageMode === 'link' && status === 'available';
    const statusKey = linkLive ? (rec.linkIntact ? 'coldStatusLinked' : 'coldStatusLinkMissing') : STATUS_KEY[status];
    const statusClass = linkLive ? (rec.linkIntact ? 'is-linked' : 'is-link-missing') : STATUS_CLASS[status];
    const statusTitle = linkLive ? (rec.linkIntact ? t.coldLinkedTitle : t.coldLinkMissingTitle) : undefined;
    const copyAvailable = status === 'available' || status === 'restored';
    const copyPath = rec.copyPath ?? null;

    return (
      <li key={rec.id} className="archived-item relocation-item">
        <div className="archived-item-icon" aria-hidden>
          {rec.storageMode === 'tar' ? '📦' : rec.storageMode === 'link' ? '🔗' : '🗂️'}
        </div>
        <div className="archived-item-main">
          <div className="archived-item-name" title={rec.originalPath}>
            {rec.name}
            <span className={`relocation-status ${statusClass}`} title={statusTitle}>
              {t[statusKey]}
            </span>
          </div>
          <div className="archived-item-path muted" title={rec.originalPath}>
            {shortenPath(rec.originalPath, 60)}
          </div>
          <div className="archived-item-meta muted">
            {t.homeArchivedFreed} {formatBytes(rec.sizeBytes)} · {rec.storageMode} ·{' '}
            {t.coldRelocatedAt} {formatRelative(rec.relocatedAt, lang)}
            {rec.restoredAt != null && (
              <>
                {' · '}
                {t.coldRestoredAt} {formatRelative(rec.restoredAt, lang)}
              </>
            )}
          </div>
        </div>
        <div className="archived-item-actions">
          {isBusy && <span className="muted relocation-busy">{t.coldBusy}</span>}
          {pendingRemove && (
            <>
              <span className="relocation-pending-hint" title={t.coldOriginalExistsTitle}>
                {t.coldOriginalExists}
              </span>
              <button
                className="link-btn warning"
                onClick={() => onRetryRemove(rec)}
                disabled={isBusy}
              >
                {t.coldRetryRemove}
              </button>
            </>
          )}
          {status === 'lost' && (
            <span className="archived-missing-hint" title={rec.copyPath ?? ''}>
              {t.coldStatusLost}
            </span>
          )}
          {copyPath && status !== 'lost' && (
            <button className="link-btn" onClick={() => onReveal(copyPath)} disabled={isBusy}>
              {t.reveal}
            </button>
          )}
          {copyAvailable && (
            <button className="link-btn" onClick={() => onVerify(rec)} disabled={isBusy}>
              {t.coldVerify}
            </button>
          )}
          {/* 已恢复过的条目仍可再恢复到别的位置，但不抢主按钮 */}
          {status === 'available' && (
            <button className="primary" onClick={() => onRestore(rec)} disabled={isBusy}>
              {isBusy ? t.restoring : t.homeArchivedRestore}
            </button>
          )}
          {status === 'restored' && (
            <button className="link-btn" onClick={() => onRestore(rec)} disabled={isBusy}>
              {t.coldRestoreAgain}
            </button>
          )}
          {copyAvailable && (
            <button
              className="link-btn danger"
              onClick={() => onDeleteCopy(rec)}
              disabled={isBusy}
              title={t.coldDeleteCopy}
            >
              {t.coldDeleteCopy}
            </button>
          )}
          {(status === 'lost' || status === 'diskOffline') && (
            <button
              className="link-btn"
              onClick={() => onForget(rec)}
              disabled={isBusy}
              title={t.coldForgetConfirm}
            >
              {status === 'lost' ? t.archivedRemoveRecord : t.coldForget}
            </button>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="archives-screen">
      <header className="archives-header">
        <div className="archives-header-left">
          <button className="ghost-btn back-btn" onClick={onBack} title={t.backToHome}>
            {t.backHome}
          </button>
          <span className="brand">⌬ DevZen</span>
        </div>
        <div className="archives-header-center">
          <h1 className="archives-title">{t.coldTitle}</h1>
        </div>
        <div className="archives-header-right">
          <button className="link-btn" onClick={onRefresh} title={t.coldRefresh}>
            {t.coldRefresh}
          </button>
          <button className="primary" onClick={onPickCustomDir}>
            {t.coldRelocateBtn}
          </button>
        </div>
      </header>

      <main className="archives-main">
        <p className="archives-tagline muted">{t.coldTagline}</p>

        {info && (
          <div className="cold-info">
            <div className="cold-info-main">
              <div className="cold-info-label">{t.coldStorageDirLabel}</div>
              <div className="cold-info-dir" title={info.dir ?? ''}>
                {info.dir ? shortenPath(info.dir, 80) : t.coldNotSetTitle}
              </div>
              <div className="cold-info-meta muted">
                {!dirSet
                  ? t.coldNotSetDesc
                  : reachable
                    ? volumeText || t.coldOnline
                    : t.coldOffline}
              </div>
            </div>
            <span className={`cold-info-state ${reachable ? 'is-ok' : 'is-warn'}`}>
              {reachable ? t.coldOnline : dirSet ? t.coldStatusOffline : t.coldNotSetTitle}
            </span>
            {(!dirSet || !reachable) && (
              <button className="settings-option" onClick={onOpenSettings}>
                {dirSet ? t.coldSettingsChange : t.coldGoSettings}
              </button>
            )}
          </div>
        )}

        {reachable && volume?.internal === true && (
          <div className="warn-block warn-soft">{t.coldInternalWarn}</div>
        )}

        <section className="overview-group archives-group">
          <header className="overview-group-head">
            <span className="group-name">{t.coldPresetsTitle}</span>
            <span className="group-count">{visiblePresets.length}</span>
          </header>
          {visiblePresets.length === 0 && (
            <div className="archives-empty muted">{t.coldPresetsEmpty}</div>
          )}
          <div className="cold-presets">
            {visiblePresets.map((p) => {
              // 已腾挪的目录不再显示影响说明
              const impact = p.relocated ? null : getPresetImpact(p.id, lang);
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`cold-preset ${p.relocated ? 'is-relocated' : ''}`}
                  onClick={() => onRelocate(p)}
                  disabled={p.relocated}
                  title={impact ? `${p.path}\n\n${impact.text}` : p.path}
                >
                  <span className="cold-preset-label">
                    {getPresetLabel(p.id, lang)}
                    {p.relocated && ` · ${t.coldPresetRelocated}`}
                    {impact && (
                      <span className={`relocation-impact-tag is-${impact.level}`}>
                        {t[IMPACT_LEVEL_KEY[impact.level]]}
                      </span>
                    )}
                  </span>
                  <span className="cold-preset-path">{shortenPath(p.path, 48)}</span>
                </button>
              );
            })}
            {/* 自选目录入口放在预设末尾：预设之外的目录也能腾挪，这件事要一眼看得出来 */}
            <button type="button" className="cold-preset cold-preset-custom" onClick={onPickCustomDir}>
              <span className="cold-preset-label">＋ {t.coldPresetCustom}</span>
              <span className="cold-preset-path">{t.coldPresetCustomDesc}</span>
            </button>
          </div>
        </section>

        <section className="overview-group archives-group">
          <header className="overview-group-head">
            <span className="group-name">{t.coldRecordsTitle}</span>
            <span className="group-count">{records.length}</span>
          </header>
          {records.length === 0 ? (
            <div className="archives-empty muted">{t.coldEmpty}</div>
          ) : (
            <>
              <div className="archives-stats">
                <div className="archives-stat">
                  <span className="archives-stat-label">{t.coldCount}</span>
                  <span className="archives-stat-value">{records.length}</span>
                </div>
                <div className="archives-stat-divider" />
                <div className="archives-stat">
                  <span className="archives-stat-label">{t.coldTotalSize}</span>
                  <span className="archives-stat-value is-accent">{formatBytes(totalSize)}</span>
                </div>
              </div>
              <ul className="archived-list">{sorted.map(renderRecord)}</ul>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

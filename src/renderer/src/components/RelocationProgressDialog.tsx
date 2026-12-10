import { useEffect, useState } from 'react';
import type { RelocationProgress } from '@shared/types';
import type { Messages } from '../utils/i18n';
import { formatBytes } from '../utils/format';

interface Props {
  /** 当前进度；null 表示尚未开始 / 已结束 */
  progress: RelocationProgress | null;
  /** relocate 显示「正在腾挪」标题；restore 显示「正在恢复」 */
  mode: 'relocate' | 'restore';
  t: Messages;
}

const PHASE_KEY: Record<RelocationProgress['phase'], string> = {
  scan: 'relocationPhaseScan',
  transfer: 'relocationPhaseTransfer',
  verify: 'relocationPhaseVerify',
  restore: 'relocationPhaseRestore',
  remove: 'relocationPhaseRemoveSource'
};

/**
 * 腾挪 / 恢复进度对话框：与 BundleProgressDialog 一样 >3s 才显示，避免短任务闪烁。
 * 计时以任务 id 为锚点——同一任务内的后续进度更新不会重置 3s 计时。
 * scan / remove 阶段总量未知（bytesTotal 为 0）时退化为不确定进度，只显示阶段文案与字节数。
 * remove 阶段删的东西随任务而定：腾挪删的是原目录，恢复删的是冷区副本。
 */
export function RelocationProgressDialog({ progress, mode, t }: Props) {
  const [visible, setVisible] = useState(false);
  const taskId = progress?.id ?? null;

  useEffect(() => {
    if (!taskId) {
      setVisible(false);
      return;
    }
    const timer = setTimeout(() => setVisible(true), 3000);
    return () => clearTimeout(timer);
  }, [taskId]);

  if (!progress || !visible) return null;

  const percent =
    progress.bytesTotal > 0
      ? Math.min(100, Math.round((progress.bytesProcessed / progress.bytesTotal) * 100))
      : null;
  const title = mode === 'relocate' ? t.relocationProgressTitle : t.relocationProgressRestoreTitle;
  const phaseText =
    progress.phase === 'remove' && mode === 'restore'
      ? t.relocationPhaseRemoveCopy
      : t[PHASE_KEY[progress.phase]];
  const bytesText =
    percent != null
      ? t.bundleProgressBytes
          .replace('{processed}', formatBytes(progress.bytesProcessed))
          .replace('{total}', formatBytes(progress.bytesTotal))
      : formatBytes(progress.bytesProcessed);

  return (
    <div className="modal-mask">
      <div className="modal bundle-progress-modal" role="dialog" aria-modal="true">
        <h3 className="modal-title">{title}</h3>
        <div className="bundle-progress-bar-wrap">
          <div
            className={`bundle-progress-bar ${percent == null ? 'is-indeterminate' : ''}`}
            style={percent != null ? { width: `${percent}%` } : undefined}
          />
        </div>
        <div className="bundle-progress-meta muted">
          {phaseText}
          {percent != null && ` · ${percent}%`} · {bytesText}
        </div>
        {progress.currentEntry && (
          <div className="bundle-progress-entry muted" title={progress.currentEntry}>
            {t.bundleProgressEntry.replace('{path}', progress.currentEntry)}
          </div>
        )}
      </div>
    </div>
  );
}

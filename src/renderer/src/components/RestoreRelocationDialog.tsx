import { useState } from 'react';
import type { RelocationRecord } from '@shared/types';
import type { Messages } from '../utils/i18n';
import { shortenPath, formatBytes, formatRelative } from '../utils/format';

interface Props {
  record: RelocationRecord;
  t: Messages;
  /** 恢复执行中：禁用全部按钮 */
  busy?: boolean;
  /** 调用方负责调 IPC、显示进度、关闭对话框 */
  onConfirm: (targetDir: string, keepCopy: boolean) => void | Promise<void>;
  onCancel: () => void;
}

/**
 * 从冷区恢复的目标目录选择对话框：
 *  - 默认恢复到 originalPath，可一键采用或「选其他位置」
 *  - 「恢复后保留冷区副本」默认不勾：校验通过后删除副本与记录
 *  - 不在这里做存在/为空校验，主进程恢复入口会拒绝并把错误传回
 *  - link 形态（外置运行）额外说明：恢复后原位软链接被真实目录替换
 */
export function RestoreRelocationDialog({ record, t, busy, onConfirm, onCancel }: Props) {
  const [targetDir, setTargetDir] = useState(record.originalPath);
  const [keepCopy, setKeepCopy] = useState(false);

  const isOriginal = targetDir === record.originalPath;

  const pickOther = async () => {
    const dir = await window.devzen.pickDir(t.restoreRelocationTitle);
    if (dir) setTargetDir(dir);
  };

  const lang = t._lang as 'zh' | 'en';

  return (
    <div className="modal-mask">
      <div className="modal restore-bundle-modal" role="dialog" aria-modal="true">
        <h3 className="modal-title">{t.restoreRelocationTitle}</h3>

        <div className="restore-bundle-row">
          <span className="restore-bundle-key">{t.restoreRelocationCopyLabel}</span>
          <div className="restore-bundle-val">
            <div title={record.copyPath ?? record.relativePath}>{record.relativePath}</div>
            <div className="muted small">
              {record.storageMode} · {formatBytes(record.sizeBytes)} · {t.coldRelocatedAt}{' '}
              {formatRelative(record.relocatedAt, lang)}
            </div>
          </div>
        </div>

        <div className="restore-bundle-row">
          <span className="restore-bundle-key">{t.restoreBundleOriginalLabel}</span>
          <div className="restore-bundle-val muted" title={record.originalPath}>
            {shortenPath(record.originalPath, 56)}
          </div>
        </div>

        <div className="restore-bundle-row">
          <span className="restore-bundle-key">{t.restoreBundleTargetLabel}</span>
          <div className="restore-bundle-val">
            <input
              className="restore-bundle-input"
              type="text"
              value={targetDir}
              onChange={(e) => setTargetDir(e.target.value)}
              spellCheck={false}
              disabled={busy}
            />
            <div className="restore-bundle-actions-row">
              <button
                className="link-btn"
                onClick={() => setTargetDir(record.originalPath)}
                disabled={isOriginal || busy}
                title={t.restoreBundleUseOriginal}
              >
                {t.restoreBundleUseOriginal}
              </button>
              <button className="link-btn" onClick={pickOther} disabled={busy}>
                {t.restoreBundlePickOther}
              </button>
            </div>
          </div>
        </div>

        {/* link 形态：恢复到原位会用真实目录替换软链接，应用回到内置盘 */}
        {record.storageMode === 'link' && (
          <div className="muted small restore-bundle-hint">{t.restoreRelocationLinkNote}</div>
        )}

        <label className="relocation-ack">
          <input
            type="checkbox"
            checked={keepCopy}
            onChange={(e) => setKeepCopy(e.target.checked)}
            disabled={busy}
          />
          {t.restoreRelocationKeepCopy}
        </label>

        <div className="muted small restore-bundle-hint">{t.restoreBundleHint}</div>

        <div className="modal-actions">
          <button className="ghost-btn" onClick={onCancel} disabled={busy}>
            {t.cancel}
          </button>
          <button
            className="primary"
            onClick={() => onConfirm(targetDir.trim(), keepCopy)}
            disabled={busy || !targetDir.trim()}
          >
            {busy ? t.restoreRelocationRunning : t.restoreRelocationConfirm}
          </button>
        </div>
      </div>
    </div>
  );
}

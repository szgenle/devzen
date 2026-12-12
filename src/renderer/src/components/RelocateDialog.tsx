import { useEffect, useRef, useState } from 'react';
import type {
  RelocateResult,
  RelocationPresetId,
  RelocationPreflightResult,
  RelocationStorageMode
} from '@shared/types';
import { getAppImpact, getPresetImpact, type Messages } from '../utils/i18n';
import type { Lang } from '../utils/preferences';
import { formatBytes, ipcErrorMessage } from '../utils/format';
import { RelocationImpactBlock } from './RelocationImpactBlock';

interface Props {
  /** 打开对话框时带入的源目录：预设入口带预设路径，自选目录入口带用户选中的目录 */
  initialPath: string;
  /** 来源预设 id；null 表示用户自选目录 */
  presetId: RelocationPresetId | null;
  /** 预设含不可再生内容（如 Xcode 归档），需要额外的确认 */
  irreplaceable: boolean;
  /** 冷区目录是否已设置；未设置时引导去首选项 */
  hasColdDir: boolean;
  t: Messages;
  onClose: () => void;
  onOpenSettings: () => void;
  /** 腾挪成功；上层负责关闭对话框并刷新列表 */
  onDone: (result: RelocateResult) => void;
  /** 腾挪调用结束（无论成败）后触发；上层据此收起进度框 */
  onSettled: () => void;
}

/** 预检防抖：用户输入路径 / 切换模式后稍等再查 */
const PREFLIGHT_DEBOUNCE_MS = 400;

/**
 * 腾挪对话框：
 *  1. 源目录 + 存储形态（tar 默认 / raw；应用安装目录多一个 link「外置运行」）；路径或模式变化后防抖调用 relocationPreflight，
 *     并可在 Finder 中查看源目录以便实际核查；源目录是预设或应用安装目录时在下方说明「搬走后的影响」
 *  2. 展示体积、条目数、冷区卷信息与风险提示；有提示时须勾选「我已了解风险」
 *  3. 空间不足 / 预检失败 / 冷区未设置时禁止提交
 *  4. 执行 relocate；失败信息直接打印在弹窗内，成功后回调 onDone；
 *     无论成败都先回调 onSettled 收起进度框
 */
export function RelocateDialog({
  initialPath,
  presetId,
  irreplaceable,
  hasColdDir,
  t,
  onClose,
  onOpenSettings,
  onDone,
  onSettled
}: Props) {
  const [sourcePath, setSourcePath] = useState(initialPath.trim());
  const [mode, setMode] = useState<RelocationStorageMode>('tar');
  const [checking, setChecking] = useState(false);
  const [preflight, setPreflight] = useState<RelocationPreflightResult | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [ack, setAck] = useState(false);
  const [running, setRunning] = useState(false);
  const [errMsg, setErrMsg] = useState('');
  // 请求序号：只采纳最后一次预检的结果，避免快速输入时旧结果覆盖新结果
  const seqRef = useRef(0);

  // 预设 id 只在源目录仍是预设路径时生效；用户改成别的路径后按自选目录处理
  const fromPreset = Boolean(presetId) && sourcePath.trim() === initialPath.trim();
  const effectivePresetId = fromPreset ? presetId : null;
  const effectiveIrreplaceable = fromPreset && irreplaceable;
  // 界面语言：主进程出的预检警告、失败原因按它取中英文
  const lang = t._lang as Lang;
  // 预设目录「搬走后的影响」：路径改成别的目录后说明不再适用，随之隐藏
  const impact = fromPreset ? getPresetImpact(presetId, lang) : null;
  // 应用安装目录（/Applications、~/Applications 下）按存储形态给说明；预设说明优先
  const appImpact = preflight?.appDir ? getAppImpact(mode, preflight.appBundle, t) : null;
  const shownImpact = impact ?? appImpact;

  useEffect(() => {
    const p = sourcePath.trim();
    // 序号在早退分支之前就自增：清空路径 / 冷区未设置时也要作废在飞的旧请求，
    // 否则旧结果会回填到一个已经不需要预检的输入上
    const seq = ++seqRef.current;
    setPreflight(null);
    setCheckError(null);
    // 上一次执行失败的红字只对旧路径有意义，路径或存储形态一变就复位
    setErrMsg('');
    setAck(false);
    if (!hasColdDir || !p) {
      setChecking(false);
      return;
    }
    setChecking(true);
    const timer = setTimeout(() => {
      window.devzen
        .relocationPreflight(p, mode, lang)
        .then((r) => {
          if (seqRef.current !== seq) return;
          setChecking(false);
          if (!r.ok) {
            setPreflight(null);
            if (mode === 'link' && !r.appDir) {
              // 非应用目录不支持外置运行：退回 tar 重新预检，不显示这条报错
              setMode('tar');
            } else {
              setCheckError(r.error ?? '');
            }
          } else {
            setPreflight(r);
          }
        })
        .catch((e: unknown) => {
          if (seqRef.current !== seq) return;
          setChecking(false);
          setPreflight(null);
          setCheckError(ipcErrorMessage(e));
        });
    }, PREFLIGHT_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
    };
    // 语言一变，主进程出的警告 / 报错要换成另一种，重新预检
  }, [sourcePath, mode, hasColdDir, lang]);

  const warnings = preflight?.warnings ?? [];
  const needAck = warnings.length > 0 || effectiveIrreplaceable;
  const pathReady = sourcePath.trim().length > 0;
  const canSubmit =
    hasColdDir &&
    pathReady &&
    !running &&
    !checking &&
    preflight != null &&
    !preflight.insufficientSpace &&
    (!needAck || ack);
  // 目录经预检确认存在后才允许在 Finder 中定位：revealInFinder 对不存在的路径是静默无反应
  const canReveal = !running && preflight != null;

  const pickDir = async () => {
    const dir = await window.devzen.pickDir(t.relocateDialogTitle);
    if (dir) setSourcePath(dir);
  };

  const revealSource = () => {
    const p = sourcePath.trim();
    // revealInFinder 对不存在 / 无权限的路径本身就是无反应，失败时静默忽略，避免未捕获的 rejection
    if (p) void window.devzen.revealInFinder(p).catch(() => {});
  };

  const run = async () => {
    const p = sourcePath.trim();
    // running 只用来挡按钮，状态生效前仍有极小的双发窗口，这里兜底
    if (!p || running) return;
    setRunning(true);
    setErrMsg('');
    try {
      const res = await window.devzen.relocate(p, mode, effectivePresetId, lang);
      // 任务已结束，立刻收起进度框：onDone 里可能有阻塞式 alert，不能等到 finally
      onSettled();
      if (res.success) {
        onDone(res);
        return;
      }
      setErrMsg(res.error ?? 'unknown error');
    } catch (e) {
      onSettled();
      setErrMsg(ipcErrorMessage(e));
    } finally {
      setRunning(false);
    }
  };

  const volume = preflight?.volume ?? null;
  const volumeText = [
    volume?.volumeName,
    volume?.fsName,
    volume?.freeBytes != null ? `${t.coldFree} ${formatBytes(volume.freeBytes)}` : null
  ].filter(Boolean).join(' · ');

  return (
    <div className="modal-mask" onClick={running ? undefined : onClose}>
      <div
        className="modal relocation-modal"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="modal-title">{t.relocateDialogTitle}</h3>

        <div className="relocation-body">
          <div className="restore-bundle-row">
            <span className="restore-bundle-key">{t.relocateSourceLabel}</span>
            <div className="restore-bundle-val">
              <input
                className="restore-bundle-input"
                type="text"
                value={sourcePath}
                onChange={(e) => setSourcePath(e.target.value)}
                placeholder="/Users/you/path/to/dir"
                spellCheck={false}
                disabled={running}
              />
              <div className="restore-bundle-actions-row">
                <button className="link-btn" onClick={pickDir} disabled={running}>
                  {t.relocatePickDir}
                </button>
                <button
                  className="link-btn"
                  onClick={revealSource}
                  disabled={!canReveal}
                  title={t.relocateReveal}
                >
                  {t.relocateReveal}
                </button>
              </div>
            </div>
          </div>

          {shownImpact && (
            <RelocationImpactBlock level={shownImpact.level} text={shownImpact.text} t={t} />
          )}

          <div className="restore-bundle-row">
            <span className="restore-bundle-key">{t.relocateModeLabel}</span>
            <div className="restore-bundle-val relocation-modes">
              {(
                [
                  ['tar', t.relocateModeTar, t.relocateModeTarDesc],
                  ['raw', t.relocateModeRaw, t.relocateModeRawDesc],
                  // 外置运行只对应用目录开放，预检确认后才出现这个选项
                  ...(preflight?.appDir ? [['link', t.relocateModeLink, t.relocateModeLinkDesc]] : [])
                ] as [RelocationStorageMode, string, string][]
              ).map(([value, label, desc]) => (
                <button
                  key={value}
                  type="button"
                  className={`relocation-mode ${mode === value ? 'active' : ''}`}
                  onClick={() => setMode(value)}
                  disabled={running}
                >
                  <span className="relocation-mode-title">{label}</span>
                  <span className="relocation-mode-desc">{desc}</span>
                </button>
              ))}
            </div>
          </div>

          {!hasColdDir && (
            <div className="warn-block">
              <strong>{t.relocateNoColdDir}</strong>
              <button className="link-btn" onClick={onOpenSettings}>
                {t.coldGoSettings}
              </button>
            </div>
          )}

          {hasColdDir && pathReady && checking && (
            <p className="muted relocation-checking">{t.relocateChecking}</p>
          )}

          {checkError && <div className="archive-error">{checkError}</div>}

          {preflight && (
            <>
              <div className="relocation-summary">
                <div className="relocation-summary-item">
                  <span className="relocation-summary-label">{t.relocateSizeLabel}</span>
                  <span className="relocation-summary-value">
                    {formatBytes(preflight.sizeBytes)}
                  </span>
                </div>
                <div className="relocation-summary-item">
                  <span className="relocation-summary-label">{t.relocateEntriesLabel}</span>
                  <span className="relocation-summary-value">{preflight.entryCount}</span>
                </div>
                {volume && (
                  <div className="relocation-summary-item">
                    <span className="relocation-summary-label">{t.relocateColdVolumeLabel}</span>
                    <span className="relocation-summary-value">
                      {volumeText || volume.mountPoint || '-'}
                    </span>
                  </div>
                )}
              </div>

              {preflight.insufficientSpace && (
                <div className="archive-error">
                  {t.relocateInsufficientSpace
                    .replace('{size}', formatBytes(preflight.sizeBytes))
                    .replace('{free}', formatBytes(volume?.freeBytes ?? 0))}
                </div>
              )}

              {needAck && (
                <div className="warn-block">
                  <strong>{t.relocateWarningsTitle}</strong>
                  <ul>
                    {warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                    {effectiveIrreplaceable && <li>{t.relocateIrreplaceableWarn}</li>}
                  </ul>
                </div>
              )}
            </>
          )}

          {needAck && preflight && (
            <label className="relocation-ack">
              <input
                type="checkbox"
                checked={ack}
                onChange={(e) => setAck(e.target.checked)}
                disabled={running}
              />
              {t.relocateAck}
            </label>
          )}

          {errMsg && <div className="archive-error">{errMsg}</div>}

          <p className="muted relocation-flow-note">{mode === 'link' ? t.relocateFlowNoteLink : t.relocateFlowNote}</p>
        </div>

        <div className="modal-actions">
          <button className="ghost-btn" onClick={onClose} disabled={running}>
            {t.cancel}
          </button>
          <button className="primary" onClick={run} disabled={!canSubmit}>
            {running ? t.relocateRunning : t.relocateConfirm}
          </button>
        </div>
      </div>
    </div>
  );
}

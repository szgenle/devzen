import type { RelocationImpactLevel, Messages } from '../utils/i18n';
import { IMPACT_LEVEL_KEY } from '../utils/i18n';

interface Props {
  level: RelocationImpactLevel;
  /** 搬走后的影响说明 */
  text: string;
  t: Messages;
}

/**
 * 「搬走后的影响」说明块：预设目录与应用安装目录共用。
 * 独立成组件是为了能在 SSR 冒烟测试里直接渲染（renderToString 不执行 effect）。
 */
export function RelocationImpactBlock({ level, text, t }: Props) {
  return (
    <div className={`relocation-impact is-${level}`}>
      <div className="relocation-impact-head">
        <span className="relocation-impact-title">{t.relocationImpactTitle}</span>
        <span className={`relocation-impact-tag is-${level}`}>{t[IMPACT_LEVEL_KEY[level]]}</span>
      </div>
      <p className="relocation-impact-text">{text}</p>
      <p className="relocation-impact-note">{t.relocationImpactQuitNote}</p>
    </div>
  );
}

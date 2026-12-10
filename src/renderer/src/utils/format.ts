/** 字节数 → 易读字符串 */
export function formatBytes(bytes: number): string {
  if (!bytes || bytes < 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  let v = bytes;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v >= 100 || i === 0 ? 0 : v >= 10 ? 1 : 2)} ${units[i]}`;
}

/** 时间戳 → "n 天前" / "刚刚"，支持中英文 */
export function formatRelative(ts: number | null, lang: 'zh' | 'en' = 'zh'): string {
  if (!ts) return '-';
  const diff = Date.now() - ts;
  const day = 24 * 3600 * 1000;

  if (lang === 'en') {
    if (diff < 60 * 1000) return 'just now';
    if (diff < 3600 * 1000) return `${Math.floor(diff / 60000)} min ago`;
    if (diff < day) return `${Math.floor(diff / 3600000)} hr ago`;
    if (diff < 30 * day) {
      const d = Math.floor(diff / day);
      return `${d} day${d > 1 ? 's' : ''} ago`;
    }
    if (diff < 365 * day) {
      const m = Math.floor(diff / (30 * day));
      return `${m} month${m > 1 ? 's' : ''} ago`;
    }
    const y = Math.floor(diff / (365 * day));
    return `${y} year${y > 1 ? 's' : ''} ago`;
  }

  if (diff < 60 * 1000) return '刚刚';
  if (diff < 3600 * 1000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < day) return `${Math.floor(diff / 3600000)} 小时前`;
  if (diff < 30 * day) return `${Math.floor(diff / day)} 天前`;
  if (diff < 365 * day) return `${Math.floor(diff / (30 * day))} 个月前`;
  return `${Math.floor(diff / (365 * day))} 年前`;
}

/** 截断长路径，保留首尾 */
export function shortenPath(p: string, max = 60): string {
  if (p.length <= max) return p;
  const head = p.slice(0, Math.floor(max / 2) - 2);
  const tail = p.slice(p.length - Math.floor(max / 2) + 1);
  return `${head}…${tail}`;
}

/**
 * 渲染层的「文件是否位于目录内」判断（不依赖 Node path）：
 * 统一斜杠、去掉目录尾部斜杠后做前缀匹配。只用于 UI 计数与提示，真正的边界校验在主进程。
 */
export function isPathInside(file: string, dir: string): boolean {
  const f = file.replace(/\\/g, '/');
  const d = dir.replace(/\\/g, '/').replace(/\/+$/, '');
  return f.startsWith(`${d}/`);
}

/** 提取 IPC 抛出的错误信息：剥掉 Electron 的 "Error invoking remote method 'X': Error: " 前缀 */
export function ipcErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.replace(/^Error invoking remote method '[^']*': (?:Error: )?/, '');
}

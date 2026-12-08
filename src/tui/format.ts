const BAR_WIDTH = 10;
const MINUTE_MS = 60_000;
const MINUTES_PER_DAY = 24 * 60;

export function formatBar(percent: number): string {
  const filled = Math.round((clampPercent(percent) / 100) * BAR_WIDTH);
  return "█".repeat(filled) + "░".repeat(BAR_WIDTH - filled);
}

export function formatDuration(ms: number): string {
  const minutes = Math.max(0, Math.floor(ms / MINUTE_MS));
  if (minutes < 60) {
    return `${minutes}m`;
  }

  const days = Math.floor(minutes / MINUTES_PER_DAY);
  const hours = Math.floor((minutes % MINUTES_PER_DAY) / 60);
  if (days === 0) {
    return `${hours}h${minutes % 60}m`;
  }
  if (days >= 10 || hours === 0) {
    return `${days}d`;
  }

  return `${days}d${hours}h`;
}

export function formatPercent(percent: number): string {
  return `${Math.round(clampPercent(percent))}%`;
}

function clampPercent(percent: number): number {
  return Math.min(100, Math.max(0, percent));
}

type Window = { count: number; resetAt: number };

const windows = new Map<string, Window>();
let lastCleanup = 0;

export function enforceRateLimit(identity: string, operation: string, limit: number, now = Date.now()): void {
  if (now - lastCleanup > 60_000) {
    for (const [key, window] of windows) {
      if (window.resetAt <= now) windows.delete(key);
    }
    lastCleanup = now;
  }

  const key = `${identity}:${operation}`;
  const current = windows.get(key);
  if (!current || current.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + 60_000 });
    return;
  }
  if (current.count >= limit) throw new Error("rate_limited");
  current.count += 1;
}

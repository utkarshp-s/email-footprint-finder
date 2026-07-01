interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();

export function getCachedValue<T>(key: string): T | null {
  const item = cache.get(key);

  if (!item) {
    return null;
  }

  if (item.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }

  return item.value as T;
}

export function setCachedValue<T>(key: string, value: T, ttlMs: number): void {
  cache.set(key, {
    value,
    expiresAt: Date.now() + ttlMs
  });
}

interface CacheEntry<T> {
  data: T;
  expiry: number;
}

const localMemoryCache = new Map<string, CacheEntry<any>>();
const DEFAULT_TTL_MS = 60 * 1000; // 1-minute cache duration

export function getCached<T>(key: string): T | null {
  const entry = localMemoryCache.get(key);
  if (!entry) return null;

  if (Date.now() > entry.expiry) {
    // Evict expired entries
    localMemoryCache.delete(key);
    return null;
  }
  return entry.data;
}

export function setCached<T>(key: string, data: T, ttlMs: number = DEFAULT_TTL_MS): void {
  localMemoryCache.set(key, {
    data,
    expiry: Date.now() + ttlMs
  });
}

export function invalidateCache(key: string): void {
  localMemoryCache.delete(key);
}

export function clearAllCache(): void {
  localMemoryCache.clear();
}

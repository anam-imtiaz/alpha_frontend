const TTL = 5 * 60 * 1000

interface Entry { data: unknown; exp: number }
const store = new Map<string, Entry>()

function pruneExpired() {
  const now = Date.now()
  store.forEach((v, k) => { if (now >= v.exp) store.delete(k) })
}

export function getCached<T>(key: string): T | null {
  pruneExpired()
  const e = store.get(key)
  return e && Date.now() < e.exp ? (e.data as T) : null
}

export function setCached<T>(key: string, data: T): T {
  store.set(key, { data, exp: Date.now() + TTL })
  return data
}

export function bustCache(...keys: string[]): void {
  keys.forEach(k => store.delete(k))
}

export function clearAllCache(): void {
  store.clear()
}

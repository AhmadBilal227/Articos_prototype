// Simple in-memory cache for screenshots using ArrayBuffer for Edge runtime compatibility
class ScreenshotCache {
  private cache: Map<string, { data: ArrayBuffer; timestamp: number }> = new Map()
  private maxAge = 3600000 // 1 hour in milliseconds
  private maxSize = 50 // Maximum number of entries

  get(url: string): ArrayBuffer | null {
    const entry = this.cache.get(url)
    if (!entry) return null
    
    // Check if cache is expired
    if (Date.now() - entry.timestamp > this.maxAge) {
      this.cache.delete(url)
      return null
    }
    
    return entry.data
  }

  set(url: string, data: ArrayBuffer): void {
    // Remove oldest entry if at capacity
    if (this.cache.size >= this.maxSize) {
      const oldestKey = Array.from(this.cache.entries())
        .sort(([, a], [, b]) => a.timestamp - b.timestamp)[0][0]
      this.cache.delete(oldestKey)
    }
    
    this.cache.set(url, {
      data,
      timestamp: Date.now()
    })
  }

  has(url: string): boolean {
    const entry = this.cache.get(url)
    if (!entry) return false
    
    // Check if cache is expired
    if (Date.now() - entry.timestamp > this.maxAge) {
      this.cache.delete(url)
      return false
    }
    
    return true
  }

  clear(): void {
    this.cache.clear()
  }
}

export const screenshotCache = new ScreenshotCache()
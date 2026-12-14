import type { LinkPreview } from '../domain/linkPreview'

/** Asks our own /api/preview for a store page's photo, title and price. Null when nothing usable came back. */
export async function fetchLinkPreview(url: string, signal?: AbortSignal): Promise<LinkPreview | null> {
  try {
    const res = await fetch(`/api/preview?url=${encodeURIComponent(url)}`, { signal })
    if (!res.ok) return null
    const data = (await res.json()) as Partial<LinkPreview>
    return { title: data.title ?? null, image: data.image ?? null, price: typeof data.price === 'number' ? data.price : null }
  } catch {
    return null
  }
}

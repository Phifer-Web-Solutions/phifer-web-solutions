import { ref, onMounted, onServerPrefetch, type Ref } from 'vue'
import { useSanityCache } from '@/stores/useSanityCache'

const projectId = import.meta.env.VITE_SANITY_PROJECT_ID
const dataset = import.meta.env.VITE_SANITY_DATASET || 'production'
const apiVersion = import.meta.env.VITE_SANITY_API_VERSION || '2024-01-01'

function buildUrl(query: string, params?: Record<string, unknown>): string {
  const base = `https://${projectId}.apicdn.sanity.io/v${apiVersion}/data/query/${dataset}`
  return withParams(base, query, params)
}

// Builds read Sanity's live API, not the CDN: a publish triggers a rebuild within
// seconds, and the CDN can still be serving the previous version at that moment.
function liveUrl(cdnUrl: string): string {
  return cdnUrl.replace('.apicdn.sanity.io', '.api.sanity.io')
}

function withParams(base: string, query: string, params?: Record<string, unknown>): string {
  const url = new URL(base)
  url.searchParams.set('query', query)
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(`$${key}`, JSON.stringify(value))
    }
  }
  return url.toString()
}

async function fetchResult<T>(url: string): Promise<T | null> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Sanity query failed: ${res.status}`)
  const json = await res.json()
  return (json.result ?? null) as T | null
}

// Build only: one request per query across all prerendered pages (site
// settings and navigation are on every page), and every page gets the same data.
const buildMemo = new Map<string, Promise<unknown>>()
function fetchAtBuild<T>(url: string): Promise<T | null> {
  if (!buildMemo.has(url)) buildMemo.set(url, fetchResult<T>(liveUrl(url)))
  return buildMemo.get(url) as Promise<T | null>
}

/**
 * Fetch data from Sanity (CDN API).
 *
 * At build time the result is fetched on the server and rendered into the
 * page's HTML, so visitors, search engines and the Health Check see the real
 * content. In the browser the page starts from that same data, then refetches
 * on mount so published Sanity edits appear without a rebuild.
 *
 * `onData` runs whenever data arrives (build, hydration and refetch), for
 * callers that copy results into a store.
 *
 * Returns null without fetching if VITE_SANITY_PROJECT_ID is not set,
 * allowing static defaults to show in the template.
 */
export function useSanity<T = unknown>(
  query: string,
  params?: Record<string, unknown>,
  onData?: (data: T) => void,
): { data: Ref<T | null>; loading: Ref<boolean>; error: Ref<string | null> } {
  const url = projectId ? buildUrl(query, params) : ''
  const cache = useSanityCache()
  const hasCached = !!url && Object.prototype.hasOwnProperty.call(cache.entries, url)

  const data = ref<T | null>(hasCached ? (cache.entries[url] as T | null) : null) as Ref<T | null>
  const loading = ref(!!url && !hasCached)
  const error = ref<string | null>(null)

  if (hasCached && data.value != null) onData?.(data.value)

  function apply(result: T | null) {
    data.value = result
    if (result != null) onData?.(result)
  }

  if (import.meta.env.SSR) {
    onServerPrefetch(async () => {
      if (!url) return
      try {
        const result = await fetchAtBuild<T>(url)
        cache.entries[url] = result
        apply(result)
      } catch (err) {
        // Render the page's fallbacks; the browser will try again on load.
        console.warn(`[useSanity] build-time fetch failed: ${err instanceof Error ? err.message : err}`)
      } finally {
        loading.value = false
      }
    })
  } else {
    onMounted(async () => {
      if (!url) {
        loading.value = false
        return
      }
      try {
        const result = await fetchResult<T>(url)
        cache.entries[url] = result
        apply(result)
      } catch (err) {
        // Keep prerendered content if there is any; only surface the error when there's nothing to show.
        if (data.value == null) error.value = err instanceof Error ? err.message : String(err)
      } finally {
        loading.value = false
      }
    })
  }

  return { data, loading, error }
}

import { computed, type Ref } from 'vue'
import { useSanity } from './useSanity'

/**
 * Fetches published projects of a given Sanity document type.
 * Current clients first (past clients last), then featured, then newest.
 * Prerendered at build time like every useSanity query.
 */
export function useProjects(documentType: string): {
  projects: Ref<any[]>
  loading: Ref<boolean>
  error: Ref<string | null>
} {
  const { data, loading, error } = useSanity<any[]>(
    `*[_type == $type && !(_id in path("drafts.**"))] | order((coalesce(clientStatus, "current") == "past") asc, coalesce(featured, false) desc, _createdAt desc) { title, "slug": slug.current, category, description, image, imageAlt, logo, featured, "past": clientStatus == "past" }`,
    { type: documentType },
  )
  const projects = computed(() => data.value || [])
  return { projects, loading, error }
}

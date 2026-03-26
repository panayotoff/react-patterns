/**
 * QUERY KEY FACTORY
 *
 * All cache keys for a domain live in one object.
 * Each level is a function so the shape is always consistent.
 *
 * Why functions, not plain strings?
 *   queryClient.invalidateQueries({ queryKey: userKeys.all() })
 *   → busts every query that starts with ["users"]
 *   queryClient.invalidateQueries({ queryKey: userKeys.lists() })
 *   → busts only list queries, detail cache stays warm
 *
 * In a monorepo / microfrontend, prefix with the package name:
 *   ["@mf/users", "list", filters]
 * so keys never collide across MF bundles sharing one QueryClient.
 */

export const userKeys = {
  /** ["users"] — invalidate everything about users */
  all:     ()         => ["users"]                           as const,

  /** ["users", "list"] — parent of all list variants */
  lists:   ()         => [...userKeys.all(), "list"]         as const,

  /** ["users", "list", filters] — one cache entry per filter combo */
  list:    (f = {})   => [...userKeys.lists(), f]            as const,

  /** ["users", "detail"] — parent of all detail variants */
  details: ()         => [...userKeys.all(), "detail"]       as const,

  /** ["users", "detail", id] — one entry per user */
  detail:  (id: string) => [...userKeys.details(), id]       as const,
};

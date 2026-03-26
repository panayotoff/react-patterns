/**
 * API HOOKS — React Query wrappers
 *
 * Three layers, each with a single responsibility:
 *
 *  useApiProxy()          → get the low-level proxy from context
 *  useApi()               → bind proxy to adapter functions (via partial)
 *  useUsers(api)          → useQuery with correct key + queryFn
 *  useUpdateUser(api)     → useMutation with correct invalidation strategy
 *
 * Notice: query hooks receive `api` as a parameter, not from context.
 * This makes the dependency explicit and the hooks unit-testable without
 * a React context tree — just pass a mock api object.
 */

import { createContext, useContext, useMemo, type PropsWithChildren } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createApiProxy, type ApiProxy } from "./proxy";
import { getUsers, getUserById, updateUser } from "./adapter";
import { userKeys } from "./query-keys";
import type { User } from "./core";

// ─── ApiProxy context ─────────────────────────────────────────────────────────
// Provides basePath (e.g. "https://api.example.com") so adapter code never
// hardcodes it. In tests, swap the provider to inject a mock proxy.

const ApiContext = createContext<{ basePath?: string }>({});

export function ApiGatewayProvider({
  basePath,
  children,
}: PropsWithChildren<{ basePath?: string }>) {
  const value = useMemo(() => ({ basePath }), [basePath]);
  return <ApiContext.Provider value={value}>{children}</ApiContext.Provider>;
}

export function useApiProxy(): ApiProxy {
  const { basePath } = useContext(ApiContext);
  return useMemo(() => createApiProxy({ basePath }), [basePath]);
}

// ─── Api interface + useApi ───────────────────────────────────────────────────

export interface Api {
  getUsers:    ()           => Promise<User[]>;
  getUserById: (id: string) => Promise<User>;
  updateUser:  (id: string, patch: Partial<Pick<User, "name" | "role">>) => Promise<User>;
}

/**
 * Binds the proxy to each adapter function using partial application.
 * Result is a stable, plain Api object — no React, no hooks inside.
 *
 * Equivalent to lodash/partial but written inline to avoid the dep:
 *   partial(getUsers, proxy)  ≡  () => getUsers(proxy)
 */
export function useApi(): Api {
  const proxy = useApiProxy();
  return useMemo(
    () => ({
      getUsers:    ()         => getUsers(proxy),
      getUserById: (id)       => getUserById(proxy, id),
      updateUser:  (id, patch) => updateUser(proxy, id, patch),
    }),
    [proxy]
  );
}

// ─── Query hooks — receive api as a parameter ─────────────────────────────────

export function useUsers(api: Api) {
  return useQuery({
    queryKey: userKeys.list(),
    queryFn:  () => api.getUsers(),
    staleTime: 10_000,
  });
}

export function useUser(api: Api, id: string) {
  return useQuery({
    queryKey: userKeys.detail(id),
    queryFn:  () => api.getUserById(id),
    staleTime: 30_000,
    enabled:  !!id,
  });
}

// ─── Mutation hook ────────────────────────────────────────────────────────────

export function useUpdateUser(api: Api) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Pick<User, "name" | "role">> }) =>
      api.updateUser(id, patch),
    onSuccess: (updated) => {
      // Write updated value directly into the detail slot — no refetch needed
      queryClient.setQueryData(userKeys.detail(updated.id), updated);
      // Mark all list queries stale — they'll refetch when next rendered
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
    },
  });
}

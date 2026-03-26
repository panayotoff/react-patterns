/**
 * DATA FETCHING PATTERN — React Query + ApiProxy + Adapter + Key Factory
 *
 * Full architecture:
 *
 *   createApiProxy()          Low-level fetch wrapper. Handles base URL, auth
 *        ↓                    headers, error normalisation. No domain knowledge.
 *   adapter functions         Pure async functions: (proxy, ...args) → domain type.
 *        ↓                    Responsible for decoding raw API shapes.
 *   useApi()                  Binds proxy to adapters via partial application.
 *        ↓                    Returns a plain Api object (no React inside).
 *   useUsers(api)             Thin useQuery wrapper. Owns the key + staleTime.
 *   useUpdateUser(api)        useMutation wrapper. Owns the invalidation strategy.
 */

import { createContext, useContext, useMemo, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ApiProxy } from "./proxy";
import { getUsers, getUserById, updateUser } from "./adapter";
import { userKeys } from "./query-keys";
import { useUsers, useUser, useUpdateUser, type Api } from "./api.tsx";
import { UserStatus } from "./core";
import { mockProxy } from "./mock-proxy";

// ─── Inject the mock proxy for this demo ─────────────────────────────────────
// In production: <ApiGatewayProvider basePath="https://api.example.com">
// In this demo:  ProxyContext.Provider value={mockProxy}

const ProxyContext = createContext<ApiProxy>(mockProxy);

function useApi(): Api {
  const proxy = useContext(ProxyContext);
  return useMemo(
    () => ({
      getUsers:    ()          => getUsers(proxy),
      getUserById: (id)        => getUserById(proxy, id),
      updateUser:  (id, patch) => updateUser(proxy, id, patch),
    }),
    [proxy]
  );
}

// ─── Each demo gets its own QueryClient so caches don't bleed between sections

function ScopedQueryProvider({ children }: { children: React.ReactNode }) {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

// ─── Demo A: User list ────────────────────────────────────────────────────────

function UserListDemo() {
  const api = useApi();
  const { data, isLoading, isError, dataUpdatedAt } = useUsers(api);

  if (isLoading) return <p className="hint">Loading…</p>;
  if (isError)   return <p className="hint" style={{ color: "red" }}>Error loading users</p>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {data?.map((user) => (
        <div key={user.id} className="user-card">
          <span className="user-avatar">{user.avatar}</span>
          <div>
            <strong>{user.name}</strong>
            <div style={{ fontSize: 12, color: "#6b7280" }}>
              {user.role} — {user.status}
            </div>
          </div>
        </div>
      ))}
      <p className="hint">Updated: {new Date(dataUpdatedAt).toLocaleTimeString()}</p>
    </div>
  );
}

// ─── Demo B: Detail + mutation ─────────────────────────────────────────────────

const STATUS_COLORS: Record<UserStatus, string> = {
  [UserStatus.Active]:   "#16a34a",
  [UserStatus.Inactive]: "#6b7280",
  [UserStatus.Invited]:  "#d97706",
};

function UserDetailDemo() {
  const api = useApi();
  const [selectedId, setSelectedId] = useState("1");
  const [editName, setEditName] = useState("");
  const [editing, setEditing] = useState(false);

  const { data: users } = useUsers(api);
  const { data: user, isLoading } = useUser(api, selectedId);
  const update = useUpdateUser(api);

  return (
    <div style={{ display: "flex", gap: 16 }}>
      {/* User selector */}
      <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 100 }}>
        {users?.map((u) => (
          <button
            key={u.id}
            className={`btn ${selectedId === u.id ? "btn--active" : ""}`}
            onClick={() => { setSelectedId(u.id); setEditing(false); }}
            style={{ justifyContent: "flex-start", gap: 6 }}
          >
            {u.avatar} {u.name}
          </button>
        ))}
      </div>

      {/* Detail panel */}
      <div className="demo-box" style={{ flex: 1 }}>
        {isLoading ? (
          <p className="hint">Loading detail…</p>
        ) : user ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 32 }}>{user.avatar}</span>
              <div>
                {editing ? (
                  <input
                    className="input-field"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    autoFocus
                  />
                ) : (
                  <strong style={{ fontSize: 16 }}>{user.name}</strong>
                )}
                <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>
                  {user.role} · joined {user.joinedAt.getFullYear()}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{
                fontSize: 12, fontWeight: 600,
                color: STATUS_COLORS[user.status],
              }}>
                ● {user.status}
              </span>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {editing ? (
                <>
                  <button
                    className="btn btn--primary"
                    disabled={update.isPending}
                    onClick={() => {
                      update.mutate(
                        { id: user.id, patch: { name: editName } },
                        { onSuccess: () => setEditing(false) }
                      );
                    }}
                  >
                    {update.isPending ? "Saving…" : "Save"}
                  </button>
                  <button className="btn" onClick={() => setEditing(false)}>Cancel</button>
                </>
              ) : (
                <button className="btn" onClick={() => { setEditing(true); setEditName(user.name); }}>
                  Edit name
                </button>
              )}
            </div>
            <p className="hint" style={{ margin: 0 }}>
              Saving writes directly to the detail cache, then invalidates the
              list — you'll see the list re-fetch while the detail stays instant.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ─── Architecture diagram ─────────────────────────────────────────────────────

function ArchDiagram() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {[
        {
          file: "proxy.ts",
          role: "ApiProxy",
          note: "createApiProxy({ basePath }) → async (path, opts) => Response. Injects auth header, throws ApiProxyError on non-2xx.",
          color: "#eff6ff",
          border: "#bfdbfe",
          text: "#1e3a5f",
        },
        {
          file: "adapter.ts",
          role: "Adapter + Decoder",
          note: "getUsers(proxy), getUserById(proxy, id) — pure async functions. Decode raw API shapes (snake_case, strings) → domain types.",
          color: "#f0fdf4",
          border: "#bbf7d0",
          text: "#14532d",
        },
        {
          file: "query-keys.ts",
          role: "Key Factory",
          note: 'userKeys.all() → ["users"]. userKeys.detail(id) → ["users","detail",id]. Invalidate a parent to bust all children.',
          color: "#fefce8",
          border: "#fde68a",
          text: "#713f12",
        },
        {
          file: "api.ts",
          role: "useApi() + query hooks",
          note: "useApi() binds proxy to adapters. useUsers(api), useUser(api, id) own the key + staleTime. useUpdateUser(api) owns invalidation.",
          color: "#fdf4ff",
          border: "#e9d5ff",
          text: "#4c1d95",
        },
      ].map(({ file, role, note, color, border, text }) => (
        <div key={file} style={{
          background: color,
          border: `1px solid ${border}`,
          borderRadius: 8,
          padding: "10px 14px",
          display: "flex",
          gap: 12,
          alignItems: "flex-start",
        }}>
          <div style={{ minWidth: 130 }}>
            <code style={{ fontSize: 12, color: text, background: "none", padding: 0 }}>{file}</code>
            <div style={{ fontSize: 11, fontWeight: 700, color: text, marginTop: 2, opacity: 0.7 }}>
              {role}
            </div>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: text, lineHeight: 1.5 }}>{note}</p>
        </div>
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Tab = "arch" | "list" | "detail";

export function DataFetchingDemo() {
  const [tab, setTab] = useState<Tab>("arch");
  return (
    <ProxyContext.Provider value={mockProxy}>
      <div>
        <div className="conv-tabs" style={{ marginBottom: 20 }}>
          {(["arch", "list", "detail"] as Tab[]).map((t) => (
            <button
              key={t}
              className={`conv-tab ${tab === t ? "conv-tab--active" : ""}`}
              onClick={() => setTab(t)}
            >
              {{ arch: "Architecture", list: "useUsers demo", detail: "useUser + mutation" }[t]}
            </button>
          ))}
        </div>

        {tab === "arch" && <ArchDiagram />}
        {tab === "list" && (
          <ScopedQueryProvider>
            <UserListDemo />
          </ScopedQueryProvider>
        )}
        {tab === "detail" && (
          <ScopedQueryProvider>
            <UserDetailDemo />
          </ScopedQueryProvider>
        )}
      </div>
    </ProxyContext.Provider>
  );
}

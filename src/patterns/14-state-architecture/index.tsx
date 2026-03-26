/**
 * STATE ARCHITECTURE
 *
 * Every piece of state in a frontend app belongs to one of seven categories.
 * Putting state in the wrong category is the root cause of most "state bugs":
 * stale data, unnecessary re-renders, hard-to-test components, and sync issues.
 *
 * The seven categories and their canonical homes:
 *
 *  Local      → useState / useReducer inside the component
 *  Shared     → context, lifted state, or a global store (Zustand, Jotai)
 *  Server     → React Query / SWR — the server is the source of truth
 *  URL        → useSearchParams / router params — shareable, bookmarkable
 *  Form       → react-hook-form / uncontrolled refs — isolated from app state
 *  Derived    → computed inline — never stored (see pattern 13)
 *  Persistent → localStorage / IndexedDB — survives page reload
 */

import { useState, useReducer, useRef } from "react";

// ─── Shared primitives ─────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rule" style={{ marginBottom: 0 }}>
      <h4 className="rule__title">{title}</h4>
      <div style={{ padding: "14px 16px" }}>{children}</div>
    </div>
  );
}

function Tag({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span style={{
      display: "inline-block", padding: "2px 10px", borderRadius: 999,
      fontSize: 11, fontWeight: 700, letterSpacing: ".04em",
      background: color + "22", border: `1px solid ${color}55`, color,
    }}>
      {children}
    </span>
  );
}

// ─── Category reference table ─────────────────────────────────────────────────

const CATEGORIES = [
  {
    name: "Local",
    tag: "#6366f1",
    home: "useState / useReducer",
    description: "UI-only state that no other component cares about.",
    examples: ["is dropdown open", "active tab index", "form field focus"],
    doCode: `const [isOpen, setIsOpen] = useState(false);`,
    dontCode: `// Don't lift to context or global store just because\n// "other components might need it someday"`,
  },
  {
    name: "Shared",
    tag: "#8b5cf6",
    home: "Context / lifted state / Zustand / Jotai",
    description: "State owned by the app that multiple components read or mutate.",
    examples: ["current user", "theme", "shopping cart", "modal stack"],
    doCode: `// Context for low-frequency shared state (theme, auth)\nconst ThemeCtx = createContext("light");\n\n// Zustand for high-frequency or complex shared state\nconst useCartStore = create((set) => ({ items: [], add: ... }));`,
    dontCode: `// Don't use context for fast-changing state (every keystroke)\n// — it re-renders every subscriber on every change`,
  },
  {
    name: "Server",
    tag: "#10b981",
    home: "React Query / SWR",
    description: "Remote data fetched from an API. The server is the source of truth — your client holds a cache, not a copy.",
    examples: ["user profile", "product list", "notifications"],
    doCode: `const { data } = useQuery({\n  queryKey: userKeys.detail(id),\n  queryFn:  () => api.users.getById(id),\n  staleTime: 30_000,\n});\n// Cache is invalidated on mutation, not manually synced`,
    dontCode: `// Don't copy server data into useState and then try\n// to keep them in sync — the cache IS the state`,
  },
  {
    name: "URL",
    tag: "#f59e0b",
    home: "useSearchParams / router params",
    description: "State that the user should be able to bookmark, share, or navigate back to.",
    examples: ["search query", "active filters", "page number", "selected tab (shareable)"],
    doCode: `const [params, setParams] = useSearchParams();\nconst query = params.get("q") ?? "";\n// Back button, bookmarks, and sharing all work for free`,
    dontCode: `// Don't put filters in useState if the user expects\n// the URL to reflect what they're looking at`,
  },
  {
    name: "Form",
    tag: "#ec4899",
    home: "react-hook-form / uncontrolled refs",
    description: "Ephemeral input values that only matter at submit time. Keep them out of React state to avoid per-keystroke re-renders.",
    examples: ["text inputs", "checkboxes", "file uploads", "multi-step forms"],
    doCode: `const { register, handleSubmit } = useForm();\n// Inputs are uncontrolled — no re-render per keystroke\n// Validation runs on blur or submit, not on change`,
    dontCode: `// Don't put every input field in useState unless\n// the UI reacts to changes in real-time (search autocomplete)`,
  },
  {
    name: "Derived",
    tag: "#3b82f6",
    home: "Computed inline (useMemo if expensive)",
    description: "Any value computable from existing state. Storing it is a bug waiting to happen.",
    examples: ["cart total", "is form valid", "filtered list", "selected item from list by id"],
    doCode: `// Always correct, zero maintenance\nconst total = items.reduce((s, i) => s + i.price * i.qty, 0);\nconst isValid = email.includes("@") && name.length > 1;`,
    dontCode: `// Two sources of truth — they will drift\nconst [total, setTotal] = useState(0);\n// Now every mutation must remember to call setTotal`,
  },
  {
    name: "Persistent",
    tag: "#6b7280",
    home: "localStorage / IndexedDB / cookie",
    description: "State that should survive a page reload. Sync carefully — localStorage is synchronous and has no reactivity.",
    examples: ["theme preference", "auth token", "draft content", "dismissed banners"],
    doCode: `function useLocalStorage<T>(key: string, initial: T) {\n  const [value, setValue] = useState<T>(() => {\n    try { return JSON.parse(localStorage.getItem(key) ?? "") ?? initial; }\n    catch { return initial; }\n  });\n  const set = (v: T) => { setValue(v); localStorage.setItem(key, JSON.stringify(v)); };\n  return [value, set] as const;\n}`,
    dontCode: `// Don't read localStorage directly in render — it's synchronous\n// and blocks painting. Initialise once in useState's lazy init.`,
  },
];

function CategoryTab() {
  const [active, setActive] = useState(0);
  const cat = CATEGORIES[active];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Category selector */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {CATEGORIES.map((c, i) => (
          <button
            key={c.name}
            className="btn"
            style={{
              borderColor: active === i ? c.tag : undefined,
              background: active === i ? c.tag + "11" : undefined,
              color: active === i ? c.tag : undefined,
              fontWeight: active === i ? 700 : undefined,
            }}
            onClick={() => setActive(i)}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Detail card */}
      <div className="rule">
        <div className="rule__title" style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Tag color={cat.tag}>{cat.name} state</Tag>
          <span style={{ color: "#6b7280", fontWeight: 400 }}>{cat.home}</span>
        </div>
        <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 12 }}>
          <p className="conv-note" style={{ margin: 0 }}>{cat.description}</p>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 6 }}>
              Examples
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {cat.examples.map((e) => (
                <span key={e} style={{
                  fontSize: 12, background: "#f3f4f6", border: "1px solid #e5e7eb",
                  borderRadius: 4, padding: "2px 8px", color: "#374151",
                }}>
                  {e}
                </span>
              ))}
            </div>
          </div>
          <div className="compare">
            <div className="compare__col compare__col--do">
              <div className="compare__label">✓ Do</div>
              <pre className="codeblock codeblock--do">{cat.doCode}</pre>
            </div>
            <div className="compare__col compare__col--dont">
              <div className="compare__label">✗ Don't</div>
              <pre className="codeblock codeblock--dont">{cat.dontCode}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Decision tree ────────────────────────────────────────────────────────────

function DecisionTab() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <pre className="codeblock codeblock--tree">{`Where does this state live?

Does it come from the server?
  yes → React Query / SWR (Server state)
  no  ↓

Should it survive a page reload?
  yes → localStorage / cookie (Persistent state)
  no  ↓

Can it be computed from existing state?
  yes → compute inline, don't store (Derived state)
  no  ↓

Should it be bookmarkable / shareable?
  yes → URL params / router state (URL state)
  no  ↓

Is it an input field that only matters at submit?
  yes → react-hook-form / uncontrolled ref (Form state)
  no  ↓

Does more than one component need it?
  yes → lift / context / global store (Shared state)
  no  → useState / useReducer (Local state)`}</pre>

      <div className="demo-box">
        <h4>The most common mistakes</h4>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[
            { mistake: "Putting server data in useState", fix: "Use React Query — the cache IS the state" },
            { mistake: "Storing computed values (totals, validity)", fix: "Compute inline — two sources of truth diverge" },
            { mistake: "Lifting state higher than needed", fix: "Start local; lift only when a second consumer appears" },
            { mistake: "Filters/search in useState instead of URL", fix: "URL state gives back-button and sharing for free" },
            { mistake: "Controlled inputs for every field", fix: "Form state is ephemeral — use react-hook-form or refs" },
          ].map(({ mistake, fix }) => (
            <div key={mistake} style={{ display: "flex", gap: 12, fontSize: 13 }}>
              <span style={{ color: "#ef4444", flexShrink: 0 }}>✗</span>
              <div>
                <div style={{ color: "#374151" }}>{mistake}</div>
                <div style={{ color: "#6b7280", marginTop: 2 }}>→ {fix}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Live colocation demo ─────────────────────────────────────────────────────

function useLocalStorageDemo(key: string, initial: string) {
  const [value, setValue] = useState(() => {
    try { return localStorage.getItem(key) ?? initial; }
    catch { return initial; }
  });
  const set = (v: string) => { setValue(v); localStorage.setItem(key, v); };
  return [value, set] as const;
}

function LiveDemo() {
  const [localCount, setLocalCount] = useState(0);
  const [persistedName, setPersistedName] = useLocalStorageDemo("demo-name", "");

  // Derived — not stored
  const greeting = persistedName.trim()
    ? `Hello, ${persistedName}!`
    : "Enter your name below.";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="demo-grid">
        <div className="demo-box">
          <h4><Tag color="#6366f1">Local</Tag> — click counter</h4>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
            <button className="btn" onClick={() => setLocalCount((c) => c + 1)}>+1</button>
            <strong>{localCount}</strong>
          </div>
          <p className="hint" style={{ marginTop: 8 }}>Resets on page reload.</p>
        </div>
        <div className="demo-box">
          <h4><Tag color="#6b7280">Persistent</Tag> — remembered name</h4>
          <input
            className="input-field"
            value={persistedName}
            onChange={(e) => setPersistedName(e.target.value)}
            placeholder="Your name…"
            style={{ marginTop: 8, display: "block", width: "100%" }}
          />
          <p className="hint" style={{ marginTop: 8 }}>Survives page reload (localStorage).</p>
        </div>
      </div>
      <div className="demo-box">
        <h4><Tag color="#3b82f6">Derived</Tag> — computed from persistent name</h4>
        <p style={{ margin: 0, fontSize: 14, color: "#374151" }}>{greeting}</p>
        <p className="hint" style={{ marginTop: 6 }}>
          <code>greeting</code> is never stored — computed from <code>persistedName</code> on every render.
        </p>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Tab = "categories" | "decision" | "live";

export function StateArchitectureDemo() {
  const [tab, setTab] = useState<Tab>("categories");
  return (
    <div>
      <div className="conv-tabs">
        {(["categories", "decision", "live"] as Tab[]).map((t) => (
          <button
            key={t}
            className={`conv-tab ${tab === t ? "conv-tab--active" : ""}`}
            onClick={() => setTab(t)}
          >
            {{ categories: "7 state categories", decision: "Decision tree", live: "Live demo" }[t]}
          </button>
        ))}
      </div>
      {tab === "categories" && <CategoryTab />}
      {tab === "decision"   && <DecisionTab />}
      {tab === "live"       && <LiveDemo />}
    </div>
  );
}

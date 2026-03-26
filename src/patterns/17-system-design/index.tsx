/**
 * SYSTEM DESIGN FOR FRONTEND
 *
 * Frontend system design is about making decisions that remain correct as the
 * application grows: from one page to fifty, one engineer to twenty.
 *
 * The questions you should be able to answer before writing any code:
 *
 *   Where does this feature's state live, and who owns it?
 *   What is the module boundary? What does this feature export?
 *   How does data flow from the API to the rendered pixel?
 *   What are the failure modes, and how are they handled?
 *   How does this change at 10x scale (users, data, engineers)?
 *
 * This page collects the architectural patterns and trade-offs that appear
 * in frontend system design interviews and production codebases.
 */

import { useState } from "react";

function Rule({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rule">
      <h4 className="rule__title">{title}</h4>
      <div style={{ padding: "14px 16px" }}>{children}</div>
    </div>
  );
}

// ─── 1. Data flow ─────────────────────────────────────────────────────────────

function DataFlowTab() {
  return (
    <div className="conv-section">
      <Rule title="Unidirectional data flow — the foundational constraint">
        <p className="conv-note">
          Data flows down (props). Events flow up (callbacks). This asymmetry
          makes the application predictable: you can always trace where a value
          came from and who can change it.
        </p>
        <pre className="codeblock codeblock--tree">{`State owner (App / store / React Query cache)
    │
    │  props (data flows down)
    ▼
Parent component
    │
    │  props
    ▼
Child component
    │
    │  callback / event (events flow up)
    ▲
    │  dispatch / setState / mutate
State owner

Violation examples:
  ✗ Child directly mutates a prop
  ✗ Child reaches into a sibling's DOM
  ✗ Two components each hold a copy of the same truth`}</pre>
      </Rule>

      <Rule title="Full data flow for a real feature">
        <p className="conv-note">
          Trace the path from user interaction to screen update for any feature.
          If you can't trace it, the architecture is unclear.
        </p>
        <pre className="codeblock codeblock--anatomy">{`User clicks "Edit name"
    ↓
setEditing(true)              [local state — InputStateless pattern]
    ↓
User types in <Input>
    ↓
dispatch({ type: "SET_NAME", value })   [form state — useReducer]
    ↓
User clicks "Save"
    ↓
mutate({ id, patch })         [React Query useMutation]
    ↓
POST /api/users/:id           [ApiProxy — handles auth, error]
    ↓
decodeUser(response)          [Adapter — raw → domain type]
    ↓
queryClient.setQueryData(     [Cache update — no refetch]
  userKeys.detail(id), user
)
queryClient.invalidateQueries( [List refetches in background]
  { queryKey: userKeys.lists() }
)
    ↓
React re-renders with new cache value
    ↓
Pixel on screen updated`}</pre>
      </Rule>

      <Rule title="Optimistic updates — show the result before the server confirms">
        <p className="conv-note">
          For mutations that are very likely to succeed (rename, toggle),
          update the UI immediately and roll back on error. The user perceives
          zero latency.
        </p>
        <pre className="codeblock codeblock--do">{`useMutation({
  mutationFn: ({ id, name }) => api.users.update(id, { name }),

  onMutate: async ({ id, name }) => {
    // 1. Cancel in-flight queries to avoid overwriting optimistic update
    await queryClient.cancelQueries({ queryKey: userKeys.detail(id) });

    // 2. Snapshot previous value for rollback
    const previous = queryClient.getQueryData(userKeys.detail(id));

    // 3. Optimistically update
    queryClient.setQueryData(userKeys.detail(id), (old) => ({ ...old, name }));

    return { previous }; // passed to onError
  },

  onError: (_err, { id }, context) => {
    // 4. Roll back on failure
    queryClient.setQueryData(userKeys.detail(id), context?.previous);
  },

  onSettled: ({ id }) => {
    // 5. Sync with server after success or failure
    queryClient.invalidateQueries({ queryKey: userKeys.detail(id) });
  },
})`}</pre>
      </Rule>
    </div>
  );
}

// ─── 2. Scalability ───────────────────────────────────────────────────────────

function ScalabilityTab() {
  return (
    <div className="conv-section">
      <Rule title="Feature-first modularity — the unit of scale is a feature">
        <p className="conv-note">
          As the team grows, features should be independently developable,
          testable, and deployable. The module boundary (index.ts) is the
          contract between teams.
        </p>
        <pre className="codeblock codeblock--tree">{`src/
  features/
    users/           ← Team A owns this
      index.ts       ← public API: what other features can import
      UserCard.tsx
      useUser.ts
      api/
        ...
    invoices/        ← Team B owns this
      index.ts
      InvoiceTable.tsx
      useInvoices.ts
      api/
        ...
    dashboard/       ← Team C — composes users + invoices
      index.ts
      DashboardPage.tsx   imports from @/features/users and @/features/invoices
                          via their public APIs only`}</pre>
      </Rule>

      <Rule title="Shared vs. feature-local — the colocation ladder">
        <p className="conv-note">
          Everything starts local. It moves up the ladder only when a second
          consumer actually appears — not "might appear".
        </p>
        <pre className="codeblock codeblock--tree">{`Level 1: inline in a component         (one component uses it)
Level 2: sibling file in the feature    (two components in same feature)
Level 3: feature's index.ts export     (another feature needs it)
Level 4: src/shared/ or src/components/ (3+ features need it)
Level 5: separate package (monorepo)    (multiple apps need it)

Jump levels only when a real second consumer appears.
"Other teams might need it" is not a consumer.`}</pre>
      </Rule>

      <Rule title="Avoiding the global store trap">
        <p className="conv-note">
          Global state is easy to read, hard to reason about. Before reaching
          for Zustand/Redux, ask whether the state actually needs to be global.
        </p>
        <div className="compare">
          <div className="compare__col compare__col--do">
            <div className="compare__label">✓ Right tool per state type</div>
            <pre className="codeblock codeblock--do">{`Server data     → React Query
URL-derived     → useSearchParams
Per-page state  → useState in the page component
App-wide thin   → context (theme, auth user)
Complex shared  → Zustand (e.g., multi-tab wizard)`}</pre>
          </div>
          <div className="compare__col compare__col--dont">
            <div className="compare__label">✗ Everything in Redux/Zustand</div>
            <pre className="codeblock codeblock--dont">{`store.users      ← should be React Query
store.filters    ← should be URL params
store.formState  ← should be react-hook-form
store.isMenuOpen ← should be local useState
// Global store becomes a kitchen sink.
// Every action affects everything.`}</pre>
          </div>
        </div>
      </Rule>
    </div>
  );
}

// ─── 3. Design trade-offs ─────────────────────────────────────────────────────

const TRADEOFFS = [
  {
    decision: "Controlled vs. uncontrolled inputs",
    controlled: { label: "Controlled (useState per field)", pros: ["React-driven validation", "Real-time derived state (search as you type)", "Programmatic reset"], cons: ["Re-render per keystroke", "More boilerplate", "Performance risk at scale"] },
    uncontrolled: { label: "Uncontrolled (react-hook-form / refs)", pros: ["Zero re-renders while typing", "Less code for large forms", "Native browser validation"], cons: ["Harder to compute real-time derived state", "Ref-based access feels less declarative"] },
  },
  {
    decision: "Context vs. prop drilling vs. global store",
    controlled: { label: "Prop drilling", pros: ["Explicit, traceable", "No re-render overhead", "Easy to test"], cons: ["Verbose at > 2 levels", "Refactoring touches many files"] },
    uncontrolled: { label: "Context / global store", pros: ["Clean component API", "No threading through intermediate components"], cons: ["Implicit dependency", "Context re-renders all subscribers", "Global store can become a kitchen sink"] },
  },
  {
    decision: "Client-side rendering vs. SSR",
    controlled: { label: "CSR (Vite / CRA)", pros: ["Simple deployment (static CDN)", "Rich interactivity", "No server needed"], cons: ["Slow first paint (blank page)", "Bad SEO without additional work", "All JS loaded upfront"] },
    uncontrolled: { label: "SSR / SSG (Next.js)", pros: ["Fast first paint", "Good SEO", "Streaming with React Server Components"], cons: ["More complex deployment", "Server/client hydration mismatch risk", "Mental model overhead"] },
  },
];

function TradeoffsTab() {
  const [active, setActive] = useState(0);
  const t = TRADEOFFS[active];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {TRADEOFFS.map((tr, i) => (
          <button
            key={tr.decision}
            className={`btn ${active === i ? "btn--active" : ""}`}
            onClick={() => setActive(i)}
            style={{ fontSize: 12 }}
          >
            {tr.decision}
          </button>
        ))}
      </div>

      <div className="compare">
        {[t.controlled, t.uncontrolled].map((side) => (
          <div key={side.label} className="compare__col" style={{ padding: "12px 16px" }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: "#374151", marginBottom: 10 }}>
              {side.label}
            </div>
            <div style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#15803d", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 4 }}>
                Pros
              </div>
              {side.pros.map((p) => (
                <div key={p} style={{ fontSize: 13, color: "#374151", padding: "2px 0" }}>✓ {p}</div>
              ))}
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#b91c1c", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 4 }}>
                Cons
              </div>
              {side.cons.map((c) => (
                <div key={c} style={{ fontSize: 13, color: "#374151", padding: "2px 0" }}>✗ {c}</div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 4. Interview framework ───────────────────────────────────────────────────

function InterviewTab() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="demo-box">
        <h4>How to approach a frontend system design question</h4>
        <pre className="codeblock codeblock--tree">{`1. CLARIFY REQUIREMENTS (2-3 min)
   – What does the user need to do? (CRUD? real-time? offline?)
   – Scale: DAU, data volume, team size
   – Constraints: SSR required? Mobile? Accessibility?

2. HIGH-LEVEL ARCHITECTURE (3-5 min)
   – Sketch the component tree (not every component, key boundaries)
   – Where does data come from? (API, WebSocket, local)
   – How does data flow? (unidirectional, optimistic, cache)

3. STATE DESIGN (5-7 min)
   – Categorise each piece: local / shared / server / URL / form / derived
   – What is the source of truth for each?
   – Who can mutate it?

4. DATA FETCHING (3-5 min)
   – Query key strategy
   – Caching and invalidation
   – Optimistic updates (if appropriate)
   – Error and loading states

5. PERFORMANCE (2-3 min)
   – What are the render hot paths?
   – Code splitting strategy
   – Any virtualisation needed?

6. TRADE-OFFS (ongoing)
   – Explicitly name what you're sacrificing for what you gain
   – "I'm using CSR because... the trade-off is..."
   – Show you understand both sides`}</pre>
      </div>

      <div className="demo-box">
        <h4>Example: Design an Infinite-Scroll Feed</h4>
        <pre className="codeblock">{`Requirements: paginated posts, like/save actions, real-time new posts

State design:
  Server state   → React Query useInfiniteQuery (posts cache)
  URL state      → ?filter=trending in the URL (shareable)
  Local state    → isComposerOpen, selectedPostId
  Derived state  → total likes = sum of page data (not stored)

Data flow:
  useInfiniteQuery fetches pages as user scrolls
  IntersectionObserver (render prop) triggers fetchNextPage
  Like mutation → optimistic update on that post in cache
  New post arrives via WebSocket → prepend to first page or show banner

Component boundaries:
  <FeedPage>               — URL state, query
    <NewPostBanner />      — shows when WS sends new posts
    <PostList>             — renders pages
      <PostCard />         — optimistic like button, isolated re-renders
        <LikeButton />     — owns its own pending state
    <IntersectionTracker>  — render prop (see pattern 06)
  </FeedPage>

Performance:
  Route-level lazy() for FeedPage
  Virtualise list with @tanstack/react-virtual (100s of posts)
  Images: lazy loading, WebP, sized to container
  Like mutations are optimistic (instant feedback)`}</pre>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Tab = "dataflow" | "scalability" | "tradeoffs" | "interview";

export function SystemDesignDemo() {
  const [tab, setTab] = useState<Tab>("dataflow");
  return (
    <div>
      <div className="conv-tabs" style={{ flexWrap: "wrap" }}>
        {(["dataflow", "scalability", "tradeoffs", "interview"] as Tab[]).map((t) => (
          <button
            key={t}
            className={`conv-tab ${tab === t ? "conv-tab--active" : ""}`}
            onClick={() => setTab(t)}
          >
            {{ dataflow: "Data flow", scalability: "Scalability", tradeoffs: "Trade-offs", interview: "Interview framework" }[t]}
          </button>
        ))}
      </div>
      {tab === "dataflow"    && <DataFlowTab />}
      {tab === "scalability" && <ScalabilityTab />}
      {tab === "tradeoffs"   && <TradeoffsTab />}
      {tab === "interview"   && <InterviewTab />}
    </div>
  );
}

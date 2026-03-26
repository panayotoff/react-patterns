/**
 * BOUNDARIES — where one thing ends and another begins
 *
 * Boundaries in a React application are not just error boundaries.
 * Every well-designed system has explicit lines separating:
 *
 *   Module boundaries    — what a feature exports vs. keeps internal
 *   Data boundaries      — where raw API shapes are transformed into domain types
 *   Rendering boundaries — Suspense, ErrorBoundary, lazy()
 *   State boundaries     — what state a component owns vs. receives
 *   Layer boundaries     — UI / domain logic / data access
 *
 * A boundary is a contract. Cross it the right way and the system stays
 * maintainable. Skip it and coupling creeps in — "just this once."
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

// ─── 1. Module boundaries ─────────────────────────────────────────────────────

function ModuleBoundariesTab() {
  return (
    <div className="conv-section">
      <Rule title="Public API via index.ts — hide what doesn't need to be shared">
        <p className="conv-note">
          A feature's <code>index.ts</code> is its public API. Files not
          re-exported there are private by convention. This makes refactoring
          internal details safe — no one outside can import them.
        </p>
        <div className="compare">
          <div className="compare__col compare__col--do">
            <div className="compare__label">✓ Explicit public API</div>
            <pre className="codeblock codeblock--do">{`// features/invoices/index.ts
// Only these are "public"
export { InvoiceTable }   from "./InvoiceTable";
export { useInvoices }    from "./hooks";
export type { Invoice }   from "./types";

// InvoiceRow, formatCurrency, decodeInvoice
// are internal — not exported here`}</pre>
          </div>
          <div className="compare__col compare__col--dont">
            <div className="compare__label">✗ No boundary</div>
            <pre className="codeblock codeblock--dont">{`// Another feature imports internals directly:
import { formatCurrency } from
  "../invoices/utils/formatCurrency";

// Now formatCurrency is implicitly public.
// Rename or move it → break another feature.`}</pre>
          </div>
        </div>
      </Rule>

      <Rule title="Enforce boundaries with lint rules">
        <p className="conv-note">
          Architectural intent expressed only in documentation doesn't hold.
          Use <code>eslint-plugin-import</code> or{" "}
          <code>eslint-plugin-boundaries</code> to make cross-boundary imports
          a lint error.
        </p>
        <pre className="codeblock codeblock--anatomy">{`// .eslintrc — forbid deep imports into feature internals
{
  "rules": {
    "import/no-internal-modules": ["error", {
      "allow": ["@/features/*/index"]
      // ✓ import from '@/features/invoices'    (via index)
      // ✗ import from '@/features/invoices/utils'  (internal)
    }]
  }
}`}</pre>
      </Rule>
    </div>
  );
}

// ─── 2. Data boundaries (adapter layer) ──────────────────────────────────────

function DataBoundariesTab() {
  return (
    <div className="conv-section">
      <Rule title="The adapter is the only place that knows about API shapes">
        <p className="conv-note">
          Raw API responses — snake_case keys, string numbers, ISO strings, raw
          status strings — should never leak past the adapter. Domain types are
          camelCase, typed enums, and Date objects. This boundary means you can
          change the API contract without touching any component.
        </p>
        <pre className="codeblock codeblock--tree">{`API response (raw)          Adapter boundary         Domain type (clean)
─────────────────           ────────────────          ──────────────────
{                           decode()                  {
  "full_name": "Alice",   ──────────────────────────▶   name: "Alice",
  "joined_at": "2022…",                                 joinedAt: Date,
  "status": "active",                                   status: UserStatus.Active,
  "annual_value": "4200"                                annualValue: 4200
}                                                     }

Components and hooks only ever see domain types.
Raw shapes are confined to adapter/types.ts`}</pre>
      </Rule>

      <Rule title="Exhaustive mapping for enums — make new API values a compile error">
        <p className="conv-note">
          When the API adds a new status string, you want TypeScript to tell
          you at compile time — not a runtime bug in production. Use{" "}
          <code>Record&lt;ApiEnum, DomainEnum&gt;</code> instead of a switch or if-chain.
        </p>
        <div className="compare">
          <div className="compare__col compare__col--do">
            <div className="compare__label">✓ Exhaustive Record — TS catches new values</div>
            <pre className="codeblock codeblock--do">{`type StatusResponse = "active" | "inactive" | "invited";

// TypeScript error if StatusResponse gets a new member
// and this record isn't updated:
const STATUS_MAP: Record<StatusResponse, UserStatus> = {
  active:   UserStatus.Active,
  inactive: UserStatus.Inactive,
  invited:  UserStatus.Invited,
};

const status = STATUS_MAP[raw.status] ?? UserStatus.Inactive;`}</pre>
          </div>
          <div className="compare__col compare__col--dont">
            <div className="compare__label">✗ Switch — silently misses new values</div>
            <pre className="codeblock codeblock--dont">{`function mapStatus(s: string): UserStatus {
  switch (s) {
    case "active":   return UserStatus.Active;
    case "inactive": return UserStatus.Inactive;
    // API adds "invited" → falls through to default
    default: return UserStatus.Inactive; // silent wrong value
  }
}`}</pre>
          </div>
        </div>
      </Rule>
    </div>
  );
}

// ─── 3. Rendering boundaries (Suspense + ErrorBoundary) ───────────────────────

function RenderingBoundariesTab() {
  return (
    <div className="conv-section">
      <Rule title="Boundary placement determines blast radius">
        <p className="conv-note">
          The further a boundary is from the error, the more UI it takes down
          when it fires. Place boundaries at the granularity of recoverable units.
        </p>
        <pre className="codeblock codeblock--tree">{`Page boundary (coarse)           Per-widget boundary (fine)
─────────────────────            ──────────────────────────

<ErrorBoundary>                  <Sidebar />          ← always visible
  <Page />                       <ErrorBoundary>
</ErrorBoundary>                   <MainContent />    ← fails independently
                                 </ErrorBoundary>
One error = whole page           <ErrorBoundary>
shows fallback                     <RecommendedItems /> ← fails independently
                                 </ErrorBoundary>

Rule: the boundary should be as close as possible to the
unstable subtree, but no closer than its "retry" makes sense.`}</pre>
      </Rule>

      <Rule title="Suspense as a loading boundary — not just for lazy()">
        <p className="conv-note">
          React Query supports Suspense mode. Combined with <code>ErrorBoundary</code>,
          you get data fetching with zero loading/error state in the component —
          the boundaries handle it declaratively.
        </p>
        <div className="compare">
          <div className="compare__col compare__col--do">
            <div className="compare__label">✓ Declarative loading/error</div>
            <pre className="codeblock codeblock--do">{`// The component is pure — assumes data exists
function UserProfile({ id }: { id: string }) {
  const { data: user } = useSuspenseQuery(
    userDetailOptions(id)
  );
  return <div>{user.name}</div>;  // never null
}

// Boundaries at the callsite:
<ErrorBoundary fallback={<ErrorCard />}>
  <Suspense fallback={<Skeleton />}>
    <UserProfile id={id} />
  </Suspense>
</ErrorBoundary>`}</pre>
          </div>
          <div className="compare__col compare__col--dont">
            <div className="compare__label">△ Imperative (still valid for granular control)</div>
            <pre className="codeblock codeblock--dont">{`function UserProfile({ id }: { id: string }) {
  const { data, isLoading, isError } = useQuery(...)
  if (isLoading) return <Skeleton />;
  if (isError)   return <ErrorCard />;
  return <div>{data.name}</div>;
}
// Fine for simple cases.
// Becomes repetitive across many components.`}</pre>
          </div>
        </div>
      </Rule>

      <Rule title="Layer boundaries — UI / Domain logic / Data access">
        <p className="conv-note">
          Dependencies should only flow inward. UI imports domain types. Domain
          logic imports data access types. Data access imports nothing internal.
          Inverting this (a hook importing a component, a decoder importing React)
          is a boundary violation.
        </p>
        <pre className="codeblock codeblock--anatomy">{`UI Layer          (components, pages)
    │ imports
    ▼
Domain Layer      (hooks, reducers, business logic)
    │ imports
    ▼
Data Layer        (adapters, API proxy, decoders)
    │ imports
    ▼
Infrastructure    (fetch, localStorage, browser APIs)

✗ Data layer importing React → violation
✗ Hook importing a component → violation
✓ Component importing a hook → correct
✓ Hook importing an adapter type → correct`}</pre>
      </Rule>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Tab = "module" | "data" | "rendering";

export function BoundariesDemo() {
  const [tab, setTab] = useState<Tab>("module");
  return (
    <div>
      <div className="conv-tabs">
        {(["module", "data", "rendering"] as Tab[]).map((t) => (
          <button
            key={t}
            className={`conv-tab ${tab === t ? "conv-tab--active" : ""}`}
            onClick={() => setTab(t)}
          >
            {{ module: "Module boundaries", data: "Data boundaries", rendering: "Rendering boundaries" }[t]}
          </button>
        ))}
      </div>
      {tab === "module"    && <ModuleBoundariesTab />}
      {tab === "data"      && <DataBoundariesTab />}
      {tab === "rendering" && <RenderingBoundariesTab />}
    </div>
  );
}

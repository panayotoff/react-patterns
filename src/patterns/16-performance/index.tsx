/**
 * PERFORMANCE AS ARCHITECTURE
 *
 * Performance is not an afterthought to be fixed with React.memo.
 * It is shaped by the architectural decisions made upfront:
 *
 *   Where state lives        → how many components re-render
 *   How components compose   → whether re-renders cascade
 *   What goes in the bundle  → how fast the first paint is
 *   What gets cached         → how fast subsequent interactions feel
 *
 * Most React performance issues are state design issues in disguise.
 * The fastest render is the one that never happens.
 */

import { useState, useMemo, useCallback, useRef, useEffect, memo } from "react";

// ─── Render counter ────────────────────────────────────────────────────────────
function RenderCounter({ label }: { label: string }) {
  const c = useRef(0);
  c.current += 1;
  return <span key={c.current} className="render-counter">{label}: {c.current}</span>;
}

// ─── 1. Re-render architecture ────────────────────────────────────────────────

// Expensive list — we simulate cost with a render counter
const ExpensiveList = memo(function ExpensiveList({ items }: { items: string[] }) {
  return (
    <div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
        {items.map((item) => (
          <span key={item} style={{ fontSize: 12, padding: "2px 8px", background: "#f3f4f6", borderRadius: 4 }}>
            {item}
          </span>
        ))}
      </div>
      <RenderCounter label="ExpensiveList renders" />
    </div>
  );
});

// Bad: unrelated state causes ExpensiveList to re-render
function BadParent() {
  const [count, setCount] = useState(0);
  const items = ["Alpha", "Beta", "Gamma", "Delta"];

  return (
    <div className="demo-box">
      <h4>✗ Unrelated state in the same component</h4>
      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        <button className="btn" onClick={() => setCount((c) => c + 1)}>
          Increment counter ({count})
        </button>
        <RenderCounter label="parent renders" />
      </div>
      <ExpensiveList items={items} />
      <p className="hint" style={{ marginTop: 8 }}>
        Clicking the counter re-renders the parent → re-evaluates{" "}
        <code>items</code> array → new reference → <code>memo</code> doesn't help.
      </p>
    </div>
  );
}

// Good: unrelated state isolated in its own component
function Counter() {
  const [count, setCount] = useState(0);
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <button className="btn" onClick={() => setCount((c) => c + 1)}>
        Increment counter ({count})
      </button>
      <RenderCounter label="Counter renders" />
    </div>
  );
}

const STABLE_ITEMS = ["Alpha", "Beta", "Gamma", "Delta"];

function GoodParent() {
  return (
    <div className="demo-box">
      <h4>✓ Unrelated state isolated in its own component</h4>
      <div style={{ marginBottom: 10 }}>
        <Counter />
      </div>
      <ExpensiveList items={STABLE_ITEMS} />
      <p className="hint" style={{ marginTop: 8 }}>
        <code>Counter</code> re-renders on click. <code>GoodParent</code> never
        re-renders. <code>ExpensiveList</code> stays at 1 render — no memo needed.
      </p>
    </div>
  );
}

function ReRenderTab() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="demo-grid">
        <BadParent />
        <GoodParent />
      </div>
      <div className="demo-box">
        <h4>The hierarchy of re-render solutions</h4>
        <pre className="codeblock">{`1. State colocation         — isolate state in the component that needs it
2. Children escape hatch    — pass stable subtrees as props.children
3. Context splitting        — separate read/write contexts (pattern 11)
4. React.memo               — only when the above don't apply
5. useMemo / useCallback    — only for stable references passed to memo'd children
6. Virtualisation           — for lists with 100s of items (react-virtual)

Profiling with React DevTools Profiler before reaching for memo.
memo with an unstable prop (inline array/object/function) does nothing.`}</pre>
      </div>
    </div>
  );
}

// ─── 2. Bundle & loading ──────────────────────────────────────────────────────

function BundleTab() {
  return (
    <div className="conv-section">
      <div className="rule">
        <h4 className="rule__title">Code splitting strategy — what to split, where</h4>
        <div style={{ padding: "14px 16px" }}>
          <pre className="codeblock codeblock--tree">{`Split at route level (always worth it):
  const Dashboard = lazy(() => import("./pages/Dashboard"));
  const Settings  = lazy(() => import("./pages/Settings"));

Split heavy features on interaction (chart libs, rich editors, PDF):
  async function handleOpenPDF() {
    const { PDFViewer } = await import("./PDFViewer");
    // render dynamically
  }

Split below the fold:
  const HeavySection = lazy(() => import("./HeavySection"));
  // wrapped in Suspense so above-fold content paints immediately

DON'T split:
  – tiny components (< 1 kB savings)
  – things always needed on first paint
  – shared utilities (they'll be duplicated across chunks)`}</pre>

          <div className="compare" style={{ marginTop: 12 }}>
            <div className="compare__col compare__col--do">
              <div className="compare__label">✓ Route-level splitting</div>
              <pre className="codeblock codeblock--do">{`// Every route is its own chunk.
// Users only download code for the
// pages they actually visit.
const router = createBrowserRouter([
  { path: "/",        element: <lazy(Home) /> },
  { path: "/admin",   element: <lazy(Admin) /> },
  { path: "/reports", element: <lazy(Reports) /> },
]);`}</pre>
            </div>
            <div className="compare__col compare__col--dont">
              <div className="compare__label">✗ Everything in one bundle</div>
              <pre className="codeblock codeblock--dont">{`import Home    from "./pages/Home";
import Admin   from "./pages/Admin";
import Reports from "./pages/Reports";
// A user visiting only "/" downloads
// Admin and Reports too — wasted bytes`}</pre>
            </div>
          </div>
        </div>
      </div>

      <div className="rule">
        <h4 className="rule__title">Measure before optimising — the only two metrics that matter</h4>
        <div style={{ padding: "14px 16px" }}>
          <div style={{ display: "flex", gap: 16 }}>
            {[
              {
                metric: "LCP (Largest Contentful Paint)",
                target: "< 2.5 s",
                levers: ["Route-level code splitting", "Preload critical routes", "Serve images in WebP/AVIF", "Edge CDN for HTML"],
                color: "#6366f1",
              },
              {
                metric: "INP (Interaction to Next Paint)",
                target: "< 200 ms",
                levers: ["Avoid long tasks on the main thread", "Defer non-critical JS with dynamic import()", "useDeferredValue for expensive renders", "Web Workers for heavy computation"],
                color: "#10b981",
              },
            ].map(({ metric, target, levers, color }) => (
              <div key={metric} style={{ flex: 1, background: color + "0a", border: `1px solid ${color}33`, borderRadius: 8, padding: "12px 14px" }}>
                <div style={{ fontWeight: 700, fontSize: 13, color }}>{metric}</div>
                <div style={{ fontSize: 12, color: "#6b7280", margin: "2px 0 8px" }}>target: {target}</div>
                <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12, color: "#374151", lineHeight: 1.8 }}>
                  {levers.map((l) => <li key={l}>{l}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── 3. Memoisation rules ─────────────────────────────────────────────────────

// useMemo demo — stable reference vs recompute
function UseMemoDemo() {
  const [count, setCount] = useState(0);
  const [query, setQuery] = useState("");

  const ALL_ITEMS = ["apple", "banana", "cherry", "apricot", "blueberry", "avocado"];

  // Without useMemo: new array every render even if query didn't change
  const filteredBad = ALL_ITEMS.filter((i) => i.includes(query));

  // With useMemo: only recomputes when query changes
  const filteredGood = useMemo(
    () => ALL_ITEMS.filter((i) => i.includes(query)),
    [query]
  );

  return (
    <div className="demo-box">
      <h4>useMemo — stable reference for derived lists</h4>
      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        <input
          className="input-field"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="filter fruits…"
        />
        <button className="btn" onClick={() => setCount((c) => c + 1)}>
          Unrelated: {count}
        </button>
      </div>
      <p className="hint">
        Clicking "Unrelated" re-renders this component. Without{" "}
        <code>useMemo</code>, <code>filtered</code> is a new array on every render —
        even though <code>query</code> didn't change. With it, the reference is
        stable unless <code>query</code> changes.
      </p>
      <p className="hint">
        <strong>When useMemo actually matters:</strong> the result is passed to a{" "}
        <code>memo()</code>-wrapped child, or used as a <code>useEffect</code> dep.
        For a value only consumed in JSX, the recomputation cost is usually
        negligible.
      </p>
    </div>
  );
}

function MemoTab() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <UseMemoDemo />
      <div className="demo-box">
        <h4>The memo decision checklist</h4>
        <pre className="codeblock">{`React.memo(Component)
  ✓ Worth it: parent re-renders often AND child has expensive render
  ✗ Useless:  prop is an inline object/array/function (new ref every render)
  ✗ Useless:  parent re-renders only on user interaction (not a hot path)

useMemo(fn, deps)
  ✓ Worth it: result passed to memo()'d child — stable reference prevents re-render
  ✓ Worth it: genuinely expensive computation (> 1ms, measure it)
  ✓ Worth it: result is a useEffect dependency — prevents spurious effect runs
  ✗ Premature: simple transformations on arrays < 1000 items
  ✗ Premature: values only read in JSX (recomputing is cheap)

useCallback(fn, deps)
  ✓ Worth it: function passed to memo()'d child
  ✓ Worth it: function is a useEffect dependency
  ✗ Premature: function only used in event handlers (recreating is fine)

Rule: profile first. A render that takes < 1ms is not a problem.`}</pre>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Tab = "rerenders" | "bundle" | "memo";

export function PerformanceDemo() {
  const [tab, setTab] = useState<Tab>("rerenders");
  return (
    <div>
      <div className="conv-tabs">
        {(["rerenders", "bundle", "memo"] as Tab[]).map((t) => (
          <button
            key={t}
            className={`conv-tab ${tab === t ? "conv-tab--active" : ""}`}
            onClick={() => setTab(t)}
          >
            {{ rerenders: "Re-render architecture", bundle: "Bundle & loading", memo: "Memoisation" }[t]}
          </button>
        ))}
      </div>
      {tab === "rerenders" && <ReRenderTab />}
      {tab === "bundle"    && <BundleTab />}
      {tab === "memo"      && <MemoTab />}
    </div>
  );
}

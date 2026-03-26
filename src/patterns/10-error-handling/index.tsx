/**
 * ERROR HANDLING
 *
 * Two complementary tools:
 *
 *  1. Typed async state  — a discriminated union that makes impossible states
 *     unrepresentable. You cannot accidentally read `.data` when status is "error".
 *
 *  2. Error Boundary     — a React class component that catches render-time throws
 *     and shows a fallback. The only way to catch errors in the render tree.
 *
 * When to use:
 *   ✓ Model every async operation as AsyncState<T> — not parallel boolean flags
 *   ✓ Wrap independent subtrees in their own boundary so one crash stays isolated
 *   ✓ Compose: <ErrorBoundary> must wrap <Suspense>, not the other way around
 *
 * When NOT to use:
 *   ✗ Error boundaries don't catch async errors (event handlers, setTimeout) — use try/catch
 *   ✗ Don't wrap every leaf — coarse boundaries at feature/page level are enough
 *   ✗ Discriminated unions are overkill for a simple boolean isLoading flag
 */

import { Component, Suspense, lazy, useState, useCallback, useRef } from "react";

// ─── 1. Typed async state ─────────────────────────────────────────────────────

type AsyncState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; error: Error };

function useAsync<T>() {
  const [state, setState] = useState<AsyncState<T>>({ status: "idle" });

  const run = useCallback(async (promise: Promise<T>) => {
    setState({ status: "loading" });
    try {
      const data = await promise;
      setState({ status: "success", data });
    } catch (e) {
      setState({ status: "error", error: e instanceof Error ? e : new Error(String(e)) });
    }
  }, []);

  const reset = useCallback(() => setState({ status: "idle" }), []);
  return { state, run, reset };
}

// Mock fetch — fails ~50% of the time
const mockFetch = (): Promise<{ name: string; role: string }> =>
  new Promise((res, rej) =>
    setTimeout(
      () =>
        Math.random() > 0.5
          ? res({ name: "Alice", role: "Engineer" })
          : rej(new Error("Network error: connection refused")),
      800
    )
  );

function AsyncStateTab() {
  const { state, run, reset } = useAsync<{ name: string; role: string }>();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="demo-box">
        <h4>Interactive — fetch with a ~50% failure rate</h4>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <button
            className="btn btn--primary"
            disabled={state.status === "loading"}
            onClick={() => run(mockFetch())}
          >
            {state.status === "loading" ? "Fetching…" : "Fetch user"}
          </button>
          {state.status !== "idle" && (
            <button className="btn" onClick={reset}>Reset</button>
          )}
        </div>

        {/* Exhaustive switch — TypeScript will warn if a branch is missing */}
        {state.status === "idle" && (
          <p className="hint">Click the button to fetch.</p>
        )}
        {state.status === "loading" && (
          <p className="hint">⏳ Loading…</p>
        )}
        {state.status === "success" && (
          <div className="callout">
            ✓ <strong>{state.data.name}</strong> — {state.data.role}
          </div>
        )}
        {state.status === "error" && (
          <div className="error-box">
            ✗ {state.error.message}
          </div>
        )}
      </div>

      <div className="demo-box">
        <h4>Why a discriminated union?</h4>
        <pre className="codeblock codeblock--do">{`// ✓ Impossible states are unrepresentable
type AsyncState<T> =
  | { status: "idle"    }
  | { status: "loading" }
  | { status: "success"; data: T    }  // data only exists here
  | { status: "error";   error: Error } // error only exists here

// TypeScript narrows automatically:
if (state.status === "success") {
  console.log(state.data); // ✓ safe
}`}</pre>
        <pre className="codeblock codeblock--dont" style={{ marginTop: 10 }}>{`// ✗ Parallel booleans — 4 fields → 16 combinations, most nonsensical
const [data,      setData]      = useState(null);
const [isLoading, setIsLoading] = useState(false);
const [isError,   setIsError]   = useState(false);
const [error,     setError]     = useState(null);
// What does isLoading=true AND isError=true mean?`}</pre>
      </div>
    </div>
  );
}

// ─── 2. Error Boundary ────────────────────────────────────────────────────────

type EBProps = {
  children: React.ReactNode;
  fallback: (error: Error, reset: () => void) => React.ReactNode;
};
type EBState = { error: Error | null };

class ErrorBoundary extends Component<EBProps, EBState> {
  state: EBState = { error: null };

  static getDerivedStateFromError(error: Error): EBState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // In production: send to Sentry / Datadog here
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  reset = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      return this.props.fallback(this.state.error, this.reset);
    }
    return this.props.children;
  }
}

function ErrorFallback({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="error-box">
      <strong>Something went wrong</strong>
      <p style={{ margin: "6px 0", fontSize: 12, opacity: 0.8 }}>{error.message}</p>
      <button className="btn" style={{ marginTop: 4 }} onClick={reset}>
        Try again
      </button>
    </div>
  );
}

// A component that throws when `broken` is true
function Widget({ label, broken }: { label: string; broken: boolean }) {
  if (broken) throw new Error(`${label} threw during render`);
  return <div className="callout">✓ {label} is healthy</div>;
}

function ErrorBoundaryTab() {
  const [brokenA, setBrokenA] = useState(false);
  const [brokenB, setBrokenB] = useState(false);
  // keyA/keyB: changing the key unmounts + remounts the ErrorBoundary, resetting it
  const [keyA, setKeyA] = useState(0);
  const [keyB, setKeyB] = useState(0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <p className="hint">
        Each widget is wrapped in its own <code>ErrorBoundary</code>. Breaking one
        does not affect the other. "Try again" resets only that boundary.
      </p>

      <div className="demo-grid">
        <div className="demo-box">
          <h4>Widget A</h4>
          <ErrorBoundary
            key={keyA}
            fallback={(error, reset) => (
              <ErrorFallback
                error={error}
                reset={() => { setBrokenA(false); reset(); setKeyA((k) => k + 1); }}
              />
            )}
          >
            <Widget label="Widget A" broken={brokenA} />
          </ErrorBoundary>
          <button
            className="btn"
            style={{ marginTop: 10 }}
            onClick={() => setBrokenA(true)}
            disabled={brokenA}
          >
            Break Widget A
          </button>
        </div>

        <div className="demo-box">
          <h4>Widget B</h4>
          <ErrorBoundary
            key={keyB}
            fallback={(error, reset) => (
              <ErrorFallback
                error={error}
                reset={() => { setBrokenB(false); reset(); setKeyB((k) => k + 1); }}
              />
            )}
          >
            <Widget label="Widget B" broken={brokenB} />
          </ErrorBoundary>
          <button
            className="btn"
            style={{ marginTop: 10 }}
            onClick={() => setBrokenB(true)}
            disabled={brokenB}
          >
            Break Widget B
          </button>
        </div>
      </div>

      <div className="demo-box">
        <h4>Boundary placement strategy</h4>
        <pre className="codeblock">{`// Page-level: one boundary catches everything — simple but coarse
<ErrorBoundary fallback={<FullPageError />}>
  <App />
</ErrorBoundary>

// Per-feature: each section fails independently
<Sidebar />   {/* outside boundary — always visible */}
<ErrorBoundary fallback={<InlineError />}>
  <MainContent />   {/* only this crashes on error */}
</ErrorBoundary>

// Rule: the boundary should be as close as possible to the
// unstable part, but no closer than its reset makes sense.`}</pre>
      </div>
    </div>
  );
}

// ─── 3. Suspense + ErrorBoundary composition ──────────────────────────────────

// Lazy component with a simulated 1s load delay
const LazyCard = lazy(
  () =>
    new Promise<{ default: React.ComponentType }>((resolve) =>
      setTimeout(
        () =>
          resolve({
            default: () => (
              <div className="callout">
                ✓ Lazy component loaded — this was code-split and fetched on demand.
              </div>
            ),
          }),
        1000
      )
    )
);

function SuspenseTab() {
  const [show, setShow] = useState(false);
  const [key, setKey] = useState(0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="compare">
        <div className="compare__col compare__col--do">
          <div className="compare__label">✓ Correct order</div>
          <pre className="codeblock codeblock--do">{`<ErrorBoundary fallback={...}>
  <Suspense fallback={<Spinner />}>
    <LazyComponent />
  </Suspense>
</ErrorBoundary>

// ErrorBoundary wraps Suspense.
// If the lazy import fails, ErrorBoundary
// catches the thrown rejection.`}</pre>
        </div>
        <div className="compare__col compare__col--dont">
          <div className="compare__label">✗ Wrong order</div>
          <pre className="codeblock codeblock--dont">{`<Suspense fallback={<Spinner />}>
  <ErrorBoundary fallback={...}>
    <LazyComponent />
  </ErrorBoundary>
</Suspense>

// If the import fails, Suspense re-throws
// the rejected promise — past the boundary.
// The error is uncaught.`}</pre>
        </div>
      </div>

      <div className="demo-box">
        <h4>Live demo — lazy-loaded component</h4>
        {show ? (
          <ErrorBoundary
            key={key}
            fallback={(e, reset) => (
              <ErrorFallback error={e} reset={() => { reset(); setKey((k) => k + 1); }} />
            )}
          >
            <Suspense fallback={<p className="hint">⏳ Loading lazy component…</p>}>
              <LazyCard />
            </Suspense>
          </ErrorBoundary>
        ) : (
          <p className="hint">Click to lazy-load the component.</p>
        )}
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <button className="btn btn--primary" onClick={() => { setShow(true); setKey((k) => k + 1); }}>
            {show ? "Reload" : "Load lazy component"}
          </button>
          {show && <button className="btn" onClick={() => setShow(false)}>Unload</button>}
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Tab = "async" | "boundary" | "suspense";

export function ErrorHandlingDemo() {
  const [tab, setTab] = useState<Tab>("async");
  return (
    <div>
      <div className="conv-tabs">
        {(["async", "boundary", "suspense"] as Tab[]).map((t) => (
          <button
            key={t}
            className={`conv-tab ${tab === t ? "conv-tab--active" : ""}`}
            onClick={() => setTab(t)}
          >
            {{ async: "Typed async state", boundary: "Error Boundary", suspense: "Suspense composition" }[t]}
          </button>
        ))}
      </div>

      {tab === "async"    && <AsyncStateTab />}
      {tab === "boundary" && <ErrorBoundaryTab />}
      {tab === "suspense" && <SuspenseTab />}
    </div>
  );
}

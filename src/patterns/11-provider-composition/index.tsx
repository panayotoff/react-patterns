/**
 * PROVIDER COMPOSITION
 *
 * Two patterns that keep context usage clean at scale:
 *
 *  1. composeProviders  — flattens deeply nested provider trees into one component.
 *                         No behaviour change, just readability.
 *
 *  2. Context splitting  — separate the value you read from the function you call.
 *                          Components that only dispatch never re-render when the
 *                          value changes, and vice versa.
 *
 * When to use:
 *   ✓ composeProviders: 3+ independent providers at the app root
 *   ✓ Context splitting: a context has both frequently-changing state AND stable callbacks
 *   ✓ Context splitting: a "button" component only needs dispatch, not the current value
 *
 * When NOT to use:
 *   ✗ composeProviders for 2 providers — not worth the indirection
 *   ✗ Context splitting when only one component ever reads the context
 *   ✗ Context for state that changes on every keystroke — use local state or a store
 */

import { createContext, useContext, useReducer, useRef, useState } from "react";

// ─── Render counter (reused across both tabs) ─────────────────────────────────

function RenderCounter({ label = "renders" }: { label?: string }) {
  const count = useRef(0);
  count.current += 1;
  return (
    <span key={count.current} className="render-counter">
      {label}: {count.current}
    </span>
  );
}

// ─── 1. composeProviders ──────────────────────────────────────────────────────

type ProviderComponent = React.ComponentType<{ children: React.ReactNode }>;

/**
 * Takes an array of Provider components and returns a single wrapper component
 * that nests them from first (outermost) to last (innermost).
 *
 * composeProviders([A, B, C])  ≡  <A><B><C>{children}</C></B></A>
 */
function composeProviders(providers: ProviderComponent[]): ProviderComponent {
  return function ComposedProviders({ children }) {
    return providers.reduceRight(
      (acc, Provider) => <Provider>{acc}</Provider>,
      children as React.ReactElement
    );
  };
}

// Five toy providers to demonstrate the nesting problem
const ThemeCtx    = createContext("light");
const LocaleCtx   = createContext("en");
const AuthCtx     = createContext(false);
const FeatureFlagCtx = createContext(false);
const ToastCtx    = createContext<string[]>([]);

function ThemeProvider({ children }: { children: React.ReactNode }) {
  return <ThemeCtx.Provider value="dark">{children}</ThemeCtx.Provider>;
}
function LocaleProvider({ children }: { children: React.ReactNode }) {
  return <LocaleCtx.Provider value="en-GB">{children}</LocaleCtx.Provider>;
}
function AuthProvider({ children }: { children: React.ReactNode }) {
  return <AuthCtx.Provider value={true}>{children}</AuthCtx.Provider>;
}
function FeatureFlagProvider({ children }: { children: React.ReactNode }) {
  return <FeatureFlagCtx.Provider value={true}>{children}</FeatureFlagCtx.Provider>;
}
function ToastProvider({ children }: { children: React.ReactNode }) {
  return <ToastCtx.Provider value={["Welcome!"]}>{children}</ToastCtx.Provider>;
}

// The composed result — used in the demo
const AppProviders = composeProviders([
  ThemeProvider,
  LocaleProvider,
  AuthProvider,
  FeatureFlagProvider,
  ToastProvider,
]);

function ContextInspector() {
  const theme   = useContext(ThemeCtx);
  const locale  = useContext(LocaleCtx);
  const isAuth  = useContext(AuthCtx);
  const flag    = useContext(FeatureFlagCtx);
  const toasts  = useContext(ToastCtx);
  return (
    <div style={{ fontSize: 13, display: "flex", flexDirection: "column", gap: 4 }}>
      {[
        ["theme",   theme],
        ["locale",  locale],
        ["auth",    String(isAuth)],
        ["flag",    String(flag)],
        ["toasts",  toasts.join(", ")],
      ].map(([k, v]) => (
        <div key={k} style={{ display: "flex", gap: 8 }}>
          <code style={{ minWidth: 80, color: "#6366f1" }}>{k}</code>
          <span style={{ color: "#374151" }}>{v}</span>
        </div>
      ))}
    </div>
  );
}

function ComposeProvidersTab() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="compare">
        <div className="compare__col compare__col--dont">
          <div className="compare__label">✗ Pyramid of doom</div>
          <pre className="codeblock codeblock--dont">{`// main.tsx
<ThemeProvider>
  <LocaleProvider>
    <AuthProvider>
      <FeatureFlagProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </FeatureFlagProvider>
    </AuthProvider>
  </LocaleProvider>
</ThemeProvider>

// Every new provider adds a level of nesting`}</pre>
        </div>
        <div className="compare__col compare__col--do">
          <div className="compare__label">✓ Composed</div>
          <pre className="codeblock codeblock--do">{`// providers.ts
export const AppProviders = composeProviders([
  ThemeProvider,
  LocaleProvider,
  AuthProvider,
  FeatureFlagProvider,
  ToastProvider,
]);

// main.tsx
<AppProviders>
  <App />
</AppProviders>

// Add a new provider: one line in providers.ts`}</pre>
        </div>
      </div>

      <div className="demo-box">
        <h4>Live — all 5 contexts available below <code>AppProviders</code></h4>
        <AppProviders>
          <ContextInspector />
        </AppProviders>
      </div>

      <div className="demo-box">
        <h4>The utility (20 lines)</h4>
        <pre className="codeblock codeblock--anatomy">{`type Provider = React.ComponentType<{ children: React.ReactNode }>;

function composeProviders(providers: Provider[]): Provider {
  return function ComposedProviders({ children }) {
    return providers.reduceRight(
      (acc, Provider) => <Provider>{acc}</Provider>,
      children as React.ReactElement
    );
  };
}`}</pre>
      </div>
    </div>
  );
}

// ─── 2. Context splitting ─────────────────────────────────────────────────────

// ── Naive: one context holds both value AND updater ───────────────────────────

type NaiveCtxType = { count: number; increment: () => void };
const NaiveCtx = createContext<NaiveCtxType>({ count: 0, increment: () => {} });

function NaiveProvider({ children }: { children: React.ReactNode }) {
  const [count, setCount] = useState(0);
  // ⚠️ New object on every render — all subscribers re-render even if only
  // count changed and a subscriber only calls increment (or vice versa)
  return (
    <NaiveCtx.Provider value={{ count, increment: () => setCount((c) => c + 1) }}>
      {children}
    </NaiveCtx.Provider>
  );
}

function NaiveDisplay() {
  const { count } = useContext(NaiveCtx);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <strong>Count: {count}</strong>
      <RenderCounter label="display renders" />
    </div>
  );
}

function NaiveButton() {
  const { increment } = useContext(NaiveCtx);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
      <button className="btn" onClick={increment}>Increment</button>
      <RenderCounter label="button renders" />
    </div>
  );
}

// ── Split: separate read and write contexts ───────────────────────────────────

const SplitValueCtx    = createContext(0);
const SplitDispatchCtx = createContext<() => void>(() => {});

function SplitProvider({ children }: { children: React.ReactNode }) {
  // useReducer's dispatch is referentially stable across re-renders
  const [count, dispatch] = useReducer((c: number) => c + 1, 0);
  return (
    <SplitDispatchCtx.Provider value={dispatch}>
      <SplitValueCtx.Provider value={count}>
        {children}
      </SplitValueCtx.Provider>
    </SplitDispatchCtx.Provider>
  );
}

function SplitDisplay() {
  const count = useContext(SplitValueCtx); // re-renders when count changes ✓
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <strong>Count: {count}</strong>
      <RenderCounter label="display renders" />
    </div>
  );
}

function SplitButton() {
  const dispatch = useContext(SplitDispatchCtx); // stable — never re-renders ✓
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
      <button className="btn" onClick={dispatch}>Increment</button>
      <RenderCounter label="button renders" />
    </div>
  );
}

function ContextSplitTab() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <p className="hint">
        Click Increment and watch the render counters.{" "}
        In the naive version, the button re-renders on every click even though
        it doesn't use the count. The split version keeps the button render-count
        at&nbsp;1.
      </p>
      <div className="demo-grid">
        <div className="demo-box">
          <h4>Naive — one context</h4>
          <NaiveProvider>
            <NaiveDisplay />
            <NaiveButton />
          </NaiveProvider>
          <p className="hint" style={{ marginTop: 10 }}>
            Button re-renders on every increment because it subscribes to the
            same context object that changes.
          </p>
        </div>
        <div className="demo-box">
          <h4>Split — value + dispatch contexts</h4>
          <SplitProvider>
            <SplitDisplay />
            <SplitButton />
          </SplitProvider>
          <p className="hint" style={{ marginTop: 10 }}>
            Button subscribes only to dispatch (stable). Display subscribes only
            to the value. They are independent.
          </p>
        </div>
      </div>
      <div className="demo-box">
        <h4>Why <code>useReducer</code> dispatch is stable</h4>
        <pre className="codeblock">{`// useReducer's dispatch is guaranteed stable by React — like setState.
// It will never change across re-renders, making it safe to put in
// a context without causing re-renders in consumers.

// useState: setCount is also stable, but you can't put it in a split
// context without recreating the { count, setCount } object:
value={{ count, setCount }}  // ← new object every render, defeats the split

// useReducer lets you put dispatch alone in one context and the value alone
// in another, with zero extra memoization.`}</pre>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Tab = "compose" | "split";

export function ProviderCompositionDemo() {
  const [tab, setTab] = useState<Tab>("compose");
  return (
    <div>
      <div className="conv-tabs">
        {(["compose", "split"] as Tab[]).map((t) => (
          <button
            key={t}
            className={`conv-tab ${tab === t ? "conv-tab--active" : ""}`}
            onClick={() => setTab(t)}
          >
            {{ compose: "composeProviders", split: "Context splitting" }[t]}
          </button>
        ))}
      </div>
      {tab === "compose" && <ComposeProvidersTab />}
      {tab === "split"   && <ContextSplitTab />}
    </div>
  );
}

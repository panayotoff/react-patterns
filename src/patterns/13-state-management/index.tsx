/**
 * STATE MANAGEMENT
 *
 * Three complementary tools within React's built-in state primitives:
 *
 *  1. useReducer  — when you have 3+ related fields that transition together.
 *                   All logic lives in the reducer; handlers only dispatch.
 *                   Actions document intent; the reducer enforces correctness.
 *
 *  2. Derived state — never store something you can compute. Computed values
 *                   are always in sync; stored duplicates drift and cause bugs.
 *
 *  3. useRef       — for values that belong to the component but should not
 *                   trigger re-renders: timers, previous values, stable callbacks.
 *
 * When to use:
 *   ✓ useReducer: 3+ related state fields, or state transitions with guards/logic
 *   ✓ Derived state: totals, validation, filtered lists, step validity
 *   ✓ useRef: interval/timeout IDs, previous value snapshots, latest-callback pattern
 *
 * When NOT to use:
 *   ✗ useReducer for a single boolean — useState is simpler
 *   ✗ useRef for values the UI needs to react to — those belong in useState
 *   ✗ Memoising derived state unless the computation is genuinely expensive
 */

import { useReducer, useRef, useState, useEffect, useCallback } from "react";

// ─── 1. useReducer — multi-step form ─────────────────────────────────────────

type Plan = "free" | "pro" | "team";

type FormState = {
  step: 1 | 2 | 3;
  name: string;
  email: string;
  plan: Plan;
  submitted: boolean;
};

type FormAction =
  | { type: "SET_NAME";  value: string }
  | { type: "SET_EMAIL"; value: string }
  | { type: "SET_PLAN";  value: Plan }
  | { type: "NEXT" }
  | { type: "BACK" }
  | { type: "SUBMIT" }
  | { type: "RESET" };

const initialFormState: FormState = {
  step: 1, name: "", email: "", plan: "free", submitted: false,
};

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case "SET_NAME":  return { ...state, name: action.value };
    case "SET_EMAIL": return { ...state, email: action.value };
    case "SET_PLAN":  return { ...state, plan: action.value };
    case "NEXT":      return { ...state, step: Math.min(3, state.step + 1) as FormState["step"] };
    case "BACK":      return { ...state, step: Math.max(1, state.step - 1) as FormState["step"] };
    case "SUBMIT":    return { ...state, submitted: true };
    case "RESET":     return initialFormState;
    default:          return state;
  }
}

const PLAN_LABELS: Record<Plan, string> = {
  free: "Free — $0/mo",
  pro:  "Pro — $12/mo",
  team: "Team — $49/mo",
};

function ReducerFormTab() {
  const [state, dispatch] = useReducer(formReducer, initialFormState);

  // Derived state — never stored, always correct
  const isValid =
    state.step === 1 ? state.name.trim().length > 1 :
    state.step === 2 ? /\S+@\S+\.\S+/.test(state.email) :
    true;

  const progress = ((state.step - 1) / 2) * 100;

  if (state.submitted) {
    return (
      <div className="demo-box" style={{ textAlign: "center" }}>
        <p style={{ fontSize: 28, marginBottom: 8 }}>🎉</p>
        <strong>Signed up!</strong>
        <div style={{ fontSize: 13, color: "#555", margin: "8px 0" }}>
          {state.name} · {state.email} · {PLAN_LABELS[state.plan]}
        </div>
        <button className="btn" onClick={() => dispatch({ type: "RESET" })}>Start over</button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", gap: 20 }}>
      <div style={{ flex: 1 }}>
        {/* Progress */}
        <div className="progress-bar" style={{ marginBottom: 20 }}>
          <div className="progress-bar__fill" style={{ width: `${progress}%` }} />
        </div>

        {/* Steps */}
        {state.step === 1 && (
          <div>
            <label className="input-label" htmlFor="name">Your name</label>
            <input
              id="name"
              className="input-field"
              value={state.name}
              onChange={(e) => dispatch({ type: "SET_NAME", value: e.target.value })}
              placeholder="Alice Smith"
              style={{ marginTop: 4, display: "block", width: "100%", marginBottom: 12 }}
            />
          </div>
        )}

        {state.step === 2 && (
          <div>
            <label className="input-label" htmlFor="email">Email address</label>
            <input
              id="email"
              className="input-field"
              value={state.email}
              onChange={(e) => dispatch({ type: "SET_EMAIL", value: e.target.value })}
              placeholder="alice@example.com"
              style={{ marginTop: 4, display: "block", width: "100%", marginBottom: 12 }}
            />
          </div>
        )}

        {state.step === 3 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 12 }}>
            {(["free", "pro", "team"] as Plan[]).map((p) => (
              <label key={p} style={{
                display: "flex", alignItems: "center", gap: 10, padding: "8px 12px",
                border: `2px solid ${state.plan === p ? "#6366f1" : "#e5e7eb"}`,
                borderRadius: 8, cursor: "pointer", fontSize: 14,
                background: state.plan === p ? "#eff6ff" : "white",
              }}>
                <input
                  type="radio"
                  value={p}
                  checked={state.plan === p}
                  onChange={() => dispatch({ type: "SET_PLAN", value: p })}
                />
                {PLAN_LABELS[p]}
              </label>
            ))}
          </div>
        )}

        <div style={{ display: "flex", gap: 8 }}>
          {state.step > 1 && (
            <button className="btn" onClick={() => dispatch({ type: "BACK" })}>
              ← Back
            </button>
          )}
          {state.step < 3 ? (
            <button
              className="btn btn--primary"
              disabled={!isValid}
              onClick={() => dispatch({ type: "NEXT" })}
            >
              Next →
            </button>
          ) : (
            <button
              className="btn btn--primary"
              onClick={() => dispatch({ type: "SUBMIT" })}
            >
              Sign up
            </button>
          )}
        </div>

        <p className="hint" style={{ marginTop: 8 }}>
          Step {state.step}/3 · "Next" disabled via{" "}
          <strong>derived</strong> <code>isValid</code> — not stored in state.
        </p>
      </div>

      {/* Live state inspector */}
      <div style={{ minWidth: 200 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 6 }}>
          State inspector
        </div>
        <pre className="codeblock" style={{ fontSize: 11, lineHeight: 1.6 }}>
          {JSON.stringify(state, null, 2)}
        </pre>
        <p className="hint" style={{ marginTop: 6 }}>
          Every dispatch is reflected here. Handlers dispatch only — no logic.
        </p>
      </div>
    </div>
  );
}

// ─── 2. Derived State ─────────────────────────────────────────────────────────

type CartItem = { id: number; name: string; qty: number; price: number };

function GoodCart() {
  const [items, setItems] = useState<CartItem[]>([
    { id: 1, name: "Widget",  qty: 2, price: 9.99 },
    { id: 2, name: "Gadget",  qty: 1, price: 24.99 },
  ]);

  // Derived — always in sync, never stored
  const total     = items.reduce((s, i) => s + i.qty * i.price, 0);
  const itemCount = items.reduce((s, i) => s + i.qty, 0);
  const isEmpty   = items.length === 0;

  return (
    <div className="demo-box">
      <h4>✓ Derived total</h4>
      {isEmpty ? (
        <p className="hint">Cart is empty.</p>
      ) : (
        items.map((item) => (
          <div key={item.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "4px 0" }}>
            <span>{item.name} ×{item.qty}</span>
            <span>${(item.qty * item.price).toFixed(2)}</span>
          </div>
        ))
      )}
      <div style={{ borderTop: "1px solid #e5e7eb", marginTop: 8, paddingTop: 8, fontWeight: 600, fontSize: 13, display: "flex", justifyContent: "space-between" }}>
        <span>{itemCount} item{itemCount !== 1 ? "s" : ""}</span>
        <span>${total.toFixed(2)}</span>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button className="btn btn--primary" onClick={() => setItems((prev) => [...prev, { id: Date.now(), name: "Donut", qty: 1, price: 1.49 }])}>
          + Add item
        </button>
        <button className="btn" onClick={() => setItems([])}>Clear</button>
      </div>
      <p className="hint" style={{ marginTop: 8 }}>
        <code>total</code>, <code>itemCount</code>, <code>isEmpty</code> are computed inline. They cannot go stale.
      </p>
    </div>
  );
}

function BadCart() {
  const [items, setItems] = useState<CartItem[]>([
    { id: 1, name: "Widget", qty: 2, price: 9.99 },
  ]);
  // ⚠️ Duplicating total in state — easy to forget to update it
  const [total, setTotal] = useState(19.98);

  const addItem = () => {
    // Deliberately "forgets" to update total to demonstrate the bug
    setItems((prev) => [...prev, { id: Date.now(), name: "Donut", qty: 1, price: 1.49 }]);
    // setTotal not called → out of sync!
  };

  return (
    <div className="demo-box">
      <h4>✗ Stored total — gets out of sync</h4>
      {items.map((item) => (
        <div key={item.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "4px 0" }}>
          <span>{item.name} ×{item.qty}</span>
          <span>${(item.qty * item.price).toFixed(2)}</span>
        </div>
      ))}
      <div style={{ borderTop: "1px solid #e5e7eb", marginTop: 8, paddingTop: 8, fontWeight: 600, fontSize: 13, display: "flex", justifyContent: "space-between" }}>
        <span>Total (from state):</span>
        <span style={{ color: "#ef4444" }}>${total.toFixed(2)}</span>
      </div>
      <button className="btn btn--primary" style={{ marginTop: 10 }} onClick={addItem}>
        + Add item (forgets total)
      </button>
      <p className="hint" style={{ marginTop: 8 }}>
        Adding an item doesn't update <code>total</code>. The real total is{" "}
        <strong>${items.reduce((s, i) => s + i.qty * i.price, 0).toFixed(2)}</strong> but
        state shows <strong style={{ color: "#ef4444" }}>${total.toFixed(2)}</strong>.
      </p>
    </div>
  );
}

function DerivedStateTab() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="demo-grid">
        <GoodCart />
        <BadCart />
      </div>
      <div className="demo-box">
        <pre className="codeblock codeblock--do">{`// ✓ Compute, don't store
const total     = items.reduce((s, i) => s + i.qty * i.price, 0);
const itemCount = items.reduce((s, i) => s + i.qty, 0);
const isEmpty   = items.length === 0;
// Always correct. Zero maintenance. No sync required.`}</pre>
        <pre className="codeblock codeblock--dont" style={{ marginTop: 10 }}>{`// ✗ Stored duplicate — two sources of truth
const [total, setTotal] = useState(0);

// Every mutation must remember to call setTotal.
// Miss one call-site and the UI lies.`}</pre>
      </div>
    </div>
  );
}

// ─── 3. useRef patterns ───────────────────────────────────────────────────────

// Pattern A: storing an interval ID
function IntervalDemo() {
  const [count, setCount] = useState(0);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const start = () => {
    if (intervalRef.current) return;
    intervalRef.current = setInterval(() => setCount((c) => c + 1), 500);
    setRunning(true);
  };

  const stop = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = null;
    setRunning(false);
  };

  useEffect(() => () => stop(), []); // cleanup on unmount

  return (
    <div className="demo-box">
      <h4>Interval ID in a ref</h4>
      <div style={{ fontSize: 24, fontWeight: 700, marginBottom: 10 }}>{count}</div>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn btn--primary" onClick={start} disabled={running}>Start</button>
        <button className="btn" onClick={stop} disabled={!running}>Stop</button>
      </div>
      <p className="hint" style={{ marginTop: 8 }}>
        <code>intervalRef.current</code> holds the ID. Storing it in{" "}
        <code>useState</code> would cause an extra re-render on start/stop.
      </p>
    </div>
  );
}

// Pattern B: previous value
function usePrevious<T>(value: T) {
  const ref = useRef<T>(value);
  useEffect(() => { ref.current = value; }); // runs after every render
  return ref.current; // returns the value from the previous render
}

function PreviousValueDemo() {
  const [text, setText] = useState("hello");
  const prev = usePrevious(text);

  return (
    <div className="demo-box">
      <h4>Previous value</h4>
      <input
        className="input-field"
        value={text}
        onChange={(e) => setText(e.target.value)}
        style={{ display: "block", width: "100%", marginBottom: 10 }}
      />
      <div style={{ fontSize: 13, display: "flex", flexDirection: "column", gap: 4 }}>
        <div><code>current:</code> <strong>{text}</strong></div>
        <div><code>previous:</code> <strong style={{ color: "#6b7280" }}>{prev}</strong></div>
      </div>
      <p className="hint" style={{ marginTop: 8 }}>
        The effect runs after render, so the ref holds the previous cycle's value.
      </p>
    </div>
  );
}

// Pattern C: stable callback (latest-ref pattern)
// Prevents stale closures in intervals/event listeners
function useLatest<T>(value: T) {
  const ref = useRef(value);
  ref.current = value; // always up to date, no effect needed
  return ref;
}

function StableCallbackDemo() {
  const [count, setCount] = useState(0);
  const countRef = useLatest(count);

  const logLatest = useCallback(() => {
    // Always reads the current count — no stale closure
    alert(`Current count is ${countRef.current}`);
  }, []); // empty deps — callback is stable forever

  return (
    <div className="demo-box">
      <h4>Stable callback (latest-ref)</h4>
      <div style={{ fontSize: 24, fontWeight: 700, marginBottom: 10 }}>{count}</div>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn" onClick={() => setCount((c) => c + 1)}>+1</button>
        <button className="btn btn--primary" onClick={logLatest}>
          Alert current count
        </button>
      </div>
      <p className="hint" style={{ marginTop: 8 }}>
        <code>logLatest</code> has empty deps but always reads the latest count via{" "}
        <code>countRef.current</code>. No stale closure, no dependency array churn.
      </p>
    </div>
  );
}

function UseRefTab() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="demo-grid">
        <IntervalDemo />
        <PreviousValueDemo />
      </div>
      <StableCallbackDemo />
      <div className="demo-box">
        <h4>The rule</h4>
        <pre className="codeblock">{`// useState  → value IS the UI. React re-renders when it changes.
// useRef     → value is USED BY the UI, but changes shouldn't re-render.

// Interval IDs, timeout handles     → ref (changing them is not a render)
// Previous value snapshots          → ref (reading doesn't drive the render)
// Latest value for stable callbacks → ref (the actual current value is in state)
// DOM node references               → ref (imperative handle, not declarative)

// The "latest ref" pattern:
const latestValue = useRef(value);
latestValue.current = value; // sync on every render, no effect needed
// Now use latestValue.current in any callback — always fresh.`}</pre>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Tab = "reducer" | "derived" | "ref";

export function StateManagementDemo() {
  const [tab, setTab] = useState<Tab>("reducer");
  return (
    <div>
      <div className="conv-tabs">
        {(["reducer", "derived", "ref"] as Tab[]).map((t) => (
          <button
            key={t}
            className={`conv-tab ${tab === t ? "conv-tab--active" : ""}`}
            onClick={() => setTab(t)}
          >
            {{ reducer: "useReducer", derived: "Derived state", ref: "useRef" }[t]}
          </button>
        ))}
      </div>
      {tab === "reducer" && <ReducerFormTab />}
      {tab === "derived" && <DerivedStateTab />}
      {tab === "ref"     && <UseRefTab />}
    </div>
  );
}

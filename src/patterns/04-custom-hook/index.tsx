/**
 * CUSTOM HOOK EXTRACTION PATTERN
 *
 * Pull stateful logic into a hook, export it separately.
 * Multiple components can share the *exact same behavior* with completely different markup.
 * This is the modern successor to the Container/Presentational split.
 *
 * When to use:
 *   ✓ The same logic is needed by two or more components with different UIs
 *   ✓ You want to test logic in isolation (hook tests via renderHook)
 *   ✓ Logic is complex enough that mixing it into a component body is noisy
 *
 * When NOT to use:
 *   ✗ Simple useState/useEffect that's only used in one place — just inline it
 *   ✗ When the "hook" would just re-export one useState call — don't abstract for its own sake
 *   ✗ When shared state is needed *across* components — reach for context instead
 */

import { useState, useCallback } from "react";

// ─── The shared hook — logic only, no JSX ────────────────────────────────────

type UseCounterOptions = {
  min?: number;
  max?: number;
  defaultValue?: number;
  step?: number;
};

function useCounter({
  min = 0,
  max = 10,
  defaultValue = 5,
  step = 1,
}: UseCounterOptions = {}) {
  const [count, setCount] = useState(defaultValue);

  const increment = useCallback(
    () => setCount((c) => Math.min(max, c + step)),
    [max, step]
  );
  const decrement = useCallback(
    () => setCount((c) => Math.max(min, c - step)),
    [min, step]
  );
  const reset = useCallback(() => setCount(defaultValue), [defaultValue]);

  return {
    count,
    increment,
    decrement,
    reset,
    atMin: count <= min,
    atMax: count >= max,
    percent: ((count - min) / (max - min)) * 100,
  };
}

// ─── UI A: classic +/- buttons ────────────────────────────────────────────────

function CounterButtons() {
  const { count, increment, decrement, reset, atMin, atMax } = useCounter();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <button className="btn" onClick={decrement} disabled={atMin}>
        −
      </button>
      <span style={{ minWidth: 24, textAlign: "center", fontWeight: 600 }}>
        {count}
      </span>
      <button className="btn" onClick={increment} disabled={atMax}>
        +
      </button>
      <button className="btn" onClick={reset} style={{ marginLeft: 8 }}>
        Reset
      </button>
    </div>
  );
}

// ─── UI B: a range slider — same logic, totally different markup ───────────────

function CounterSlider() {
  const { count, increment, decrement, percent } = useCounter({ step: 2 });
  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginBottom: 8,
        }}
      >
        <button className="btn" onClick={decrement}>
          ◀
        </button>
        <div
          style={{
            flex: 1,
            height: 8,
            background: "#e5e7eb",
            borderRadius: 4,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${percent}%`,
              height: "100%",
              background: "#3b82f6",
              transition: "width .15s",
            }}
          />
        </div>
        <button className="btn" onClick={increment}>
          ▶
        </button>
      </div>
      <div style={{ fontSize: 13, color: "#666" }}>
        Value: {count} ({Math.round(percent)}%)
      </div>
    </div>
  );
}

// ─── Demo ─────────────────────────────────────────────────────────────────────

export function CustomHookDemo() {
  return (
    <div className="demo-grid">
      <div className="demo-box">
        <h4>Button UI</h4>
        <CounterButtons />
      </div>
      <div className="demo-box">
        <h4>Progress Bar UI (step=2)</h4>
        <CounterSlider />
      </div>
    </div>
  );
}

/**
 * COMPONENT ARCHITECTURE
 *
 * Three rules that shape a healthy React component tree:
 *
 *  1. State colocation   — keep state as close to its consumer as possible.
 *                          Lift only when a second consumer actually appears.
 *
 *  2. Children as escape hatch — passing a subtree as props.children prevents
 *                          it re-rendering when the parent's own state changes.
 *                          This is not memo — it's a consequence of how JSX is evaluated.
 *
 *  3. Decomposition      — extract components at logical boundaries, not at line counts.
 *                          The right signal is independent re-render responsibility.
 *
 * When to use:
 *   ✓ Colocate: start with state inside the component that needs it
 *   ✓ Children escape: when a parent has fast-changing local state and stable subtrees
 *   ✓ Extract: when a subtree has its own state, or appears in multiple places
 *
 * When NOT to use:
 *   ✗ Don't lift state "just in case" — it causes unnecessary renders higher up
 *   ✗ Don't use children escape instead of fixing a bad state design
 *   ✗ Don't extract components to reduce line count — that's not a boundary
 */

import { useState, useRef, useEffect } from "react";

// ─── Shared: render counter ───────────────────────────────────────────────────

function RenderCounter({ label }: { label: string }) {
  const count = useRef(0);
  count.current += 1;
  return (
    <span key={count.current} className="render-counter">
      {label}: {count.current}
    </span>
  );
}

// ─── 1. State Colocation ──────────────────────────────────────────────────────

const COLORS = ["#6366f1", "#ec4899", "#f59e0b", "#10b981", "#3b82f6"];

// GOOD: ColorPicker owns its own state. The parent doesn't need to know.
function ColorPickerColocated() {
  const [color, setColor] = useState(COLORS[0]);
  return (
    <div>
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        {COLORS.map((c) => (
          <button
            key={c}
            onClick={() => setColor(c)}
            style={{
              width: 28, height: 28, borderRadius: "50%",
              background: c, border: color === c ? "3px solid #1a1a2e" : "2px solid transparent",
              cursor: "pointer",
            }}
          />
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ width: 40, height: 40, borderRadius: 6, background: color }} />
        <RenderCounter label="picker renders" />
      </div>
    </div>
  );
}

function ColocationGood() {
  const [note, setNote] = useState("");
  return (
    <div className="demo-box">
      <h4>✓ Colocated — picker owns its state</h4>
      <input
        className="input-field"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="type a note…"
        style={{ marginBottom: 10 }}
      />
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
        <RenderCounter label="parent renders" />
      </div>
      <ColorPickerColocated />
      <p className="hint" style={{ marginTop: 8 }}>
        Typing only re-renders the parent. Picking a color only re-renders the
        picker. They are independent.
      </p>
    </div>
  );
}

// BAD: color is lifted to the parent unnecessarily
function ColocationBad() {
  const [note, setNote] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  return (
    <div className="demo-box">
      <h4>✗ Lifted unnecessarily</h4>
      <input
        className="input-field"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="type a note…"
        style={{ marginBottom: 10 }}
      />
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
        <RenderCounter label="parent renders" />
      </div>
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        {COLORS.map((c) => (
          <button
            key={c}
            onClick={() => setColor(c)}
            style={{
              width: 28, height: 28, borderRadius: "50%",
              background: c, border: color === c ? "3px solid #1a1a2e" : "2px solid transparent",
              cursor: "pointer",
            }}
          />
        ))}
      </div>
      <div style={{ width: 40, height: 40, borderRadius: 6, background: color }} />
      <p className="hint" style={{ marginTop: 8 }}>
        Typing re-renders the whole parent (including the color swatch).
        Color picks also re-render the note input. Everything is coupled.
      </p>
    </div>
  );
}

function ColocationTab() {
  return (
    <div className="demo-grid">
      <ColocationGood />
      <ColocationBad />
    </div>
  );
}

// ─── 2. Children as Escape Hatch ─────────────────────────────────────────────

// SlowChild — simulates an expensive subtree (just shows its render count)
function SlowChild({ label }: { label: string }) {
  const count = useRef(0);
  count.current += 1;
  return (
    <div className="demo-box" style={{ background: "#f0fdf4", borderColor: "#86efac" }}>
      <strong style={{ fontSize: 13 }}>{label}</strong>
      <div style={{ marginTop: 6 }}>
        <span key={count.current} className="render-counter">
          renders: {count.current}
        </span>
      </div>
    </div>
  );
}

// FastParent — has rapidly-changing local state (a ticker)
function FastParent({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const [tick, setTick] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick((t) => t + 1), 300);
    return () => clearInterval(id);
  }, [running]);

  return (
    <div className="demo-box">
      <h4>{label}</h4>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <button
          className="btn"
          onClick={() => setRunning((r) => !r)}
        >
          {running ? "Stop ticker" : "Start ticker"}
        </button>
        <span style={{ fontSize: 13, color: "#6b7280" }}>tick: {tick}</span>
        <RenderCounter label="parent renders" />
      </div>
      {children}
    </div>
  );
}

function ChildrenEscapeTab() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <p className="hint">
        Start the ticker and watch the render count on "SlowChild". In the left box
        it re-renders on every tick. In the right box it renders once — not because
        of <code>memo</code>, but because of where <code>{"<SlowChild />"}</code>{" "}
        is <em>written</em>.
      </p>

      <div className="demo-grid">
        {/* BAD: SlowChild is written inside FastParent's render scope */}
        <div>
          <pre className="codeblock codeblock--dont" style={{ marginBottom: 10 }}>{`function BadExample() {
  return (
    // SlowChild is created HERE, inside
    // the component that re-renders on tick
    <FastParent>
      <SlowChild />
    </FastParent>
  );
}`}</pre>
          {/* We simulate this by using a wrapper that renders SlowChild directly */}
          <BadWrapper />
        </div>

        {/* GOOD: SlowChild is written in the outer scope, passed as children */}
        <div>
          <pre className="codeblock codeblock--do" style={{ marginBottom: 10 }}>{`function GoodExample() {
  // SlowChild is created HERE, in a scope
  // that does NOT re-render on tick
  return (
    <FastParent>
      <SlowChild />
    </FastParent>
  );
}`}</pre>
          <FastParent label="GoodExample (children as prop)">
            <SlowChild label="SlowChild — stays at 1" />
          </FastParent>
        </div>
      </div>

      <div className="demo-box">
        <h4>Why does this work?</h4>
        <pre className="codeblock">{`// JSX is just a function call:
// <SlowChild /> compiles to React.createElement(SlowChild, null)

// In BadExample, this call happens inside FastParent's render body.
// FastParent re-renders → createElement is called again → new element → React re-renders SlowChild.

// In GoodExample, the call happens in the OUTER component.
// The outer component doesn't re-render when FastParent's tick changes.
// React receives the same element object → skips re-rendering SlowChild.

// This is NOT memo. memo compares props. This avoids creating a new
// element object in the first place.`}</pre>
      </div>
    </div>
  );
}

// The "bad" version: a wrapper that internally renders SlowChild
// (simulates writing <SlowChild /> inside the ticking component)
function BadWrapper() {
  const [tick, setTick] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick((t) => t + 1), 300);
    return () => clearInterval(id);
  }, [running]);

  return (
    <div className="demo-box">
      <h4>BadExample (SlowChild inside render)</h4>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <button className="btn" onClick={() => setRunning((r) => !r)}>
          {running ? "Stop ticker" : "Start ticker"}
        </button>
        <span style={{ fontSize: 13, color: "#6b7280" }}>tick: {tick}</span>
        <RenderCounter label="parent renders" />
      </div>
      {/* SlowChild is written here — in BadWrapper's render, re-creates every tick */}
      <SlowChild label="SlowChild — re-renders every tick" />
    </div>
  );
}

// ─── 3. Decomposition Signals ─────────────────────────────────────────────────

function Rule({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rule">
      <h4 className="rule__title">{title}</h4>
      {children}
    </div>
  );
}

function DecompositionTab() {
  return (
    <div className="conv-section">
      <Rule title="Extract for independent re-render responsibility">
        <p className="conv-note">
          If a subtree has its own state or updates at a different rate than its
          siblings, it earns its own component boundary.
        </p>
        <div className="compare">
          <div className="compare__col compare__col--do">
            <div className="compare__label">✓ Independent</div>
            <pre className="codeblock codeblock--do">{`// LiveClock updates every second
// UserProfile doesn't change at all
// Keeping them in the same component re-renders
// UserProfile every second — wasteful

function Header() {
  return (
    <>
      <UserProfile />  {/* stable */}
      <LiveClock />    {/* ticks every second */}
    </>
  );
}`}</pre>
          </div>
          <div className="compare__col compare__col--dont">
            <div className="compare__label">✗ Inlined together</div>
            <pre className="codeblock codeblock--dont">{`function Header() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const { user } = useUser(); // re-runs every second
  return (
    <>
      <img src={user.avatar} />  {/* re-renders every second */}
      <span>{time.toLocaleTimeString()}</span>
    </>
  );
}`}</pre>
          </div>
        </div>
      </Rule>

      <Rule title="Extract when a subtree has its own lifecycle">
        <p className="conv-note">
          A useEffect or useReducer is a strong signal the code wants to be its
          own component. Data-fetching, subscriptions, animations — each is a
          natural boundary.
        </p>
        <div className="compare">
          <div className="compare__col compare__col--do">
            <div className="compare__label">✓ Own lifecycle</div>
            <pre className="codeblock codeblock--do">{`// The dropdown's open/close logic
// belongs to the dropdown, not the form
function SearchField() {
  return (
    <>
      <TextInput />
      <Suggestions />  {/* owns its own open state */}
    </>
  );
}`}</pre>
          </div>
          <div className="compare__col compare__col--dont">
            <div className="compare__label">✗ Mixed lifecycle</div>
            <pre className="codeblock codeblock--dont">{`function SearchField() {
  const [query, setQuery]     = useState("");
  const [isOpen, setIsOpen]   = useState(false);
  const [results, setResults] = useState([]);

  // All three lifecycles in one component —
  // hard to test, hard to reuse, hard to read
  useEffect(() => { fetch(query).then(setResults) }, [query]);
  // ...
}`}</pre>
          </div>
        </div>
      </Rule>

      <Rule title="Line count is not a signal">
        <p className="conv-note">
          A 200-line component with one clear responsibility is better than two
          100-line components split arbitrarily. Extract at logical boundaries —
          not at a line threshold.
        </p>
        <div className="compare">
          <div className="compare__col compare__col--do">
            <div className="compare__label">✓ Logical split</div>
            <pre className="codeblock codeblock--do">{`// PaymentForm.tsx — one responsibility
// even if it's 200 lines

// Extracted because it has its own state:
function CardNumberInput() { … }
function ExpiryInput()     { … }
function CVVInput()        { … }`}</pre>
          </div>
          <div className="compare__col compare__col--dont">
            <div className="compare__label">✗ Arbitrary split</div>
            <pre className="codeblock codeblock--dont">{`// "Too long, split it"
function PaymentFormTop() {
  // first half of the form JSX
}
function PaymentFormBottom() {
  // second half — now you have two
  // tightly coupled components with
  // props threading between them`}</pre>
          </div>
        </div>
      </Rule>

      <Rule title="children escape hatch beats React.memo for stable subtrees">
        <p className="conv-note">
          <code>React.memo</code> compares props after the element is created.
          The children pattern prevents creating a new element at all — cheaper,
          and no stale-closure risk from memo's comparison.
        </p>
        <div className="compare">
          <div className="compare__col compare__col--do">
            <div className="compare__label">✓ Children pattern</div>
            <pre className="codeblock codeblock--do">{`function App() {
  // SlowTree is created here — won't
  // re-render when FastShell ticks
  return (
    <FastShell>
      <SlowTree />
    </FastShell>
  );
}`}</pre>
          </div>
          <div className="compare__col compare__col--dont">
            <div className="compare__label">△ memo (still useful, different cases)</div>
            <pre className="codeblock codeblock--dont">{`// memo is the right tool when:
// - you can't restructure the component tree
// - the component receives many props and
//   most of them are stable primitives
const SlowTree = React.memo(function SlowTree(props) {
  // ...
});`}</pre>
          </div>
        </div>
      </Rule>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Tab = "colocation" | "escape" | "decomposition";

export function ComponentArchitectureDemo() {
  const [tab, setTab] = useState<Tab>("colocation");
  return (
    <div>
      <div className="conv-tabs">
        {(["colocation", "escape", "decomposition"] as Tab[]).map((t) => (
          <button
            key={t}
            className={`conv-tab ${tab === t ? "conv-tab--active" : ""}`}
            onClick={() => setTab(t)}
          >
            {{ colocation: "State colocation", escape: "Children escape hatch", decomposition: "Decomposition signals" }[t]}
          </button>
        ))}
      </div>
      {tab === "colocation"    && <ColocationTab />}
      {tab === "escape"        && <ChildrenEscapeTab />}
      {tab === "decomposition" && <DecompositionTab />}
    </div>
  );
}

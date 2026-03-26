/**
 * DECISION FRAMEWORKS
 *
 * Structured question trees for the four decisions you face most often:
 *
 *  1. Which hook?          — useState, useReducer, useRef, useMemo, useCallback, useEffect
 *  2. Should I abstract?   — inline vs. hook vs. component vs. utility vs. context
 *  3. Component API        — props vs. children vs. compound vs. headless vs. render props
 *  4. Async placement      — React Query vs. event handler vs. useEffect vs. Server Action
 *
 * Each framework is an interactive tree: answer yes/no questions, get a
 * recommendation with rationale. No pattern is universally correct —
 * the trees encode the trade-offs, not the absolute truth.
 */

import { useState } from "react";

// ─── Reusable decision tree engine ────────────────────────────────────────────

type LeafNode = {
  id: string;
  type: "leaf";
  answer: string;
  badge: string;
  badgeColor: string;
  rationale: string;
  seePattern?: string;
};

type BranchNode = {
  id: string;
  type: "branch";
  question: string;
  hint?: string;
  yes: string;
  no: string;
};

type TreeNode = BranchNode | LeafNode;

type Crumb = { question: string; chose: "yes" | "no" };

function DecisionTree({ nodes, rootId }: { nodes: Record<string, TreeNode>; rootId: string }) {
  const [currentId, setCurrentId] = useState(rootId);
  const [crumbs, setCrumbs] = useState<Crumb[]>([]);

  const current = nodes[currentId];

  const choose = (answer: "yes" | "no") => {
    if (current.type !== "branch") return;
    setCrumbs((c) => [...c, { question: current.question, chose: answer }]);
    setCurrentId(answer === "yes" ? current.yes : current.no);
  };

  const restart = () => {
    setCurrentId(rootId);
    setCrumbs([]);
  };

  const stepBack = () => {
    if (crumbs.length === 0) return;
    const prev = crumbs[crumbs.length - 1];
    // Walk from root to find the node before the last crumb
    let nodeId = rootId;
    for (let i = 0; i < crumbs.length - 1; i++) {
      const n = nodes[nodeId];
      if (n.type !== "branch") break;
      nodeId = crumbs[i].chose === "yes" ? n.yes : n.no;
    }
    setCurrentId(nodeId);
    setCrumbs((c) => c.slice(0, -1));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* Breadcrumb trail */}
      {crumbs.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {crumbs.map((c, i) => (
            <div key={i} style={{ display: "flex", alignItems: "baseline", gap: 8, fontSize: 13, opacity: 0.6 }}>
              <span style={{ minWidth: 16, color: "#9ca3af", fontSize: 11 }}>{i + 1}.</span>
              <span style={{ color: "#374151" }}>{c.question}</span>
              <span style={{
                fontSize: 11, fontWeight: 700, padding: "1px 7px", borderRadius: 999,
                background: c.chose === "yes" ? "#dcfce7" : "#fef2f2",
                color: c.chose === "yes" ? "#15803d" : "#991b1b",
                border: `1px solid ${c.chose === "yes" ? "#86efac" : "#fca5a5"}`,
                flexShrink: 0,
              }}>
                {c.chose === "yes" ? "Yes" : "No"}
              </span>
            </div>
          ))}
          <div style={{ height: 1, background: "#e5e7eb", margin: "4px 0" }} />
        </div>
      )}

      {/* Current node */}
      {current.type === "branch" ? (
        <div className="demo-box" style={{ background: "#f8fafc" }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: "#1a1a2e", marginBottom: current.hint ? 6 : 14, lineHeight: 1.4 }}>
            {current.question}
          </div>
          {current.hint && (
            <p className="hint" style={{ marginBottom: 14 }}>{current.hint}</p>
          )}
          <div style={{ display: "flex", gap: 10 }}>
            <button
              className="btn btn--primary"
              style={{ minWidth: 72 }}
              onClick={() => choose("yes")}
            >
              Yes
            </button>
            <button
              className="btn"
              style={{ minWidth: 72 }}
              onClick={() => choose("no")}
            >
              No
            </button>
          </div>
        </div>
      ) : (
        <div style={{
          border: `2px solid ${current.badgeColor}`,
          borderRadius: 10,
          overflow: "hidden",
        }}>
          <div style={{ background: current.badgeColor, padding: "10px 16px", display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 18 }}>→</span>
            <strong style={{ color: "white", fontSize: 15 }}>{current.answer}</strong>
            <span style={{
              marginLeft: "auto", fontSize: 11, fontWeight: 700, padding: "2px 10px",
              borderRadius: 999, background: "rgba(255,255,255,.25)", color: "white",
            }}>
              {current.badge}
            </span>
          </div>
          <div style={{ padding: "12px 16px", background: current.badgeColor + "0d" }}>
            <p style={{ margin: 0, fontSize: 13, color: "#374151", lineHeight: 1.6 }}>
              {current.rationale}
            </p>
            {current.seePattern && (
              <p className="hint" style={{ marginTop: 8 }}>
                See pattern: <code>{current.seePattern}</code>
              </p>
            )}
          </div>
        </div>
      )}

      {/* Navigation */}
      <div style={{ display: "flex", gap: 8 }}>
        {crumbs.length > 0 && (
          <button className="btn" style={{ fontSize: 12 }} onClick={stepBack}>← Back</button>
        )}
        {(crumbs.length > 0 || current.type === "leaf") && (
          <button className="btn" style={{ fontSize: 12 }} onClick={restart}>↺ Start over</button>
        )}
      </div>
    </div>
  );
}

// ─── Tree 1: Which hook? ──────────────────────────────────────────────────────

const HOOK_NODES: Record<string, TreeNode> = {
  root: {
    id: "root", type: "branch",
    question: "Does this value need to trigger a re-render when it changes?",
    hint: "Will the UI look different when this value changes?",
    yes: "drives-ui", no: "use-ref",
  },
  "use-ref": {
    id: "use-ref", type: "leaf",
    answer: "useRef",
    badge: "No re-render",
    badgeColor: "#6b7280",
    rationale: "Values that belong to the component but don't drive the UI: interval IDs, timeout handles, previous value snapshots, DOM node references, stable event handler refs (the 'latest ref' pattern).",
    seePattern: "13 — State Management / useRef tab",
  },
  "drives-ui": {
    id: "drives-ui", type: "branch",
    question: "Is it a side effect that syncs with an external system?",
    hint: "e.g. subscribing to a WebSocket, setting document.title, starting an animation based on props.",
    yes: "use-effect", no: "not-effect",
  },
  "use-effect": {
    id: "use-effect", type: "leaf",
    answer: "useEffect",
    badge: "Synchronisation",
    badgeColor: "#f59e0b",
    rationale: "Synchronise with something outside React (DOM, browser API, subscription, timer). Run setup + return cleanup. Rule: if you can derive the value without a side effect, don't use useEffect — compute it inline.",
  },
  "not-effect": {
    id: "not-effect", type: "branch",
    question: "Is it state shared across components without a clear parent-child path?",
    hint: "Would you need to prop-drill through 2+ unrelated components to pass it?",
    yes: "use-context", no: "not-context",
  },
  "use-context": {
    id: "use-context", type: "leaf",
    answer: "useContext",
    badge: "Shared implicit state",
    badgeColor: "#8b5cf6",
    rationale: "Context eliminates prop-drilling for state that belongs to many parts of the tree (theme, auth, i18n). Pair with context splitting (pattern 11): separate the value context from the dispatch context to avoid re-rendering all consumers on every change.",
    seePattern: "11 — Provider Composition",
  },
  "not-context": {
    id: "not-context", type: "branch",
    question: "Is it a stable function reference needed by a memoised child or as a useEffect dependency?",
    hint: "Would an unstable function reference cause the child to re-render or the effect to re-run unnecessarily?",
    yes: "use-callback", no: "not-callback",
  },
  "use-callback": {
    id: "use-callback", type: "leaf",
    answer: "useCallback",
    badge: "Stable function ref",
    badgeColor: "#3b82f6",
    rationale: "useCallback(fn, deps) returns the same function reference as long as deps are stable. Useful when: (a) the function is passed to a React.memo child as a prop, or (b) the function is a useEffect dependency. If neither applies, recreating the function on every render is harmless.",
  },
  "not-callback": {
    id: "not-callback", type: "branch",
    question: "Is it an expensive computation that should only rerun when its inputs change?",
    hint: "Would you want to skip re-running this if unrelated state changed? Think: filtering large lists, complex derivations.",
    yes: "use-memo", no: "not-memo",
  },
  "use-memo": {
    id: "use-memo", type: "leaf",
    answer: "useMemo",
    badge: "Stable derived value",
    badgeColor: "#10b981",
    rationale: "useMemo(fn, deps) memoises the result. Use it when: (a) the result is a referentially stable object/array passed to a memo() child, (b) the result is a useEffect dependency, or (c) the computation is genuinely expensive (> 1ms — measure first). For values only read in JSX, the recomputation cost is usually negligible.",
    seePattern: "16 — Performance / Memoisation tab",
  },
  "not-memo": {
    id: "not-memo", type: "branch",
    question: "Does the state involve 3+ related fields that transition together with guards or logic?",
    hint: "e.g. a multi-step form, a wizard, async state machine, or state where one action updates multiple fields.",
    yes: "use-reducer", no: "use-state",
  },
  "use-reducer": {
    id: "use-reducer", type: "leaf",
    answer: "useReducer",
    badge: "Complex coordinated state",
    badgeColor: "#6366f1",
    rationale: "useReducer shines when: (1) multiple fields change together as a unit, (2) the next state depends on the previous state with guards, (3) you want to extract and test state transitions in isolation, (4) dispatch is stable and can be passed down without recreating it. Its dispatch is referentially stable — safe to put in a split context.",
    seePattern: "13 — State Management / useReducer tab",
  },
  "use-state": {
    id: "use-state", type: "leaf",
    answer: "useState",
    badge: "Simple reactive state",
    badgeColor: "#ec4899",
    rationale: "The default for UI state: booleans, strings, numbers, small objects. If you find yourself writing multiple setX calls to handle one logical action, or managing transitions manually, that's the signal to graduate to useReducer.",
  },
};

function WhichHookTree() {
  return <DecisionTree nodes={HOOK_NODES} rootId="root" />;
}

// ─── Tree 2: Should I abstract? ───────────────────────────────────────────────

const ABSTRACT_NODES: Record<string, TreeNode> = {
  root: {
    id: "root", type: "branch",
    question: "Is this code (logic or UI) used in more than one place right now?",
    hint: "Not 'might be used' — only abstract for a real, present second consumer.",
    yes: "shared", no: "complex-enough",
  },
  "complex-enough": {
    id: "complex-enough", type: "branch",
    question: "Is the logic complex enough to benefit from isolated testing?",
    hint: "Would a unit test for this logic, separate from its host component, be valuable?",
    yes: "extract-for-testing", no: "keep-inline",
  },
  "keep-inline": {
    id: "keep-inline", type: "leaf",
    answer: "Keep it inline",
    badge: "No abstraction needed",
    badgeColor: "#6b7280",
    rationale: "Duplication is far cheaper than the wrong abstraction. Inline code is easy to understand, easy to delete, and has no indirection cost. The rule: don't abstract until a second real consumer appears, or until the inline version is provably harder to understand than the abstraction would be.",
  },
  "extract-for-testing": {
    id: "extract-for-testing", type: "branch",
    question: "Does the code include JSX / rendering?",
    yes: "extract-component-single", no: "extract-hook-single",
  },
  "extract-component-single": {
    id: "extract-component-single", type: "leaf",
    answer: "Extract a component (same file)",
    badge: "Encapsulation",
    badgeColor: "#6366f1",
    rationale: "If the subtree has its own state or a lifecycle that's independent of the parent, extract it as a component in the same file (not exported). Move it to its own file only when it grows or needs to be shared. This is not about line count — it's about independent re-render responsibility.",
    seePattern: "12 — Component Architecture",
  },
  "extract-hook-single": {
    id: "extract-hook-single", type: "leaf",
    answer: "Extract a custom hook",
    badge: "Testable logic",
    badgeColor: "#8b5cf6",
    rationale: "A hook is the right abstraction when: (1) the logic is complex enough to test with renderHook(), (2) it involves multiple useState/useEffect/useRef calls around one concern. Name it after what it does: useDisclosure, useIntersection — not useHelper.",
    seePattern: "04 — Custom Hook Extraction",
  },
  shared: {
    id: "shared", type: "branch",
    question: "Does the code include JSX / rendering?",
    yes: "ui-shared", no: "logic-shared",
  },
  "logic-shared": {
    id: "logic-shared", type: "branch",
    question: "Does it use any React hooks (useState, useEffect, etc.)?",
    yes: "extract-hook", no: "extract-util",
  },
  "extract-util": {
    id: "extract-util", type: "leaf",
    answer: "Extract a utility function",
    badge: "Pure function",
    badgeColor: "#10b981",
    rationale: "Pure functions with no React dependency are the easiest abstraction: zero coupling, trivially testable, no hook rules. Name files after what they do: format-currency.ts, parse-date.ts — not utils.ts. Catch-all util files become dumping grounds.",
    seePattern: "08 — Conventions / Macro tab",
  },
  "extract-hook": {
    id: "extract-hook", type: "branch",
    question: "Is the state / behavior needed by many unrelated parts of the tree?",
    hint: "Would it require prop-drilling through 2+ unrelated component layers?",
    yes: "context-hook", no: "plain-hook",
  },
  "plain-hook": {
    id: "plain-hook", type: "leaf",
    answer: "Custom hook (shared)",
    badge: "Reusable logic",
    badgeColor: "#8b5cf6",
    rationale: "Extract to a shared hooks/ directory when 2+ real consumers exist. Keep each hook focused on one concern. Expose a clean API — callers shouldn't need to understand the internals. The hook is the equivalent of a service layer: it owns the 'how', components own the 'what to render'.",
    seePattern: "04 — Custom Hook Extraction",
  },
  "context-hook": {
    id: "context-hook", type: "leaf",
    answer: "Context + custom hook",
    badge: "Implicit shared state",
    badgeColor: "#8b5cf6",
    rationale: "Create a context + a useXxx() hook that reads it. The hook encapsulates the useContext call and can throw a clear error if used outside the provider. Consider splitting the context into value and dispatch variants (pattern 11) if the state changes frequently.",
    seePattern: "11 — Provider Composition",
  },
  "ui-shared": {
    id: "ui-shared", type: "branch",
    question: "Does the UI need to look different in different places?",
    hint: "Would callers need to customise the markup, not just the data?",
    yes: "ui-variant", no: "ui-same",
  },
  "ui-same": {
    id: "ui-same", type: "leaf",
    answer: "Shared component",
    badge: "Reusable UI",
    badgeColor: "#6366f1",
    rationale: "Extract to a shared components/ directory. The component owns its markup and style. Pass data and callbacks via props. If the component has multiple named regions that callers fill, consider the Named Slots pattern. If callers need to change the root element, consider asChild.",
    seePattern: "07 — Named Slots / 05 — asChild",
  },
  "ui-variant": {
    id: "ui-variant", type: "branch",
    question: "Do all variants share implicit state that sub-parts need to access?",
    hint: "Like a Tabs component where Trigger and Panel both need to know the active tab.",
    yes: "compound", no: "headless",
  },
  "compound": {
    id: "compound", type: "leaf",
    answer: "Compound Components",
    badge: "Shared implicit state",
    badgeColor: "#6366f1",
    rationale: "Use when sub-parts (Tabs.Trigger, Tabs.Panel) need to share state that the parent owns, without prop-drilling. Consumers compose the pieces in any order. The parent holds state in context; children are purely presentational.",
    seePattern: "02 — Compound Components",
  },
  "headless": {
    id: "headless", type: "leaf",
    answer: "Headless Component / Hook",
    badge: "Logic without markup",
    badgeColor: "#ec4899",
    rationale: "When callers need full control of the markup — different visual designs for the same behavior — extract to a hook (or headless component). The hook exports state + handlers; each consumer builds their own DOM. This is how Radix, Headless UI, and React Aria work.",
    seePattern: "01 — Headless Component",
  },
};

function ShouldAbstractTree() {
  return <DecisionTree nodes={ABSTRACT_NODES} rootId="root" />;
}

// ─── Tree 3: Component API design ─────────────────────────────────────────────

const COMPONENT_API_NODES: Record<string, TreeNode> = {
  root: {
    id: "root", type: "branch",
    question: "Do callers need full control over the markup — your component provides only behavior?",
    hint: "Different consumers will have completely different visual designs for the same logic.",
    yes: "headless", no: "has-markup",
  },
  "headless": {
    id: "headless", type: "leaf",
    answer: "Headless component / Custom hook",
    badge: "Logic without markup",
    badgeColor: "#ec4899",
    rationale: "Export a hook. The hook owns the state and event handlers. Each caller builds their own DOM. This is the most flexible API — callers are never constrained by your markup decisions. Used by Radix, Headless UI, React Aria.",
    seePattern: "01 — Headless Component",
  },
  "has-markup": {
    id: "has-markup", type: "branch",
    question: "Does the component consist of multiple sub-parts that share implicit state?",
    hint: "Like Tabs (List + Trigger + Panel), Accordion, or Select — where children need to know about each other.",
    yes: "compound-q", no: "single-part",
  },
  "compound-q": {
    id: "compound-q", type: "branch",
    question: "Do callers need control over the layout (order and placement) of the sub-parts?",
    hint: "e.g. they want to put the trigger after the panel, or interleave with other elements.",
    yes: "compound", no: "slot-fixed",
  },
  "compound": {
    id: "compound", type: "leaf",
    answer: "Compound Components",
    badge: "Shared state, flexible layout",
    badgeColor: "#6366f1",
    rationale: "Parent holds state in context. Named sub-components consume it. Callers compose the pieces in any order inside the parent. The API is expressive and reads like HTML: <Tabs><Tabs.List>…</Tabs.List><Tabs.Panel>…</Tabs.Panel></Tabs>.",
    seePattern: "02 — Compound Components",
  },
  "slot-fixed": {
    id: "slot-fixed", type: "leaf",
    answer: "Named Slots (prop-based)",
    badge: "Fixed layout, pluggable regions",
    badgeColor: "#f59e0b",
    rationale: "The component owns the layout. Callers fill named regions via props: header={…}, footer={…}. Simpler than compound components when callers don't need to reorder regions. Each slot prop is optional — omitting it hides that region cleanly.",
    seePattern: "07 — Named Slots",
  },
  "single-part": {
    id: "single-part", type: "branch",
    question: "Does the component need to wrap what it observes — the consumer's element is inside it?",
    hint: "e.g. IntersectionObserver, drag-and-drop zone, focus trap — the component must contain the target DOM node.",
    yes: "render-props", no: "no-wrap",
  },
  "render-props": {
    id: "render-props", type: "leaf",
    answer: "Render Props",
    badge: "Wrapping required",
    badgeColor: "#10b981",
    rationale: "When the component must physically wrap the consumer's markup to attach a ref or event listener, a hook alone can't do it — a render prop is the right tool. The component manages the observation; the caller decides what to render with the state injected via children-as-function.",
    seePattern: "06 — Render Props",
  },
  "no-wrap": {
    id: "no-wrap", type: "branch",
    question: "Do callers ever need to change the root element type (e.g. <button> → <a> → <Link>)?",
    hint: "Design system buttons that sometimes need to be anchor tags, or have router Link behavior.",
    yes: "as-child", no: "plain-props",
  },
  "as-child": {
    id: "as-child", type: "leaf",
    answer: "asChild / Slot",
    badge: "Element delegation",
    badgeColor: "#6366f1",
    rationale: "When callers need to change the root element without wrapping it, use the Slot pattern. The component merges its className, event handlers, and a11y props onto the caller's element. No wrapper node in the DOM. Radix's standard for polymorphic components.",
    seePattern: "05 — asChild / Slot",
  },
  "plain-props": {
    id: "plain-props", type: "leaf",
    answer: "Props API",
    badge: "Explicit, typed",
    badgeColor: "#3b82f6",
    rationale: "The simplest and most discoverable API: every option is an explicit, typed prop. Prefer this as the default — only reach for more advanced patterns when plain props create friction (too many props, layout inflexibility, or element type constraints).",
  },
};

function ComponentAPITree() {
  return <DecisionTree nodes={COMPONENT_API_NODES} rootId="root" />;
}

// ─── Tree 4: Async placement ──────────────────────────────────────────────────

const ASYNC_NODES: Record<string, TreeNode> = {
  root: {
    id: "root", type: "branch",
    question: "Is this data fetched from a remote server (API, database)?",
    hint: "The result will be displayed in the UI and may be needed by multiple components.",
    yes: "server-data", no: "not-fetch",
  },
  "server-data": {
    id: "server-data", type: "branch",
    question: "Is it triggered by a user action (button click, form submit) rather than component mount?",
    hint: "i.e. it's a mutation / command, not a query / read.",
    yes: "mutation", no: "react-query",
  },
  "react-query": {
    id: "react-query", type: "leaf",
    answer: "React Query — useQuery",
    badge: "Server state / cache",
    badgeColor: "#10b981",
    rationale: "useQuery gives you caching, deduplication, background refresh, stale-while-revalidate, and request deduplication for free. The cache is the source of truth — don't copy the data into useState. Use a key factory so invalidation is precise.",
    seePattern: "09 — Data Fetching",
  },
  "mutation": {
    id: "mutation", type: "leaf",
    answer: "React Query — useMutation",
    badge: "Server action + cache invalidation",
    badgeColor: "#10b981",
    rationale: "useMutation handles loading/error state, optimistic updates, and cache invalidation via onSuccess. Always invalidate or setQueryData in onSuccess so the UI stays in sync. For actions that are very likely to succeed, consider optimistic updates (see system design / data flow).",
    seePattern: "09 — Data Fetching / 17 — System Design",
  },
  "not-fetch": {
    id: "not-fetch", type: "branch",
    question: "Does it need to run whenever a dependency changes (reactive synchronisation)?",
    hint: "e.g. setting document.title when a prop changes, subscribing to a WebSocket, starting an animation.",
    yes: "use-effect-q", no: "not-reactive",
  },
  "use-effect-q": {
    id: "use-effect-q", type: "branch",
    question: "Could the effect be replaced by deriving the value inline instead?",
    hint: "Is the 'effect' just computing a value from existing state — like filtering a list or formatting a date?",
    yes: "derived", no: "real-effect",
  },
  "derived": {
    id: "derived", type: "leaf",
    answer: "Compute it inline — no useEffect needed",
    badge: "Derived state",
    badgeColor: "#3b82f6",
    rationale: "The most common useEffect misuse: using it to sync derived state. If you can compute the value from existing props/state during render, do so. Inline computation is always in sync; useEffect-synced state has an extra render lag and can cause infinite loops.",
    seePattern: "13 — State Management / Derived state tab",
  },
  "real-effect": {
    id: "real-effect", type: "leaf",
    answer: "useEffect",
    badge: "Reactive side effect",
    badgeColor: "#f59e0b",
    rationale: "useEffect is for synchronising with external systems: DOM manipulation, subscriptions, timers, browser APIs. Always return a cleanup function. Treat every dep as something that triggers re-synchronisation — if a dep changes too often, that's a signal to fix its stability upstream.",
  },
  "not-reactive": {
    id: "not-reactive", type: "branch",
    question: "Is it a direct response to a user action (click, submit)?",
    yes: "event-handler", no: "initialisation",
  },
  "event-handler": {
    id: "event-handler", type: "leaf",
    answer: "Async event handler (try/catch)",
    badge: "User-triggered, one-shot",
    badgeColor: "#6366f1",
    rationale: "User events should be handled in event handlers — not useEffect. An async onClick can await directly and handle errors with try/catch. For async operations that need loading/error state in the UI, pair with AsyncState<T> (pattern 10) or use React Query's useMutation.",
    seePattern: "10 — Error Handling / Async state tab",
  },
  "initialisation": {
    id: "initialisation", type: "leaf",
    answer: "useState lazy initialiser or module-level code",
    badge: "One-time setup",
    badgeColor: "#6b7280",
    rationale: "If the async work happens once at startup (reading localStorage, parsing URL params), use useState's lazy initialiser: useState(() => JSON.parse(localStorage.getItem('x'))). For module-level singletons (queryClient, store), initialise at module scope — outside any component.",
    seePattern: "14 — State Architecture / Persistent tab",
  },
};

function AsyncPlacementTree() {
  return <DecisionTree nodes={ASYNC_NODES} rootId="root" />;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Tab = "hook" | "abstract" | "api" | "async";

const TABS: { id: Tab; label: string; description: string }[] = [
  { id: "hook",     label: "Which hook?",         description: "useState · useReducer · useRef · useMemo · useCallback · useEffect · useContext" },
  { id: "abstract", label: "Should I abstract?",  description: "inline · custom hook · component · utility · context" },
  { id: "api",      label: "Component API",        description: "props · children · compound · headless · render props · asChild" },
  { id: "async",    label: "Async placement",      description: "React Query · useMutation · useEffect · event handler" },
];

export function DecisionFrameworksDemo() {
  const [tab, setTab] = useState<Tab>("hook");
  const active = TABS.find((t) => t.id === tab)!;
  return (
    <div>
      <div className="conv-tabs" style={{ flexWrap: "wrap" }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`conv-tab ${tab === t.id ? "conv-tab--active" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <p className="hint" style={{ marginBottom: 16 }}>{active.description}</p>

      {tab === "hook"     && <WhichHookTree />}
      {tab === "abstract" && <ShouldAbstractTree />}
      {tab === "api"      && <ComponentAPITree />}
      {tab === "async"    && <AsyncPlacementTree />}
    </div>
  );
}

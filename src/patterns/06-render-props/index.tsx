/**
 * RENDER PROPS PATTERN
 *
 * A component receives a function as a prop (or as children) and calls it
 * with internal state. The caller decides what to render with that state.
 *
 * Note: largely replaced by custom hooks for *logic sharing*, but still
 * uniquely useful when the provider needs to wrap the consumer's markup
 * (e.g., drag-and-drop, virtual lists, intersection observers).
 *
 * When to use:
 *   ✓ The component must *wrap* the consumer's markup (hooks can't do this)
 *   ✓ Inversion of control: the library owns the "when", the caller owns the "what"
 *   ✓ Cross-cutting concerns attached to a DOM node (scroll, resize, drag, intersection)
 *
 * When NOT to use:
 *   ✗ Pure logic sharing — a custom hook is simpler and composable
 *   ✗ Deep nesting creates "callback hell" (multiple render-prop components nested)
 *   ✗ When you can achieve the same result with compound components + context
 */

import { useState, useRef, useCallback } from "react";

// ─── IntersectionTracker — must *wrap* the target element ────────────────────
// A hook can observe, but the render-prop form owns the ref attachment
// and provides the element in-tree. That's what makes it still useful.

type IntersectionState = { isVisible: boolean; ratio: number };
type IntersectionChildren = (state: IntersectionState) => React.ReactNode;

function IntersectionTracker({
  children,
  threshold = 0.5,
}: {
  children: IntersectionChildren;
  threshold?: number;
}) {
  const [state, setState] = useState<IntersectionState>({
    isVisible: false,
    ratio: 0,
  });

  const observer = useRef<IntersectionObserver | null>(null);

  const ref = useCallback(
    (node: HTMLDivElement | null) => {
      observer.current?.disconnect();
      if (!node) return;
      observer.current = new IntersectionObserver(
        ([entry]) =>
          setState({ isVisible: entry.isIntersecting, ratio: entry.intersectionRatio }),
        { threshold }
      );
      observer.current.observe(node);
    },
    [threshold]
  );

  return (
    // The component wraps whatever the caller renders — a hook alone can't do this
    <div ref={ref}>{children(state)}</div>
  );
}

// ─── Demo ─────────────────────────────────────────────────────────────────────

export function RenderPropsDemo() {
  return (
    <div>
      <p className="hint">Scroll down so the green box enters the viewport.</p>

      <div style={{ height: 120, overflow: "auto", border: "1px solid #e5e7eb", borderRadius: 8 }}>
        <div style={{ height: 200, display: "flex", alignItems: "flex-end", padding: 8 }}>
          {/* The render prop: we receive { isVisible, ratio } and decide what to render */}
          <IntersectionTracker threshold={0.8}>
            {({ isVisible, ratio }) => (
              <div
                className="demo-box"
                style={{
                  width: "100%",
                  background: isVisible ? "#dcfce7" : "#fef2f2",
                  borderColor: isVisible ? "#86efac" : "#fca5a5",
                  transition: "background 0.3s, border-color 0.3s",
                }}
              >
                <strong>{isVisible ? "✓ Visible" : "✗ Not visible"}</strong>
                <div style={{ fontSize: 13, color: "#555", marginTop: 4 }}>
                  Intersection ratio: {(ratio * 100).toFixed(0)}%
                </div>
              </div>
            )}
          </IntersectionTracker>
        </div>
      </div>

      <p className="hint" style={{ marginTop: 12 }}>
        The <code>&lt;IntersectionTracker&gt;</code> must wrap the element it
        observes — a hook can't do that. The caller decides how to render the
        state (color, label, animation, anything).
      </p>
    </div>
  );
}

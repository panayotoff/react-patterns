/**
 * HEADLESS COMPONENT PATTERN
 *
 * Separate logic/state from markup entirely.
 * The hook owns *what* happens; callers own *how it looks*.
 *
 * When to use:
 *   ✓ Building a component library where consumers control all styling
 *   ✓ The same behavior (toggle, combobox, focus-trap) needs multiple visual designs
 *   ✓ You want to ship "unstyled" primitives — like Radix UI, Headless UI, React Aria
 *
 * When NOT to use:
 *   ✗ Internal app components where you own both sides — just write the component
 *   ✗ Simple one-off UI that won't be reused in different visual contexts
 *   ✗ When callers don't need markup control (adds indirection for no gain)
 */

import { useState } from "react";

// ─── The headless hook — pure logic, no JSX ──────────────────────────────────

function useDisclosure(defaultOpen = false) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  return {
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    toggle: () => setIsOpen((v) => !v),
  };
}

// ─── Two completely different UIs powered by the same hook ───────────────────

function NativeDisclosure() {
  const { isOpen, toggle } = useDisclosure();
  return (
    <div>
      <button className="btn" onClick={toggle}>
        {isOpen ? "▲ Hide" : "▼ Show"} details
      </button>
      {isOpen && (
        <p className="callout">
          This panel is shown/hidden by <code>useDisclosure</code>.
        </p>
      )}
    </div>
  );
}

function BadgeDisclosure() {
  const { isOpen, toggle } = useDisclosure(true);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <span
        className={`badge ${isOpen ? "badge--green" : "badge--red"}`}
        onClick={toggle}
        style={{ cursor: "pointer" }}
      >
        {isOpen ? "● Active" : "● Inactive"} (click me)
      </span>
      {isOpen && (
        <span style={{ color: "#555", fontSize: 13 }}>
          Same hook, totally different DOM.
        </span>
      )}
    </div>
  );
}

export function HeadlessDemo() {
  return (
    <div className="demo-grid">
      <div className="demo-box">
        <h4>Button + Panel</h4>
        <NativeDisclosure />
      </div>
      <div className="demo-box">
        <h4>Toggle Badge</h4>
        <BadgeDisclosure />
      </div>
    </div>
  );
}

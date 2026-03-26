/**
 * NAMED SLOTS PATTERN
 *
 * Pass named regions as props instead of cramming everything into children.
 * The host component defines the layout; callers fill in the slots.
 *
 * This is the "prop-based" variant — an alternative is using context (like
 * Compound Components) for when callers need more layout control.
 *
 * When to use:
 *   ✓ A component has a fixed layout with pluggable regions (header, footer, sidebar)
 *   ✓ You want to keep layout logic centralized in one component
 *   ✓ Slots are optional — omitting them simply hides that region cleanly
 *
 * When NOT to use:
 *   ✗ Callers need to control the *order* of regions — use Compound Components instead
 *   ✗ Deeply nested slot passing turns into prop-drilling — reach for context
 *   ✗ When children is enough — don't add named slots just for one piece of content
 */

import React from "react";

// ─── Card with named slots ────────────────────────────────────────────────────

type CardProps = {
  /** Slot: rendered at the top of the card */
  header?: React.ReactNode;
  /** Slot: rendered below the header, above the body */
  media?: React.ReactNode;
  /** Default slot: the main content area */
  children: React.ReactNode;
  /** Slot: rendered at the bottom of the card */
  footer?: React.ReactNode;
};

function Card({ header, media, children, footer }: CardProps) {
  return (
    <div className="card">
      {/* Each region only renders if the slot is provided */}
      {header && <div className="card__header">{header}</div>}
      {media && <div className="card__media">{media}</div>}
      <div className="card__body">{children}</div>
      {footer && <div className="card__footer">{footer}</div>}
    </div>
  );
}

// ─── Demo ─────────────────────────────────────────────────────────────────────

export function SlotsDemo() {
  return (
    <div className="demo-grid">
      {/* All slots filled */}
      <Card
        header={
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <strong>Full Card</strong>
            <span className="badge badge--green">New</span>
          </div>
        }
        media={
          <div
            style={{
              height: 80,
              background: "linear-gradient(135deg, #6366f1, #a855f7)",
              borderRadius: 4,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: 24,
            }}
          >
            🖼
          </div>
        }
        footer={
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button className="btn btn--ghost">Cancel</button>
            <button className="btn">Save</button>
          </div>
        }
      >
        <p style={{ margin: 0, fontSize: 14, color: "#555" }}>
          All four slots are filled: header, media, children, footer.
        </p>
      </Card>

      {/* Minimal — only children */}
      <Card>
        <p style={{ margin: 0, fontSize: 14, color: "#555" }}>
          Only <code>children</code> — header, media, and footer slots are
          omitted. Their regions don't render at all.
        </p>
      </Card>
    </div>
  );
}

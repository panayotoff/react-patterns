/**
 * asChild / POLYMORPHIC PATTERN
 *
 * Let callers replace the root element without a wrapper node.
 * Instead of rendering <button>, the component "merges" all its props
 * onto the caller's element — preserving styles, a11y, event handlers.
 *
 * When to use:
 *   ✓ Design system components (Button, Badge) that sometimes need to be <a>, <Link>, etc.
 *   ✓ Avoiding wrapper <div> soup while keeping composed styles and a11y props
 *   ✓ Radix-style "render delegation" without breaking the component's contract
 *
 * When NOT to use:
 *   ✗ Internal components you fully control — just change the element type directly
 *   ✗ When the element type changes behavior significantly (button vs. div semantics)
 *   ✗ If you need the ref on the outer component — Slot complicates ref forwarding
 */

import React from "react";

// ─── Slot: merges parent props onto its single child ─────────────────────────
// (This is a simplified version. Radix's real Slot also merges event handlers.)

type AnyProps = Record<string, unknown>;
type SlotProps = { children: React.ReactElement<AnyProps> } & AnyProps;

function Slot({ children, ...slotProps }: SlotProps) {
  const child = React.Children.only(children);
  const childProps = child.props as AnyProps;
  return React.cloneElement(child, {
    ...slotProps,
    ...childProps, // child props win on conflicts (caller overrides)
    className:
      [slotProps.className, childProps.className].filter(Boolean).join(" ") ||
      undefined,
    style: { ...(slotProps.style as object), ...(childProps.style as object) },
  });
}

// ─── Button — renders a <button> by default, or delegates via asChild ─────────

type ButtonProps = React.ComponentPropsWithoutRef<"button"> & {
  asChild?: boolean;
  variant?: "primary" | "ghost";
};

function Button({
  asChild = false,
  variant = "primary",
  className,
  children,
  ...props
}: ButtonProps) {
  const classes = `btn btn--${variant} ${className ?? ""}`.trim();

  if (asChild) {
    // Cast: when asChild=true, callers must pass a single ReactElement child
    return (
      <Slot className={classes} {...props}>
        {children as React.ReactElement<AnyProps>}
      </Slot>
    );
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}

// ─── Demo ─────────────────────────────────────────────────────────────────────

export function AsChildDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="demo-box">
        <h4>Default — renders a &lt;button&gt;</h4>
        <Button onClick={() => alert("clicked!")}>Click me</Button>
        <p className="hint">Inspect the DOM: you'll see a plain &lt;button&gt;.</p>
      </div>

      <div className="demo-box">
        <h4>asChild — Button styles on an &lt;a&gt;</h4>
        {/* The <Button> renders nothing — it merges its className onto the <a> */}
        <Button asChild variant="ghost">
          <a href="#as-child-demo" onClick={(e) => e.preventDefault()}>
            I'm an anchor, styled as a Button
          </a>
        </Button>
        <p className="hint">
          Inspect the DOM: there's no wrapper element — just the &lt;a&gt; with
          the button's classes applied.
        </p>
      </div>

      <div className="demo-box">
        <h4>asChild — disabled state passed through</h4>
        <Button asChild>
          <button disabled style={{ opacity: 0.4 }}>
            Inner button wins on conflicts
          </button>
        </Button>
        <p className="hint">
          The child's own props take priority over the Slot's props (except{" "}
          <code>className</code> which merges).
        </p>
      </div>
    </div>
  );
}

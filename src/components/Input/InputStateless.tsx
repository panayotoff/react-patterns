import React from "react";

export type InputStatelessProps = {
  /** The current value — caller always owns this. */
  value: string;
  /** Fired on every keystroke. */
  onChange: (value: string) => void;

  // ── Optional presentation props ──────────────────────────────────────────
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  id?: string;
  className?: string;
};

/**
 * Purely presentational Input.
 *
 * This component has NO internal state at all — every piece of data it needs
 * is passed in as a prop. That makes it trivial to test and to compose.
 */
export const InputStateless = React.forwardRef<
  HTMLInputElement,
  InputStatelessProps
>(function InputStateless(
  { value, onChange, label, placeholder, disabled, error, id, className },
  ref
) {
  return (
    <div className={`input-root ${className ?? ""}`.trim()}>
      {label && (
        <label className="input-label" htmlFor={id}>
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        className={`input-field ${error ? "input-field--error" : ""}`.trim()}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <span className="input-error">{error}</span>}
    </div>
  );
});

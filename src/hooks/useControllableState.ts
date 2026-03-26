import { useState, useCallback, useRef } from "react";

type UseControllableStateParams<T> = {
  /** The controlled value (from outside). If provided, the component is "controlled". */
  value?: T;
  /** The initial value for uncontrolled usage. */
  defaultValue?: T;
  /** Called whenever the value changes (both controlled and uncontrolled). */
  onChange?: (value: T) => void;
};

/**
 * Mirrors Radix's useControllableState.
 *
 * - Controlled:   caller passes `value` → we use that directly and call `onChange`.
 * - Uncontrolled: caller passes `defaultValue` (or nothing) → we manage internal state
 *                 and still call `onChange` so the caller can observe changes.
 */
export function useControllableState<T>({
  value: controlledValue,
  defaultValue,
  onChange,
}: UseControllableStateParams<T>): [T | undefined, (next: T) => void] {
  const isControlled = controlledValue !== undefined;

  // Internal state is only used when uncontrolled.
  const [uncontrolledValue, setUncontrolledValue] = useState<T | undefined>(
    defaultValue
  );

  // Keep a ref to onChange so the setter below is stable (no re-renders on prop change).
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const value = isControlled ? controlledValue : uncontrolledValue;

  const setValue = useCallback(
    (next: T) => {
      if (!isControlled) {
        setUncontrolledValue(next);
      }
      onChangeRef.current?.(next);
    },
    [isControlled]
  );

  return [value, setValue];
}

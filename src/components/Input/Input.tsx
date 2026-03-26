import React from "react";
import { useControllableState } from "../../hooks/useControllableState";
import {
  InputStateless,
  type InputStatelessProps,
} from "./InputStateless";

// Omit the props that the hook will resolve — callers of Input use the
// controllable API (value + defaultValue + onChange) instead.
type InputProps = Omit<InputStatelessProps, "value" | "onChange"> & {
  /** Controlled value. Provide this to use Input as a controlled component. */
  value?: string;
  /** Initial value for uncontrolled usage. */
  defaultValue?: string;
  /** Called whenever the value changes. */
  onChange?: (value: string) => void;
};

/**
 * Stateful wrapper around InputStateless.
 *
 * Accepts both controlled (`value` + `onChange`) and uncontrolled
 * (`defaultValue`) usage — just like a native <input>.
 *
 * The only job of this component is to resolve the value through
 * useControllableState and hand everything off to InputStateless.
 */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input({ value, defaultValue, onChange, ...rest }, ref) {
    const [resolvedValue, setValue] = useControllableState({
      value,
      defaultValue: defaultValue ?? "",
      onChange,
    });

    return (
      <InputStateless
        ref={ref}
        value={resolvedValue ?? ""}
        onChange={setValue}
        {...rest}
      />
    );
  }
);

import { forwardRef } from "react";
import { fieldClass } from "./field";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, className = "", id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");
    return (
      <label className="block text-sm">
        {label && (
          <span className="mb-1.5 block font-medium text-ink">{label}</span>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`${fieldClass} ${className}`}
          {...props}
        />
        {hint && <span className="mt-1 block text-xs text-ink-faint">{hint}</span>}
      </label>
    );
  },
);
Input.displayName = "Input";
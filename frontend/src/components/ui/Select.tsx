import { forwardRef } from "react";
import { fieldClass } from "./field";

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, hint, className = "", id, children, ...props }, ref) => {
    const selectId = id ?? label?.toLowerCase().replace(/\s+/g, "-");
    return (
      <label className="block text-sm">
        {label && (
          <span className="mb-1.5 block font-medium text-ink">{label}</span>
        )}
        <select
          ref={ref}
          id={selectId}
          className={`${fieldClass} ${className}`}
          {...props}
        >
          {children}
        </select>
        {hint && <span className="mt-1 block text-xs text-ink-faint">{hint}</span>}
      </label>
    );
  },
);
Select.displayName = "Select";
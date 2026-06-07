import { forwardRef } from "react";
import { fieldClass } from "./field";

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, hint, className = "", id, ...props }, ref) => {
    const textareaId = id ?? label?.toLowerCase().replace(/\s+/g, "-");
    return (
      <label className="block text-sm">
        {label && (
          <span className="mb-1.5 block font-medium text-ink">{label}</span>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          className={`${fieldClass} ${className}`}
          {...props}
        />
        {hint && <span className="mt-1 block text-xs text-ink-faint">{hint}</span>}
      </label>
    );
  },
);
Textarea.displayName = "Textarea";
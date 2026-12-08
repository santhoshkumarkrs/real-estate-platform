import { forwardRef } from "react";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

interface FieldProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
}

function Field({ label, error, hint, required, id, children }: FieldProps & { id?: string; children: ReactNode }) {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs text-red-600" role="alert">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

const base =
  "block w-full rounded-lg border bg-white text-sm text-slate-900 placeholder:text-slate-400 transition-colors " +
  "focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 disabled:bg-slate-50 disabled:text-slate-500";
const borderFor = (error?: string) => (error ? "border-red-400" : "border-slate-300");

interface InputProps extends InputHTMLAttributes<HTMLInputElement>, FieldProps {
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, leftIcon, rightSlot, className = "", id, required, ...props },
  ref
) {
  const inputId = id ?? props.name;
  return (
    <Field label={label} error={error} hint={hint} id={inputId} required={required}>
      <div className="relative">
        {leftIcon && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">{leftIcon}</span>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={!!error}
          className={`${base} ${borderFor(error)} h-11 ${leftIcon ? "pl-10" : "px-3.5"} ${rightSlot ? "pr-11" : ""} ${className}`}
          {...props}
        />
        {rightSlot && <span className="absolute inset-y-0 right-0 flex items-center pr-2">{rightSlot}</span>}
      </div>
    </Field>
  );
});

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement>, FieldProps {}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, hint, className = "", id, required, children, ...props },
  ref
) {
  const selectId = id ?? props.name;
  return (
    <Field label={label} error={error} hint={hint} id={selectId} required={required}>
      <select
        ref={ref}
        id={selectId}
        required={required}
        aria-invalid={!!error}
        className={`${base} ${borderFor(error)} h-11 px-3 ${className}`}
        {...props}
      >
        {children}
      </select>
    </Field>
  );
});

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement>, FieldProps {}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, hint, className = "", id, required, ...props },
  ref
) {
  const areaId = id ?? props.name;
  return (
    <Field label={label} error={error} hint={hint} id={areaId} required={required}>
      <textarea
        ref={ref}
        id={areaId}
        required={required}
        aria-invalid={!!error}
        className={`${base} ${borderFor(error)} px-3.5 py-2.5 ${className}`}
        {...props}
      />
    </Field>
  );
});

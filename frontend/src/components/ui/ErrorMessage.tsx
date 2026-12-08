import { AlertIcon } from "./Icons";

interface ErrorMessageProps {
  message: string;
  title?: string;
  onRetry?: () => void;
  /** "inline" = small alert for forms, "block" = centered empty-state style for pages */
  variant?: "inline" | "block";
}

export function ErrorMessage({ message, title = "Something went wrong", onRetry, variant = "inline" }: ErrorMessageProps) {
  if (variant === "block") {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center rounded-xl border border-red-100 bg-white px-6 py-10 text-center shadow-sm">
        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertIcon className="h-6 w-6" />
        </span>
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-600">{message}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-5 rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
      <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

"use client";

import { ErrorMessage } from "@/components/ui/ErrorMessage";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="px-4 py-20">
      <ErrorMessage
        variant="block"
        title="We couldn't load this page"
        message={error.message?.includes("API request failed") ? "The server is not responding. Make sure the backend is running." : "An unexpected error occurred."}
        onRetry={reset}
      />
    </div>
  );
}

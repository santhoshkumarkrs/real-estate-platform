import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { HomeIcon } from "@/components/ui/Icons";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
        <HomeIcon className="h-8 w-8" />
      </span>
      <h1 className="text-3xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-slate-600">The page or property you are looking for does not exist or may have been removed.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className={buttonClasses({ variant: "outline" })}>Go home</Link>
        <Link href="/properties" className={buttonClasses()}>Browse properties</Link>
      </div>
    </div>
  );
}

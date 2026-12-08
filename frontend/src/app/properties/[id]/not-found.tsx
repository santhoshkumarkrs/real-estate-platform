import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";

export default function PropertyNotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl font-bold text-slate-900">This property is no longer available</h1>
      <p className="mt-2 text-slate-600">The listing may have been removed by the owner.</p>
      <Link href="/properties" className={`${buttonClasses()} mt-6`}>Browse other properties</Link>
    </div>
  );
}

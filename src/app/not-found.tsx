import Link from "next/link";
import { Ornament } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="relative flex min-h-[70vh] items-center justify-center px-6 py-20">
      <div className="text-center">
        <p className="eyebrow">A page missing from the binding</p>
        <h1 className="mt-4 font-display text-4xl tracking-[0.1em] text-parchment sm:text-5xl">
          THIS CHAPTER IS NOT HERE
        </h1>
        <div className="mt-5 flex justify-center">
          <Ornament />
        </div>
        <p className="mx-auto mt-5 max-w-md font-body text-[1.05rem] leading-relaxed text-parchment/65">
          The page may have been renamed, removed, or never written. The map still holds every fort
          that exists in the diary.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/" className="btn">
            Return to the map
          </Link>
          <Link href="/forts" className="btn btn-ghost">
            Browse the archive
          </Link>
        </div>
      </div>
    </div>
  );
}

import { LoadingSkeleton } from "@/components/shared/state-primitives";

export default function GlobalLoading() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <LoadingSkeleton rows={4} label="Loading PaySplit" />
    </main>
  );
}

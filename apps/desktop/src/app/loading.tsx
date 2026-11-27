import Image from "next/image";
import { LoaderCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/loading";

export default function AppLoading() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bg text-text">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-topbar px-4">
        <Skeleton className="h-9 w-9 rounded-[8px]" />
        <Skeleton className="h-4 w-28" />
        <div className="ml-4 hidden items-center gap-2 sm:flex">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-20" />
        </div>
        <div className="flex-1" />
        <Skeleton className="h-9 w-9 rounded-full" />
      </header>
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[228px] shrink-0 border-r border-border bg-sidebar p-3 md:block">
          <div className="space-y-2">
            {Array.from({ length: 7 }, (_, index) => (
              <div key={index} className="flex h-10 items-center gap-3 px-2">
                <Skeleton className="h-5 w-5 rounded-[6px]" />
                <Skeleton className={index % 3 === 0 ? "h-3 w-24" : "h-3 w-20"} />
              </div>
            ))}
          </div>
        </aside>
        <main className="relative flex min-w-0 flex-1 items-center justify-center overflow-hidden p-6">
          <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-surface">
            <div className="pd-loading-bar h-full w-1/3 rounded-full bg-accent" />
          </div>
          <div
            className="flex flex-col items-center text-center"
            role="status"
            aria-live="polite"
          >
            <div className="relative">
              <div className="absolute inset-0 rounded-[18px] bg-accent/20 blur-2xl" />
              <Image
                src="/pengudeck-icon.png"
                alt="PenguDeck"
                width={76}
                height={76}
                priority
                className="relative rounded-[18px] shadow-[0_18px_50px_rgba(0,0,0,0.35)] ring-1 ring-white/10"
              />
              <span className="absolute -bottom-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full border border-border-strong bg-surface-raised">
                <LoaderCircle className="h-4 w-4 animate-spin text-accent" />
              </span>
            </div>
            <h1 className="mt-7 text-[24px] font-semibold tracking-[-0.02em]">
              Opening PenguDeck
            </h1>
            <p className="mt-2 max-w-[360px] text-[16px] leading-6 text-subtle">
              Preparing projects, hosts, and remote sessions…
            </p>
            <div className="mt-6 h-1 w-56 overflow-hidden rounded-full bg-surface">
              <div className="pd-loading-bar h-full w-1/2 rounded-full bg-accent" />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6">
      <p className="text-sm font-medium tracking-wide text-accent uppercase">Nearby</p>
      <h1 className="font-display text-3xl font-semibold">Something went wrong</h1>
      <p className="text-muted">This is a problem on our side. Please try again.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="min-h-11 rounded-xl bg-accent px-4 font-medium text-white hover:bg-accent-hover"
      >
        Try again
      </button>
    </main>
  );
}

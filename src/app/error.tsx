"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-slate-600">This is a problem on our side. Please try again.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="min-h-11 rounded-lg bg-teal-800 px-4 font-medium text-white"
      >
        Try again
      </button>
    </main>
  );
}

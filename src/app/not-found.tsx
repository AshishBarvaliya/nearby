import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6">
      <p className="text-sm font-medium tracking-wide text-accent uppercase">Nearby</p>
      <h1 className="font-display text-3xl font-semibold">Page not found</h1>
      <Link
        href="/"
        className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4"
      >
        Go to the home page
      </Link>
    </main>
  );
}

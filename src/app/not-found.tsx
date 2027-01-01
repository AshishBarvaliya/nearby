import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Link href="/" className="font-medium text-teal-800 underline underline-offset-4">
        Go to the home page
      </Link>
    </main>
  );
}

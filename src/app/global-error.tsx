"use client";

import ErrorPage from "./error";
import "./globals.css";

/** Used only when the root layout itself fails, so it must render its own document. */
export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <ErrorPage {...props} />
      </body>
    </html>
  );
}

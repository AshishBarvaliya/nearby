import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

/** Dependencies point one way: app -> features -> components / server -> lib. */
const forbidImports = (files, folders) => ({
  files,
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            group: folders.flatMap((folder) => [`@/${folder}`, `@/${folder}/**`]),
            message: "This breaks the dependency direction. See AGENTS.md, Architecture.",
          },
          { group: ["../../*"], message: "Use the @/ alias instead of climbing folders." },
        ],
      },
    ],
  },
});

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
    },
  },
  forbidImports(["src/lib/**"], ["app", "features", "components", "server"]),
  forbidImports(["src/server/**"], ["app", "features", "components"]),
  forbidImports(["src/components/**"], ["app", "features", "server"]),
  forbidImports(["src/features/**"], ["app"]),
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/server/**", "**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-properties": [
        "error",
        { object: "process", property: "env", message: "Read settings from @/server/env." },
      ],
    },
  },
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts",
  ]),
]);

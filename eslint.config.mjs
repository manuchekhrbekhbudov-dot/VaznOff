import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Саҳифаҳои (app) шахсианд: next/link онҳоро пешакӣ аз сервер мегирад (ниг. src/components/AppLink.tsx)
    files: ["src/app/(app)/**/*.tsx"],
    rules: { "no-restricted-imports": ["error", { paths: [{ name: "next/link", message: "Дар (app): @/components/AppLink" }] }] },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "public/lang/**",
  ]),
]);

export default eslintConfig;

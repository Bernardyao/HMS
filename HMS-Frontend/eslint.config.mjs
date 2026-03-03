import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "docs/reports/**",
    "playwright-report/**",
    "test-results/**",
    "tools/test-health/**",
    "e2e/scripts/**",
  ]),
  {
    files: ["src/**/*.{js,jsx,ts,tsx,mts}"],
    rules: {
      "no-console": "error",
    },
  },
  {
    files: [
      "src/shared/lib/logger.ts",
      "src/app/**/error.tsx",
      "src/app/global-error.tsx",
    ],
    rules: {
      "no-console": "off",
    },
  },
  {
    files: ["tools/**/*.{cjs,js,mjs}"],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
      "no-console": "off",
    },
  },
  {
    files: ["e2e/**/*.{js,jsx,ts,tsx}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "react-hooks/rules-of-hooks": "off",
      "react-hooks/purity": "off",
    },
  },
  {
    files: [
      "src/**/*.test.{ts,tsx}",
      "src/**/*.spec.{ts,tsx}",
      "src/test/**/*.{ts,tsx}",
      "src/test/setup.ts",
    ],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": "off",
    },
  },
]);

export default eslintConfig;

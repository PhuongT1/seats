import tseslint from "typescript-eslint";
import hooks from "eslint-plugin-react-hooks";

const transport = {
  group: ["axios", "axios/*", "node-fetch", "ky"],
  message: "Use the feature API module and src/lib/http/client.ts.",
};
const persistence = {
  group: ["@prisma/*", "pg", "**/lib/db", "**/lib/db.*"],
  message: "Access the database from a feature server module.",
};
const server = {
  group: [
    "**/server/*",
    "**/session/*",
    "**/http/server",
    "next/headers",
    "node:*",
  ],
  message: "Keep client code independent from server modules.",
};
const imports = (...patterns) => ["error", { patterns }];

export default tseslint.config(
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "data/**",
      "coverage/**",
      "test-results/**",
      "next-env.d.ts",
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { "react-hooks": hooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "no-restricted-globals": [
        "error",
        { name: "fetch", message: "Use the shared HTTP client." },
      ],
      "no-restricted-imports": imports(transport, persistence),
    },
  },
  {
    files: [
      "src/components/**/*.{ts,tsx}",
      "src/features/**/*.tsx",
      "src/features/**/use-*.ts",
      "src/features/**/*.api.ts",
    ],
    rules: { "no-restricted-imports": imports(transport, persistence, server) },
  },
  {
    files: ["src/features/**/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": imports(transport, persistence, server, {
        group: ["react", "next", "next/*", "**/components/*", "**/http/*"],
        message: "Domain rules must stay independent from the UI and HTTP.",
      }),
    },
  },
  {
    files: [
      "src/features/**/server/*.ts",
      "src/features/database/inspector.ts",
      "src/lib/db.ts",
    ],
    rules: { "no-restricted-imports": imports(transport) },
  },
  {
    files: ["src/lib/http/client.ts"],
    rules: { "no-restricted-imports": imports(persistence, server) },
  },
);

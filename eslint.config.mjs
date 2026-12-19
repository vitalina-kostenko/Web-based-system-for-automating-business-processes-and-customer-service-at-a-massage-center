import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const layers = ["app", "modules", "widgets", "features", "entities", "shared"];

const publicApiOnly = {
  group: ["@/entities/*/*", "@/features/*/*", "@/widgets/*/*", "@/modules/*/*", "!@/*/*/client"],
  message: "Імпортуйте слайс лише через його публічний API (index.ts або client.ts).",
};

const layerRules = layers.slice(1).map((layer, index) => {
  const upper = layers.slice(0, index + 1).filter((name) => name !== "app");
  const patterns = [publicApiOnly];
  if (upper.length) {
    patterns.push({
      group: upper.map((name) => `@/${name}/**`).concat(upper.map((name) => `@/${name}`)),
      message: `Шар "${layer}" не може залежати від вищих шарів (${upper.join(", ")}).`,
    });
  }
  return {
    files: [`src/${layer}/**/*.{ts,tsx}`],
    rules: { "no-restricted-imports": ["error", { patterns }] },
  };
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["app/**/*.{ts,tsx}", "src/app/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": ["error", { patterns: [publicApiOnly] }] },
  },
  ...layerRules,
  { rules: { "@next/next/no-img-element": "off", "@next/next/no-location-assign-relative-destination": "off" } },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;

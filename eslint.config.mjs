import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const layers = ["app", "modules", "widgets", "features", "entities", "shared"];

const relativeImports = { group: ["./*", "../*"], message: "Use the @/ alias instead of a relative import." };

const sliceLayers = ["entities", "features", "widgets", "modules"];

const fsdPlugin = {
  rules: {
    "public-api": {
      meta: { type: "problem", messages: { deep: "Import another slice only through its public API (index.ts, client.ts, a component folder in ui/, or its *.actions / *.hook files)." } },
      create(context) {
        const file = context.filename.replace(/\\/g, "/");
        return {
          ImportDeclaration(node) {
            const match = /^@\/(\w+)\/([^/]+)\/(.+)$/.exec(node.source.value);
            if (!match || !sliceLayers.includes(match[1]) || match[3] === "client" || /^(ui\/[^/]+|api\/[^/]+\.actions|model\/[^/]+\.hook)$/.test(match[3])) return;
            if (file.includes(`/src/${match[1]}/${match[2]}/`)) return;
            context.report({ node, messageId: "deep" });
          },
        };
      },
    },
  },
};

const layerRules = layers.slice(1).map((layer, index) => {
  const upper = layers.slice(0, index + 1).filter((name) => name !== "app");
  const patterns = [relativeImports];
  if (upper.length) {
    patterns.push({
      group: upper.map((name) => `@/${name}/**`).concat(upper.map((name) => `@/${name}`)),
      message: `Layer "${layer}" cannot depend on upper layers (${upper.join(", ")}).`,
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
    files: ["app/**/*.{ts,tsx}", "src/**/*.{ts,tsx}", "scripts/**/*.ts"],
    plugins: { fsd: fsdPlugin },
    rules: {
      "fsd/public-api": "error",
      "no-restricted-imports": ["error", { patterns: [relativeImports] }],
    },
  },
  ...layerRules,
  {
    files: ["app/**/*.{ts,tsx}", "src/**/*.{ts,tsx}"],
    ignores: ["src/shared/i18n/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: "Literal[value=/[\\u0400-\\u04FF]/]", message: "Cyrillic text belongs only in src/shared/i18n. Use English source text and a dictionary entry." },
        { selector: "TemplateElement[value.raw=/[\\u0400-\\u04FF]/]", message: "Cyrillic text belongs only in src/shared/i18n. Use English source text and a dictionary entry." },
      ],
    },
  },
  { files: ["scripts/**/*.ts"], rules: { "fsd/public-api": "off", "no-restricted-imports": "off" } },
  { rules: { "@next/next/no-img-element": "off", "@next/next/no-location-assign-relative-destination": "off" } },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;

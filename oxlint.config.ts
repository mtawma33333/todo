import solidV2 from "eslint-plugin-solid/configs/v2";
import { defineConfig } from "oxlint";

export default defineConfig({
  jsPlugins: ["eslint-plugin-solid"],
  ignorePatterns: ["**/*.gen.*", "dist", "out", "coverage"],
  settings: solidV2.settings,
  rules: {
    ...solidV2.rules,
    "eslint/no-inline-comments": "error",
    "eslint/no-warning-comments": "error",
  },
});

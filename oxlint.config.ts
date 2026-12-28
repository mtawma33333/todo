import solidV2 from "eslint-plugin-solid/configs/v2";
import { defineConfig } from "oxlint";

export default defineConfig({
  jsPlugins: ["eslint-plugin-solid"],
  ignorePatterns: ["**/*.gen.*", "dist", "out", "coverage"],
  settings: solidV2.settings,
  rules: {
    ...solidV2.rules,
    // 禁止行内注释（代码行尾的注释）
    "eslint/no-inline-comments": "error",
    // 禁止 TODO / FIXME 等遗留标记注释
    "eslint/no-warning-comments": "error",
  },
});

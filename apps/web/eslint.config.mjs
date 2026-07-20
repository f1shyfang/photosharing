import { globalIgnores } from "eslint/config";

// Next performs the TypeScript and framework checks during `next build`.
// Keep ESLint's flat config intentionally small until shared project rules exist.
export default [globalIgnores([".next/**", "node_modules/**"])];

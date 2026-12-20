// Test-only loader for Node 24's native TypeScript runner. Supports the same
// extensionless source imports and @/ alias as Vite, without rewriting files.
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../src/", import.meta.url);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const url = new URL(specifier.slice(2), root);
      if (!url.href.startsWith(root.href)) {
        throw new Error("Test import alias escapes source directory");
      }
      return nextResolve(withTypeScriptExtension(url), context);
    }
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (
        error.code !== "ERR_MODULE_NOT_FOUND" ||
        !context.parentURL?.startsWith(root.href) ||
        !specifier.startsWith(".")
      ) {
        throw error;
      }
      const url = new URL(specifier, context.parentURL);
      const candidate = withTypeScriptExtension(url);
      if (candidate === url.href) throw error;
      return nextResolve(candidate, context);
    }
  },
});

function withTypeScriptExtension(url) {
  if (url.protocol !== "file:" || /\.(?:[cm]?[jt]s|[jt]sx|json)$/.test(fileURLToPath(url))) return url.href;
  for (const extension of [".ts", ".tsx"]) {
    const candidate = new URL(url.href + extension);
    if (existsSync(fileURLToPath(candidate))) return candidate.href;
  }
  return url.href;
}

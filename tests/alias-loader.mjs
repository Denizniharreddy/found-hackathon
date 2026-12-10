import { registerHooks } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const SRC_ROOT = path.resolve(process.cwd(), "src");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      let target = path.join(SRC_ROOT, specifier.slice(2));
      if (!target.endsWith(".js") && !target.endsWith(".mjs")) {
        target += ".js";
      }
      return {
        url: pathToFileURL(target).href,
        shortCircuit: true,
      };
    }
    if (specifier.endsWith(".css")) {
      return {
        url: "data:text/javascript,export default {};",
        shortCircuit: true,
      };
    }
    return nextResolve(specifier, context);
  },
});

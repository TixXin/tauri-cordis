import * as esbuild from "esbuild";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { ASSET_LOADERS, resolveServicesFallback, uiKitFiles } from "../bundle.mjs";
import { SOURCE_EXTENSIONS } from "../entries.mjs";
import { BuildError } from "../errors.mjs";
import { CORE_JS } from "./core.mjs";
import { MAIN_JS, preludeJs } from "./harness.mjs";
import { TRY_JS } from "./try.mjs";

export const SAMPLE_DIR = "shots";
export const SAMPLE_NAME = "sample";
const SAMPLE_EXTENSIONS = [...SOURCE_EXTENSIONS, ".json"];
const REACT = /^react(?:-dom)?(?:\/.*)?$/;
const SERVICES = /^(?:@cordis\/plugin-services|tauri-cordis-plugin\/services|tauri-cordis\/services)$/;
const UI = /^(?:tauri-cordis-plugin\/ui|tauri-cordis\/client\/ui)$/;
const asImport = (file) => JSON.stringify(file.replaceAll("\\", "/"));

function uiModule(dir) {
  const kit = uiKitFiles();
  if (!kit) return { errors: [{ text: "this tauri-cordis-plugin has no tauri-cordis-plugin/ui; update tauri-cordis-plugin" }] };
  return { contents: `import ${asImport(kit.css)};\nexport * from ${asImport(kit.js)};\n`, loader: "js", resolveDir: dir };
}

export function findSample(dir) {
  const found = SAMPLE_EXTENSIONS.map((extension) => join(dir, SAMPLE_DIR, `${SAMPLE_NAME}${extension}`)).filter((file) => existsSync(file));
  if (found.length > 1) throw new BuildError(`more than one sample file in ${SAMPLE_DIR}/: keep one of ${found.map((file) => file.slice(dir.length + 1)).join(", ")}`);
  return found[0] ?? null;
}

function reactRoot(dir) {
  const has = (base) => {
    try {
      const require = createRequire(join(base, "package.json"));
      require.resolve("react/package.json");
      require.resolve("react-dom/package.json");
      return true;
    } catch {
      return false;
    }
  };
  if (has(dir)) return dir;
  const own = dirname(import.meta.dirname);
  if (has(own)) return own;
  throw new BuildError("shots needs react and react-dom to render the plugin's components; install them in the plugin project: npm install --save-dev react react-dom");
}

function shotsPlugin({ dir, client, sample, live }) {
  const base = reactRoot(dir);
  return {
    name: "cordis-shots",
    setup(build) {
      build.onResolve({ filter: /^cordis-shots:/ }, (args) => {
        if (args.path === "cordis-shots:client") return { path: client };
        if (args.path === "cordis-shots:sample" && sample) return { path: sample };
        return { path: args.path.slice("cordis-shots:".length), namespace: "cordis-shots" };
      });
      build.onLoad({ filter: /.*/, namespace: "cordis-shots" }, (args) => {
        if (args.path === "prelude") return { contents: preludeJs({ live }), loader: "js", resolveDir: dir };
        if (args.path === "core") return { contents: CORE_JS, loader: "js", resolveDir: dir };
        if (args.path === "sample") return { contents: "export default {};\n", loader: "js" };
        if (args.path === "ui") return uiModule(dir);
        return { errors: [{ text: `unknown module cordis-shots:${args.path}` }] };
      });
      build.onResolve({ filter: REACT }, (args) => {
        if (args.pluginData?.cordisShots) return undefined;
        return build.resolve(args.path, { resolveDir: base, kind: args.kind, pluginData: { cordisShots: true } });
      });
      build.onResolve({ filter: SERVICES }, (args) => resolveServicesFallback(dir, args.path));
      build.onResolve({ filter: UI }, () => ({ path: "ui", namespace: "cordis-shots" }));
    },
  };
}

function issuesOf(messages) {
  return messages.map((message) => ({ file: message.location?.file, line: message.location?.line, column: message.location ? message.location.column + 1 : undefined, message: message.text, code: "esbuild" }));
}

export async function bundleShots({ dir, client, sample, target = "es2022", mode = "shots" }) {
  if (mode !== "shots" && mode !== "try") throw new BuildError(`unknown page mode ${mode}`);
  const live = mode === "try";
  let result;
  try {
    result = await esbuild.build({
      absWorkingDir: dir,
      bundle: true,
      format: "iife",
      platform: "browser",
      target,
      write: false,
      outdir: join(dir, "cordis-shots-out"),
      logLevel: "silent",
      charset: "utf8",
      sourcemap: false,
      minify: live,
      tsconfigRaw: {},
      jsx: "automatic",
      loader: ASSET_LOADERS,
      define: { "process.env.NODE_ENV": '"production"' },
      stdin: { contents: live ? TRY_JS : MAIN_JS, resolveDir: dir, sourcefile: `cordis-${mode}-main.js`, loader: "js" },
      plugins: [shotsPlugin({ dir, client, sample, live })],
    });
  } catch (error) {
    if (Array.isArray(error?.errors)) throw new BuildError(live ? "the island preview failed to build" : "the screenshot page failed to build", issuesOf(error.errors));
    throw error;
  }
  return {
    js: result.outputFiles.find((file) => file.path.endsWith(".js"))?.text ?? "",
    css: result.outputFiles.find((file) => file.path.endsWith(".css"))?.text ?? "",
    warnings: issuesOf(result.warnings),
  };
}

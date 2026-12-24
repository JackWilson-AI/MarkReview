import * as esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";

const watch = process.argv.includes("--watch");
const distDir = path.resolve("dist");
const katexDist = path.resolve("node_modules/katex/dist");
const katexOut = path.join(distDir, "katex");

function copyStaticAssets() {
  fs.mkdirSync(path.join(distDir, "webview"), { recursive: true });
  fs.copyFileSync(
    path.resolve("src/webview/style.css"),
    path.join(distDir, "webview/style.css")
  );

  // Copy KaTeX CSS and woff2 fonts for 100% offline math rendering (zero CDN latency)
  fs.mkdirSync(path.join(katexOut, "fonts"), { recursive: true });
  fs.copyFileSync(
    path.join(katexDist, "katex.min.css"),
    path.join(katexOut, "katex.min.css")
  );
  const fontsDir = path.join(katexDist, "fonts");
  for (const file of fs.readdirSync(fontsDir)) {
    if (file.endsWith(".woff2")) {
      fs.copyFileSync(
        path.join(fontsDir, file),
        path.join(katexOut, "fonts", file)
      );
    }
  }
}

const extensionConfig = {
  entryPoints: ["src/extension.ts"],
  bundle: true,
  outfile: "dist/extension.js",
  external: ["vscode"],
  format: "cjs",
  platform: "node",
  target: "node16",
  sourcemap: false,
  minify: true,
};

const webviewConfig = {
  entryPoints: ["src/webview/main.ts"],
  bundle: true,
  outfile: "dist/webview/main.js",
  format: "iife",
  platform: "browser",
  target: "es2020",
  sourcemap: false,
  minify: true,
};

// Also emit pure ESM core bundles for fast zero-transpile node:test runs
const coreTestConfig = {
  entryPoints: ["src/annotationCodec.ts", "src/markdownBlocks.ts", "src/i18n.ts"],
  bundle: true,
  outdir: "dist/core",
  format: "esm",
  platform: "node",
  target: "node20",
  outExtension: { ".js": ".mjs" },
};

async function run() {
  copyStaticAssets();
  if (watch) {
    const [extCtx, webCtx] = await Promise.all([
      esbuild.context(extensionConfig),
      esbuild.context(webviewConfig),
    ]);
    await Promise.all([extCtx.watch(), webCtx.watch()]);
    console.log("[MarkReview] Watching for changes...");
  } else {
    await Promise.all([
      esbuild.build(extensionConfig),
      esbuild.build(webviewConfig),
      esbuild.build(coreTestConfig),
    ]);
    console.log("[MarkReview] Build completed successfully.");
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

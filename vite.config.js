import fs from "fs";
import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

function nomadpackPwaPlugin() {
  let outDir = "dist";

  const collectFiles = (dir, baseDir) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    let results = [];
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        results = results.concat(collectFiles(fullPath, baseDir));
      } else {
        const relPath = path.relative(baseDir, fullPath).replace(/\\/g, "/");
        if (
          entry.name.startsWith(".") ||
          relPath === "sw.js" ||
          relPath === "404.html" ||
          relPath.endsWith(".map")
        ) {
          continue;
        }
        results.push(`./${relPath}`);
      }
    }
    return results;
  };

  return {
    name: "nomadpack-pwa-precache",
    configResolved(config) {
      outDir = config.build.outDir || "dist";
    },
    closeBundle() {
      const distPath = path.resolve(outDir);
      const indexPath = path.join(distPath, "index.html");
      const notFoundPath = path.join(distPath, "404.html");
      if (fs.existsSync(indexPath)) {
        fs.copyFileSync(indexPath, notFoundPath);
      }

      const swPath = path.join(distPath, "sw.js");
      if (!fs.existsSync(swPath)) return;

      const shellAssets = ["./", ...collectFiles(distPath, distPath)];
      const uniqueAssets = [...new Set(shellAssets)];
      const version = `v1-${Date.now()}`;

      let swCode = fs.readFileSync(swPath, "utf-8");
      swCode = swCode.replace("__SW_VERSION__", version);
      swCode = swCode.replace(
        /\/\*__PRECACHE_URLS__\*\/[\s\S]*?\/\*__END_PRECACHE_URLS__\*\//,
        JSON.stringify(uniqueAssets, null, 2)
      );

      fs.writeFileSync(swPath, swCode, "utf-8");
      console.log(`[nomadpack-pwa] Precached ${uniqueAssets.length} assets in sw.js (${version})`);
    }
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), nomadpackPwaPlugin()],
  base: mode === "production" ? "/nomadpack/" : "/"
}));

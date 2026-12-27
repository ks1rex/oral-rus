import fs from "node:fs";
import { build } from "esbuild";
fs.mkdirSync("dist", { recursive: true });
const js = (
  await build({
    entryPoints: ["site/app.js"],
    bundle: true,
    write: false,
    charset: "utf8",
    minify: true,
  })
).outputFiles[0].text;
const html = fs
  .readFileSync("site/index.html", "utf8")
  .replace(
    /<link[^>]*style.css[^>]*>/,
    () => "<style>" + fs.readFileSync("site/style.css", "utf8") + "</style>",
  )
  .replace(/<script[^>]*><\/script>/, () => "<script>" + js + "</script>");
fs.writeFileSync("dist/index.html", html);

import { readFileSync as read, writeFileSync } from "node:fs";
const html = read("dist/index.html", "utf8")
  .replace(
    /<link[^>]*href="([^"]+.css)"[^>]*>/,
    (_, url) => "<style>" + read("dist" + url, "utf8") + "</style>",
  )
  .replace(
    /<script[^>]*src="([^"]+.js)"[^>]*><\/script>/,
    (_, url) =>
      '<script defer type="module">' +
      read("dist" + url, "utf8").replaceAll("</script", "<\\/script") +
      "</script>",
  );
if (html.includes("/assets/index-")) throw Error("Bundle incomplete");
writeFileSync("dist/Shellcoat.html", html);

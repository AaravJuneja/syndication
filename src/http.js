const { LOOKUP_LINK, linkTarget } = require("./shortlinks");

/**
 * @param {Pick<import("@libsql/client").Client, "execute">} db
 * @param {{ hostname: string, port: number }} address
 */
function startLinkServer(db, address) {
  return Bun.serve({
    ...address,
    development: false,
    async fetch(request) {
      const path = new URL(request.url).pathname.slice(1).replace(/\/$/, "");
      const route = path.toLowerCase();
      const readable = request.method === "GET" || request.method === "HEAD";
      if (route === "interactions" || (!readable && (route === "" || route === "health"))) {
        return new Response("Method Not Allowed", { status: 405 });
      }
      if (route === "") return new Response("syndication");
      if (route === "health") return new Response("ok");
      if (!readable || path.includes("/")) return new Response("Not Found", { status: 404 });

      let slug;
      try {
        slug = decodeURIComponent(path);
      } catch {
        return new Response("Bad Request", { status: 400 });
      }
      if (slug.includes("/")) return new Response("Not Found", { status: 404 });

      try {
        const { rows } = await db.execute({ sql: LOOKUP_LINK, args: [slug] });
        const target = linkTarget(rows[0]?.link);
        if (!target) return new Response("Not Found", { status: 404 });
        return new Response(`Found. Redirecting to ${target}`, { status: 302, headers: { Location: target } });
      } catch {
        return new Response("short-link database unavailable", { status: 503 });
      }
    },
  });
}

module.exports = { startLinkServer };

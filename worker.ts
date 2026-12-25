// The site's entry on Cloudflare.
// vinext marks public pages so that a CDN may keep them for a year. Browsers obey that too, and a
// returning buyer would see yesterday's price or a sold watch. So browsers are told to ask every time.
// Pages are still stored on the server, so this costs almost nothing.
import handler from "vinext/server/fetch-handler";

export default {
  async fetch(request: Request, env: unknown, ctx: ExecutionContext) {
    const response = await handler.fetch(request, env as never, ctx as never);
    if (!response.headers.get("Cache-Control")?.includes("s-maxage")) return response;
    const fresh = new Response(response.body, response);
    fresh.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
    return fresh;
  },
};

export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    const path = incoming.pathname;

    // Health check
    if (path === "/" || path === "/check") {
      return new Response("OK", {
        status: 200,
        headers: {
          "Content-Type": "text/plain"
        }
      });
    }

    // Path WebSocket terbaru
    const allowedPaths = [
      "/gows",
      "/vless-ws",
      "/vmess-ws",
      "/trojan-ws"
    ];

    if (!allowedPaths.includes(path)) {
      return new Response("Invalid WebSocket Path", {
        status: 404
      });
    }

    // Validasi WebSocket
    const upgrade = request.headers.get("Upgrade");

    if (upgrade?.toLowerCase() !== "websocket") {
      return new Response("WebSocket Required", {
        status: 426
      });
    }

    try {
      const target = new URL(
        incoming.pathname + incoming.search,
        "https://vpn.bizku.my.id"
      );

      const headers = new Headers(request.headers);
      headers.set("Host", "vpn.bizku.my.id");
      headers.set("Upgrade", "websocket");

      const upstream = await fetch(target.toString(), {
        method: "GET",
        headers,
        redirect: "manual"
      });

      console.log("Path:", path, "Status:", upstream.status);

      if (upstream.webSocket) {
        return new Response(null, {
          status: 101,
          webSocket: upstream.webSocket
        });
      }

      const body = await upstream.text();

      return new Response(
        "Origin WebSocket rejected\n" +
        "Path: " + path +
        "\nStatus: " + upstream.status +
        "\nResponse: " + body,
        {
          status: 502,
          headers: {
            "Content-Type": "text/plain"
          }
        }
      );

    } catch (error) {
      console.log("Worker error:", error);

      return new Response("Worker error: " + String(error), {
        status: 502
      });
    }
  }
};

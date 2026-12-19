
export default {
  async fetch(request) {
    const upgrade = request.headers.get("Upgrade");

    if (upgrade?.toLowerCase() !== "websocket") {
      return new Response("WebSocket Required", {
        status: 426
      });
    }

    const incoming = new URL(request.url);

    const allowedPaths = [
      "/sshws",
      "/vless",
      "/vmess",
      "/trojan"
    ];

    if (!allowedPaths.includes(incoming.pathname)) {
      return new Response("Invalid WebSocket Path", {
        status: 404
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

      console.log(
        "Path:", incoming.pathname,
        "Status:", upstream.status
      );

      if (upstream.webSocket) {
        return new Response(null, {
          status: 101,
          webSocket: upstream.webSocket
        });
      }

      const body = await upstream.text();

      return new Response(
        "Origin WebSocket rejected\n" +
        "Path: " + incoming.pathname +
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

      return new Response(
        "Worker error: " + String(error),
        {
          status: 502
        }
      );
    }
  }
};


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

    const target = new URL(
      incoming.pathname + incoming.search,
      "https://vpn.bizku.my.id"
    );

    try {
      const headers = new Headers(request.headers);

      headers.set("Upgrade", "websocket");
      headers.set("Connection", "Upgrade");

      const upstream = await fetch(target, {
        method: "GET",
        headers,
        redirect: "manual"
      });

      console.log(
        "Path:", incoming.pathname,
        "Status:", upstream.status
      );

      if (upstream.status === 101 && upstream.webSocket) {
        return new Response(null, {
          status: 101,
          webSocket: upstream.webSocket
        });
      }

      return new Response(
        "Origin rejected WebSocket: " + upstream.status,
        { status: 502 }
      );

    } catch (error) {
      console.log("Worker error:", error);

      return new Response(
        "Worker error: " + String(error),
        { status: 502 }
      );
    }
  }
};

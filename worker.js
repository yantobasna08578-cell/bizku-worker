
export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    const path = incoming.pathname;

    const upgrade = request.headers.get("Upgrade");
    const isWebSocket = upgrade?.toLowerCase() === "websocket";

    // Health check
    if (
      path === "/check" ||
      path === "/health" ||
      (path === "/" && !isWebSocket)
    ) {
      return new Response("OK", {
        status: 200,
        headers: {
          "Content-Type": "text/plain"
        }
      });
    }

    // Root otomatis diarahkan ke Enhanced V10
    const originPath = path === "/" ? "/ssh-v10" : path;

    // Allowed WebSocket paths
    const allowedPaths = [
      "/ssh-v10",

      // SSH WebSocket
      "/gows",
      "/sshws",
      "/ssh",
      "/ws",
      "/websocket",
      "/ssh-websocket",
      "/ws-ssh",
      "/slowdns",
      "/ssh-ws",

      // Enhanced
      "/enhanced",
      "/enhanced-ws",
      "/httpupgrade",
      "/http-upgrade",
      "/upgrade",
      "/custom",
      "/custom-ws",

      // VLESS
      "/vless",
      "/vless-ws",
      "/vless/",
      "/vlessws",

      // VMess
      "/vmess",
      "/vmess-ws",
      "/vmess/",
      "/vmessws",

      // Trojan
      "/trojan",
      "/trojan-ws",
      "/trojan/",
      "/trojanws"
    ];

    if (!allowedPaths.includes(originPath)) {
      return new Response("Invalid WebSocket Path: " + path, {
        status: 404
      });
    }

    if (!isWebSocket) {
      return new Response("WebSocket Required", {
        status: 426
      });
    }

    try {
      // Origin server tetap VPS utama
      const target = new URL(
        originPath + incoming.search,
        "https://vpn.bizku.my.id"
      );

      const headers = new Headers(request.headers);

      // Host dan Origin header
      headers.set("Host", "vpn.bizku.my.id");
      headers.set("Origin", "https://bizku.my.id");
      headers.set("Upgrade", "websocket");

      const upstream = await fetch(target.toString(), {
        method: "GET",
        headers,
        redirect: "manual"
      });

      console.log(
        "Incoming Host:", incoming.hostname,
        "Incoming Path:", path,
        "Origin Path:", originPath,
        "Origin Header:", "https://bizku.my.id",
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
        "Path: " + originPath +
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
        { status: 502 }
      );
    }
  }
};

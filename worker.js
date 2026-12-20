
export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    const path = incoming.pathname;

    const upgrade = request.headers.get("Upgrade") || "";
    const connection = request.headers.get("Connection") || "";
    const isWebSocket = upgrade.toLowerCase() === "websocket";

    console.log("INCOMING REQUEST", {
      host: incoming.hostname,
      path,
      method: request.method,
      upgrade,
      connection,
      userAgent: request.headers.get("User-Agent")
    });

    // Health check khusus
    if (path === "/check" || path === "/health") {
      return new Response("WORKER ONLINE", {
        status: 200,
        headers: {
          "Content-Type": "text/plain"
        }
      });
    }

    // Root diarahkan otomatis ke Enhanced V10
    const originPath = path === "/" ? "/ssh-v10" : path;

    // Daftar path yang diizinkan
    const allowedPaths = [
      "/ssh-v10",
      "/gows",
      "/sshws",
      "/ssh",
      "/ws",
      "/websocket",
      "/ssh-websocket",
      "/ws-ssh",
      "/slowdns",
      "/ssh-ws",
      "/enhanced",
      "/enhanced-ws",
      "/httpupgrade",
      "/http-upgrade",
      "/upgrade",
      "/custom",
      "/custom-ws",
      "/vless",
      "/vless-ws",
      "/vless/",
      "/vlessws",
      "/vmess",
      "/vmess-ws",
      "/vmess/",
      "/vmessws",
      "/trojan",
      "/trojan-ws",
      "/trojan/",
      "/trojanws"
    ];

    if (!allowedPaths.includes(originPath)) {
      console.log("INVALID PATH", originPath);

      return new Response("Invalid WebSocket Path", {
        status: 404
      });
    }

    // Jangan meneruskan request non-WebSocket
    if (!isWebSocket) {
      console.log("WEBSOCKET HEADER MISSING", {
        host: incoming.hostname,
        path
      });

      return new Response("WebSocket Required", {
        status: 426,
        headers: {
          "Content-Type": "text/plain",
          "Upgrade": "websocket"
        }
      });
    }

    if (request.method !== "GET") {
      return new Response("GET Required", {
        status: 405
      });
    }

    try {
      const target = new URL(
        originPath + incoming.search,
        "https://vpn.bizku.my.id"
      );

      const headers = new Headers(request.headers);

      headers.set("Host", "vpn.bizku.my.id");
      headers.set("Upgrade", "websocket");
      headers.set("Connection", "Upgrade");

      // Pertahankan Origin dari request asli jika tersedia.
      // Jika tidak ada, gunakan Origin VPS.
      if (!headers.has("Origin")) {
        headers.set("Origin", "https://vpn.bizku.my.id");
      }

      console.log("FORWARDING TO ORIGIN", {
        target: target.toString(),
        host: "vpn.bizku.my.id"
      });

      const upstream = await fetch(target.toString(), {
        method: "GET",
        headers,
        redirect: "manual"
      });

      console.log("ORIGIN RESPONSE", {
        status: upstream.status,
        websocket: !!upstream.webSocket
      });

      if (upstream.status === 101 && upstream.webSocket) {
        console.log("WEBSOCKET SUCCESS");

        return new Response(null, {
          status: 101,
          webSocket: upstream.webSocket
        });
      }

      const body = await upstream.text();

      console.log("ORIGIN REJECTED", {
        status: upstream.status,
        response: body.slice(0, 500)
      });

      return new Response(
        "Origin WebSocket rejected\n" +
        "Path: " + originPath +
        "\nStatus: " + upstream.status +
        "\nResponse: " + body.slice(0, 500),
        {
          status: 502,
          headers: {
            "Content-Type": "text/plain"
          }
        }
      );

    } catch (error) {
      console.log("WORKER ERROR", String(error));

      return new Response(
        "Worker error: " + String(error),
        {
          status: 502,
          headers: {
            "Content-Type": "text/plain"
          }
        }
      );
    }
  }
};

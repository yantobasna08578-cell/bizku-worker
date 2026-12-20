
export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    const originalPath = incoming.pathname;
    const upgrade = request.headers.get("Upgrade") || "";
    const isWebSocket = upgrade.toLowerCase() === "websocket";

    // PATH ROUTING
    // Root otomatis diarahkan ke Enhanced V10
    const pathMap = {
      "/": "/ssh-v10",
      "/ssh-v10": "/ssh-v10",

      // SSH WebSocket
      "/gows": "/gows",
      "/sshws": "/sshws",
      "/ssh": "/ssh",
      "/ws": "/ws",
      "/websocket": "/websocket",
      "/ssh-websocket": "/ssh-websocket",
      "/ws-ssh": "/ws-ssh",
      "/ssh-ws": "/ssh-ws",
      "/slowdns": "/slowdns",

      // Enhanced
      "/enhanced": "/enhanced",
      "/enhanced-ws": "/enhanced-ws",
      "/httpupgrade": "/httpupgrade",
      "/http-upgrade": "/http-upgrade",
      "/upgrade": "/upgrade",
      "/custom": "/custom",
      "/custom-ws": "/custom-ws",

      // VLESS
      "/vless": "/vless",
      "/vless-ws": "/vless-ws",
      "/vless/": "/vless/",
      "/vlessws": "/vlessws",

      // VMess
      "/vmess": "/vmess",
      "/vmess-ws": "/vmess-ws",
      "/vmess/": "/vmess/",
      "/vmessws": "/vmessws",

      // Trojan
      "/trojan": "/trojan",
      "/trojan-ws": "/trojan-ws",
      "/trojan/": "/trojan/",
      "/trojanws": "/trojanws"
    };

    console.log("INCOMING", {
      host: incoming.hostname,
      path: originalPath,
      method: request.method,
      upgrade,
      connection: request.headers.get("Connection"),
      userAgent: request.headers.get("User-Agent")
    });

    // Health check
    if (originalPath === "/check" ||
        originalPath === "/health") {
      return new Response("WORKER ONLINE", {
        status: 200
      });
    }

    // Tentukan path tujuan
    const originPath = pathMap[originalPath];

    if (!originPath) {
      console.log("PATH NOT ALLOWED", originalPath);

      return new Response(
        "Invalid Path: " + originalPath,
        { status: 404 }
      );
    }

    // WebSocket wajib
    if (!isWebSocket) {
      console.log("WEBSOCKET HEADER MISSING", {
        host: incoming.hostname,
        path: originalPath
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
      // VPS origin
      const target = new URL(
        originPath + incoming.search,
        "https://vpn.bizku.my.id"
      );

      const headers = new Headers(request.headers);

      headers.set("Host", "vpn.bizku.my.id");
      headers.set("Upgrade", "websocket");
      headers.set("Connection", "Upgrade");

      // Pertahankan Origin asli jika tersedia
      if (!headers.has("Origin")) {
        headers.set("Origin", "https://bizku.my.id");
      }

      console.log("FORWARD", {
        incomingPath: originalPath,
        originPath,
        target: target.toString()
      });

      const upstream = await fetch(target.toString(), {
        method: "GET",
        headers,
        redirect: "manual"
      });

      console.log("UPSTREAM", {
        status: upstream.status,
        websocket: !!upstream.webSocket,
        path: originPath
      });

      if (upstream.status === 101 && upstream.webSocket) {
        console.log("WEBSOCKET SUCCESS", originPath);

        return new Response(null, {
          status: 101,
          webSocket: upstream.webSocket
        });
      }

      const body = await upstream.text();

      console.log("UPSTREAM REJECTED", {
        status: upstream.status,
        body: body.slice(0, 500)
      });

      return new Response(
        "Origin WebSocket rejected\n" +
        "Incoming Path: " + originalPath +
        "\nOrigin Path: " + originPath +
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
        "Worker Error: " + String(error),
        { status: 502 }
      );
    }
  }
};

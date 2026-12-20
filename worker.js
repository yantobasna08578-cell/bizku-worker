
export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    const originalPath = incoming.pathname;

    // ==================================
    // 1. ALLOWED HOSTNAMES
    // ==================================

    const allowedHosts = [
      "vpn.bizku.my.id",
      "ava.game.naver.com.bizku.my.id",
      "investors.spotify.com.bizku.my.id",
      "api.quipper.com.bizku.my.id",
      "support.zoom.us.bizku.my.id"
    ];

    if (!allowedHosts.includes(incoming.hostname.toLowerCase())) {
      return new Response("Host Not Allowed", {
        status: 403
      });
    }

    // ==================================
    // 2. WEBSOCKET DETECTION
    // ==================================

    const upgrade = request.headers.get("Upgrade") || "";
    const isWebSocket = upgrade.toLowerCase() === "websocket";

    console.log("INCOMING REQUEST", {
      host: incoming.hostname,
      path: originalPath,
      method: request.method,
      upgrade,
      connection: request.headers.get("Connection"),
      userAgent: request.headers.get("User-Agent")
    });

    // ==================================
    // 3. HEALTH CHECK
    // ==================================

    if (
      originalPath === "/check" ||
      originalPath === "/health"
    ) {
      return new Response("WORKER ONLINE", {
        status: 200,
        headers: {
          "Content-Type": "text/plain"
        }
      });
    }

    // ==================================
    // 4. PATH ROUTING
    // ==================================

    const pathMap = {
      "/": "/ssh-v10",
      "/ssh-v10": "/ssh-v10",

      // SSH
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

    const originPath = pathMap[originalPath];

    if (!originPath) {
      console.log("INVALID PATH", originalPath);

      return new Response("Invalid WebSocket Path", {
        status: 404
      });
    }

    // ==================================
    // 5. WEBSOCKET VALIDATION
    // ==================================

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

    // ==================================
    // 6. FORWARD TO VPS
    // ==================================

    try {
      const target = new URL(
        originPath + incoming.search,
        "https://vpn.bizku.my.id"
      );

      const headers = new Headers(request.headers);

      headers.set("Host", "vpn.bizku.my.id");
      headers.set("Upgrade", "websocket");
      headers.set("Connection", "Upgrade");

      if (!headers.has("Origin")) {
        headers.set("Origin", "https://bizku.my.id");
      }

      console.log("FORWARD TO VPS", {
        incomingHost: incoming.hostname,
        incomingPath: originalPath,
        originPath,
        target: target.toString()
      });

      const upstream = await fetch(target.toString(), {
        method: "GET",
        headers,
        redirect: "manual"
      });

      console.log("UPSTREAM RESPONSE", {
        status: upstream.status,
        websocket: !!upstream.webSocket
      });

      if (upstream.status === 101 && upstream.webSocket) {
        console.log("WEBSOCKET SUCCESS", {
          host: incoming.hostname,
          path: originPath
        });

        return new Response(null, {
          status: 101,
          webSocket: upstream.webSocket
        });
      }

      const body = await upstream.text();

      console.log("UPSTREAM REJECTED", {
        status: upstream.status,
        response: body.slice(0, 500)
      });

      return new Response(
        "Origin WebSocket Rejected\n" +
        "Host: " + incoming.hostname +
        "\nPath: " + originPath +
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

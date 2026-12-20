
export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    const path = incoming.pathname;

    // 1. HOSTNAME YANG DIIZINKAN
    const allowedHosts = [
      "vpn.bizku.my.id",
      "ava.game.naver.com.bizku.my.id",
      "investors.spotify.com.bizku.my.id",
      "api.quipper.com.bizku.my.id",
      "support.zoom.us.bizku.my.id"
    ];

    if (!allowedHosts.includes(incoming.hostname.toLowerCase())) {
      console.log("HOST REJECTED:", incoming.hostname);

      return new Response("Host Not Allowed", {
        status: 403
      });
    }

    // 2. BACA HEADER REQUEST
    const upgrade = request.headers.get("Upgrade") || "";
    const connection = request.headers.get("Connection") || "";
    const isWebSocket = upgrade.toLowerCase() === "websocket";

    console.log("INCOMING REQUEST", {
      host: incoming.hostname,
      path,
      method: request.method,
      upgrade,
      connection,
      userAgent: request.headers.get("User-Agent"),
      origin: request.headers.get("Origin")
    });

    // 3. HEALTH CHECK
    if (path === "/check" || path === "/health") {
      return new Response("OK", {
        status: 200
      });
    }

    // 4. ROOT TANPA WEBSOCKET
    // Mempertahankan perilaku kode lama.
    // Log akan menunjukkan jika HTTP Custom tidak mengirim Upgrade.
    if (path === "/" && !isWebSocket) {
      console.log("ROOT WITHOUT WEBSOCKET", {
        host: incoming.hostname,
        connection,
        upgrade
      });

      return new Response("OK", {
        status: 200,
        headers: {
          "Content-Type": "text/plain"
        }
      });
    }

    // 5. PEMETAAN PATH
    const pathMap = {
      "/": "/ssh-v10",
      "/ssh-v10": "/ssh-v10",

      "/gows": "/gows",
      "/sshws": "/sshws",
      "/ssh": "/ssh",
      "/ws": "/ws",
      "/websocket": "/websocket",
      "/ssh-websocket": "/ssh-websocket",
      "/ws-ssh": "/ws-ssh",
      "/ssh-ws": "/ssh-ws",
      "/slowdns": "/slowdns",

      "/enhanced": "/enhanced",
      "/enhanced-ws": "/enhanced-ws",
      "/httpupgrade": "/httpupgrade",
      "/http-upgrade": "/http-upgrade",
      "/upgrade": "/upgrade",
      "/custom": "/custom",
      "/custom-ws": "/custom-ws",

      "/vless": "/vless",
      "/vless-ws": "/vless-ws",
      "/vless/": "/vless/",
      "/vlessws": "/vlessws",

      "/vmess": "/vmess",
      "/vmess-ws": "/vmess-ws",
      "/vmess/": "/vmess/",
      "/vmessws": "/vmessws",

      "/trojan": "/trojan",
      "/trojan-ws": "/trojan-ws",
      "/trojan/": "/trojan/",
      "/trojanws": "/trojanws"
    };

    const originPath = pathMap[path];

    if (!originPath) {
      console.log("INVALID PATH:", path);

      return new Response("Invalid Path: " + path, {
        status: 404
      });
    }

    // 6. WEBSOCKET VALIDATION
    if (!isWebSocket) {
      console.log("WEBSOCKET REQUIRED", {
        host: incoming.hostname,
        path,
        upgrade
      });

      return new Response("WebSocket Required", {
        status: 426
      });
    }

    if (request.method !== "GET") {
      return new Response("GET Required", {
        status: 405
      });
    }

    // 7. FORWARD KE VPS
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
        incomingPath: path,
        originPath,
        target: target.toString()
      });

      const upstream = await fetch(target.toString(), {
        method: "GET",
        headers,
        redirect: "manual"
      });

      console.log("UPSTREAM RESULT", {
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
        "Origin Rejected\n" +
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
      console.log("WORKER ERROR:", String(error));

      return new Response(
        "Worker Error: " + String(error),
        {
          status: 502
        }
      );
    }
  }
};

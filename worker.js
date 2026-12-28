
export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    const path = incoming.pathname;

    // 1. SEMUA HOSTNAME UTAMA
    const allowedHosts = [
      "vpn.bizku.my.id",
      "ava.game.naver.com.bizku.my.id",
      "investors.spotify.com.bizku.my.id",
      "api.quipper.com.bizku.my.id",
      "support.zoom.us.bizku.my.id",
      "ava.game.naver.com.vpn.bizku.my.id"
    ];

    const hostname = incoming.hostname.toLowerCase();

    // HOST DI LUAR DAFTAR
    if (!allowedHosts.includes(hostname)) {
      return new Response("OK", { status: 200 });
    }

    // 2. HEADER REQUEST
    const upgrade = request.headers.get("Upgrade") || "";
    const connection = request.headers.get("Connection") || "";
    const isWebSocket = upgrade.toLowerCase() === "websocket";

    console.log("INCOMING REQUEST", {
      host: hostname,
      path,
      method: request.method,
      upgrade,
      connection,
      userAgent: request.headers.get("User-Agent"),
      origin: request.headers.get("Origin")
    });

    // 3. SEMUA REQUEST HTTP BIASA = 200 OK
    if (!isWebSocket) {
      return new Response("OK", {
        status: 200,
        headers: {
          "Content-Type": "text/plain"
        }
      });
    }

    // 4. VALIDASI METHOD WEBSOCKET
    if (request.method !== "GET") {
      return new Response("GET Required", { status: 405 });
    }

    // 5. PATH MAP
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
      return new Response("Invalid Path: " + path, {
        status: 404
      });
    }

    // 6. FORWARD WEBSOCKET KE VPS
    try {
      const target = new URL(
        originPath + incoming.search,
        "https://vpn.bizku.my.id"
      );

      const headers = new Headers(request.headers);

      headers.set("Host", "vpn.bizku.my.id");
      headers.set("Upgrade", "websocket");
      headers.set("Connection", "Upgrade");
      headers.set("Sec-WebSocket-Version", "13");

      // GENERATE WEBSOCKET KEY
      const randomBytes = crypto.getRandomValues(
        new Uint8Array(16)
      );

      const wsKey = btoa(
        String.fromCharCode(...randomBytes)
      );

      headers.set("Sec-WebSocket-Key", wsKey);

      // ADDITIONAL HEADERS
      headers.set("Cache-Control", "no-cache");
      headers.set("Pragma", "no-cache");

      if (!headers.has("Origin")) {
        headers.set("Origin", "https://bizku.my.id");
      }

      const upstream = await fetch(target.toString(), {
        method: "GET",
        headers,
        redirect: "manual"
      });

      if (upstream.status === 101 && upstream.webSocket) {
        return new Response(null, {
          status: 101,
          webSocket: upstream.webSocket
        });
      }

      const body = await upstream.text();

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
        { status: 502 }
      );
    }
  }
};

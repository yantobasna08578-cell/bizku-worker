
export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    const path = incoming.pathname;
    const hostname = incoming.hostname.toLowerCase();

    // HOSTNAME YANG DIIZINKAN
    const allowedHosts = [
      "vpn.bizku.my.id",
      "ava.game.naver.com.vpn.bizku.my.id",
      "investors.spotify.com.bizku.my.id",
      "api.quipper.com.bizku.my.id",
      "support.zoom.us.bizku.my.id"
    ];

    if (!allowedHosts.includes(hostname)) {
      return new Response("OK", { status: 200 });
    }

    // DETEKSI WEBSOCKET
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

    // HTTP BIASA
    if (!isWebSocket) {
      return new Response("OK", {
        status: 200,
        headers: {
          "Content-Type": "text/plain"
        }
      });
    }

    // WEBSOCKET HARUS GET
    if (request.method !== "GET") {
      return new Response("GET Required", { status: 405 });
    }

    // PATH MAP
    const pathMap = {
      "/": "/ssh-ws",
      "/ssh-ws": "/ssh-ws",
      "/ssh-v10": "/ssh-ws",

      "/gows": "/gows",
      "/sshws": "/sshws",
      "/ssh": "/ssh",
      "/ws": "/ws",
      "/websocket": "/websocket",
      "/ssh-websocket": "/ssh-websocket",
      "/ws-ssh": "/ws-ssh",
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

    // FORWARD KE VPS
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

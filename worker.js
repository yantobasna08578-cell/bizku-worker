export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    const path = incoming.pathname;

    // DOMAIN UTAMA
    const allowedHosts = [
      "vpn.bizku.my.id"
    ];

    if (!allowedHosts.includes(incoming.hostname.toLowerCase())) {
      return new Response("Host Not Allowed", { status: 403 });
    }

    // HEADER REQUEST
    const upgrade = request.headers.get("Upgrade") || "";
    const isWebSocket = upgrade.toLowerCase() === "websocket";

    // HEALTH CHECK
    if (path === "/check" || path === "/health") {
      return new Response("OK", { status: 200 });
    }

    // ROOT TANPA WEBSOCKET
    if (path === "/" && !isWebSocket) {
      return new Response("OK", { status: 200 });
    }

    // DAFTAR PATH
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
      return new Response("Invalid Path: " + path, { status: 404 });
    }

    // VALIDASI WEBSOCKET
    if (!isWebSocket) {
      return new Response("WebSocket Required", { status: 426 });
    }

    if (request.method !== "GET") {
      return new Response("GET Required", { status: 405 });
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
        headers.set("Origin", "https://vpn.bizku.my.id");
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
          headers: { "Content-Type": "text/plain" }
        }
      );

    } catch (error) {
      return new Response("Worker Error: " + String(error), {
        status: 502
      });
    }
  }
};

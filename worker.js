
export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    const hostname = incoming.hostname.toLowerCase();

    const allowedHosts = [
      "vpn.bizku.my.id",
      "ava.game.naver.com.vpn.bizku.my.id"
    ];

    if (!allowedHosts.includes(hostname)) {
      return new Response("OK", { status: 200 });
    }

    const upgrade = request.headers.get("Upgrade") || "";
    const isWebSocket = upgrade.toLowerCase() === "websocket";

    console.log("INCOMING REQUEST", {
      hostname,
      method: request.method,
      path: incoming.pathname,
      upgrade,
      connection: request.headers.get("Connection")
    });

    if (!isWebSocket) {
      return new Response("OK", {
        status: 200,
        headers: { "Content-Type": "text/plain" }
      });
    }

    if (request.method !== "GET") {
      return new Response("GET Required", { status: 405 });
    }

    if (incoming.pathname !== "/") {
      return new Response("Invalid Path", { status: 404 });
    }

    if (
      !request.headers.get("Sec-WebSocket-Key") ||
      request.headers.get("Sec-WebSocket-Version") !== "13"
    ) {
      return new Response("Invalid WebSocket Handshake", {
        status: 400
      });
    }

    // Teruskan root / ke endpoint SSH WS yang terbukti berhasil.
    const target = new URL("https://vpn.bizku.my.id/ssh-ws");

    const headers = new Headers(request.headers);
    headers.set("Host", "vpn.bizku.my.id");

    const upstreamRequest = new Request(target, {
      method: "GET",
      headers,
      redirect: "manual"
    });

    try {
      return await fetch(upstreamRequest);
    } catch (error) {
      console.error("WEBSOCKET UPSTREAM ERROR", error);
      return new Response("WebSocket upstream error", {
        status: 502
      });
    }
  }
};

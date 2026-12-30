
export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    const hostname = incoming.hostname.toLowerCase();

    // Hostname yang diizinkan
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

    // HTTP biasa
    if (!isWebSocket) {
      return new Response("OK", {
        status: 200,
        headers: {
          "Content-Type": "text/plain"
        }
      });
    }

    // TLS WebSocket hanya menerima GET
    if (request.method !== "GET") {
      return new Response("GET Required", {
        status: 405
      });
    }

    // Hanya root path
    if (incoming.pathname !== "/") {
      return new Response("Invalid Path", {
        status: 404
      });
    }

    // Validasi handshake
    if (
      !request.headers.get("Sec-WebSocket-Key") ||
      request.headers.get("Sec-WebSocket-Version") !== "13"
    ) {
      return new Response("Invalid WebSocket Handshake", {
        status: 400
      });
    }

    // Catatan:
    // WebSocket tidak diteruskan melalui fetch HTTPS biasa.
    // Implementasi tunnel upstream perlu dukungan WebSocket
    // yang kompatibel dengan arsitektur origin.
    return new Response(
      "WebSocket upstream forwarding is not configured",
      { status: 501 }
    );
  }
};

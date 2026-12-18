
export default {
  async fetch(request) {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("WebSocket Required", { status: 426 });
    }

    const upstream = await fetch(
      "https://vpn.bizku.my.id/sshws",
      {
        headers: {
          Upgrade: "websocket"
        }
      }
    );

    if (!upstream.webSocket) {
      return new Response(
        "Origin WebSocket rejected: " + upstream.status,
        { status: 502 }
      );
    }

    return upstream;
  }
};

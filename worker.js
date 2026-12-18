
export default {
  async fetch(request) {
    const upgrade = request.headers.get("Upgrade");

    if (upgrade?.toLowerCase() !== "websocket") {
      return new Response("WebSocket Required", {
        status: 426
      });
    }

    try {
      const upstream = await fetch(
        "https://vpn.bizku.my.id/sshws",
        {
          headers: {
            Upgrade: "websocket"
          }
        }
      );

      console.log(
        "Origin status:",
        upstream.status,
        upstream.statusText
      );

      if (upstream.webSocket) {
        console.log("WebSocket handshake successful");
        return upstream;
      }

      const body = await upstream.text();

      return new Response(
        "Origin WebSocket rejected\n" +
        "Status: " + upstream.status + "\n" +
        "Response: " + body,
        {
          status: 502,
          headers: {
            "Content-Type": "text/plain"
          }
        }
      );

    } catch (error) {
      console.log("Worker fetch error:", error);

      return new Response(
        "Worker fetch error: " + String(error),
        {
          status: 502
        }
      );
    }
  }
};

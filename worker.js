export default {
  async fetch(request) {
    const incoming = new URL(request.url);

    const allowedHosts = [
      "vpn.bizku.my.id"
    ];

    if (!allowedHosts.includes(incoming.hostname.toLowerCase())) {
      return new Response("Host Not Allowed", {
        status: 403
      });
    }

    return new Response("OK", {
      status: 200,
      headers: {
        "Content-Type": "text/plain"
      }
    });
  }
};

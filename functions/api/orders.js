// Order endpoint for Cloudflare Pages.
//
// The previous version proxied every order to a hard-coded Railway backend
// (web-developer-website-production.up.railway.app). That domain is no longer
// provisioned on Railway, so every order failed with a fetch/404 error.
//
// Now the function accepts and validates the order itself:
//   * If ORDERS_API_URL is set (a redeployed backend), the order is forwarded
//     there first and the backend response is returned when it succeeds.
//   * Otherwise — or if the backend is unreachable — the order is accepted
//     with `offline: true`. The frontend then shows the WhatsApp confirmation
//     screen with the full order details, so the customer is never stranded
//     and Muhammad still receives the order on WhatsApp.
//
// To restore database-backed orders, redeploy server/ (see
// server/railway.toml) and set ORDERS_API_URL in the Cloudflare Pages
// project settings to that backend's /api/orders URL.

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

function offlineOrder(order) {
  return {
    ...order,
    id: Date.now().toString(36).toUpperCase().slice(-6),
    offline: true,
    paymentStatus: "PENDING",
    createdAt: new Date().toISOString(),
  };
}

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== "POST") {
    return json({ success: false, error: "Method not allowed" }, 405);
  }

  let data;
  try {
    data = await request.json();
  } catch {
    return json({ success: false, error: "Invalid JSON body" }, 400);
  }

  const order = {
    customerName: String(data.customerName || "").trim(),
    email: String(data.email || "").trim(),
    phone: String(data.phone || "").trim(),
    service: String(data.service || "").trim(),
    amount: Math.round(Number(data.amount)) || 0,
  };

  if (
    order.customerName.length < 2 ||
    !/^\S+@\S+\.\S+$/.test(order.email) ||
    order.phone.length < 7 ||
    !order.service ||
    order.amount <= 0
  ) {
    return json({ success: false, error: "Please fill in all order details correctly." }, 400);
  }

  const backendUrl = env?.ORDERS_API_URL;
  if (backendUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(backendUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(order),
        signal: controller.signal,
      });
      clearTimeout(timer);
      const body = await response.json().catch(() => null);
      if (response.ok && body?.order) {
        return json(body, response.status);
      }
    } catch {
      // Backend unreachable: fall through to the WhatsApp confirmation flow
      // instead of failing the customer's order.
    }
  }

  return json({ success: true, order: offlineOrder(order) }, 201);
}

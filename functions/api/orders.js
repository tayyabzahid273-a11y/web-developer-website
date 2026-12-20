// Order endpoint for Cloudflare Pages.
//
// Orders are forwarded to the order backend. By default that is the hosted
// Workers API; set ORDERS_API_URL to override it with another backend URL.
//
// If the backend is unreachable the order is accepted with `offline: true` so
// the customer still gets a WhatsApp confirmation instead of a dead end.

const DEFAULT_ORDERS_API_URL =
  "https://web-studio-orders.tayyabzahid273.workers.dev/api/orders";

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

  const backendUrl = env?.ORDERS_API_URL || DEFAULT_ORDERS_API_URL;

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
    if (!response.ok) {
      return json({ success: false, error: body?.error || "Order service unavailable" }, response.status);
    }
    if (!body?.order) {
      return json({ success: false, error: "Unexpected order response" }, 502);
    }
    return json(body, response.status);
  } catch {
    // Backend unreachable: fall through to the WhatsApp confirmation flow
    // instead of failing the customer's order.
    return json({ success: true, offline: true, order: offlineOrder(order) }, 201);
  }
}

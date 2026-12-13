// Same-origin proxy for the order API. `context.env.ORDERS_API_URL` should point
// at the deployed backend (e.g. https://your-api.up.railway.app) and URL paths
// and bodies are forwarded unchanged.
const DEFAULT_BACKEND = "https://web-developer-website-production.up.railway.app/api/orders";

export async function onRequest(context) {
  const { request, env } = context;
  const backendUrl = env?.ORDERS_API_URL || DEFAULT_BACKEND;

  const modifiedRequest = new Request(backendUrl, {
    method: request.method,
    headers: request.headers,
    body: request.body,
  });

  const response = await fetch(modifiedRequest);

  const newHeaders = new Headers(response.headers);
  newHeaders.set("Access-Control-Allow-Origin", "*");
  newHeaders.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  newHeaders.set("Access-Control-Allow-Headers", "Content-Type");

  return new Response(response.body, {
    status: response.status,
    headers: newHeaders,
  });
}
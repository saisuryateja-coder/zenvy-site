// Zenvy Studio — shows each visitor only their own price.
const PRICES = { IN: "₹499", DEFAULT: "$15" };
export function priceFor(country) {
  return country === "IN" ? PRICES.IN : PRICES.DEFAULT;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/price") {
      const country = (request.cf && request.cf.country) || "";
      return new Response(JSON.stringify({ price: priceFor(country) }), {
        headers: { "content-type": "application/json", "cache-control": "no-store" },
      });
    }
    return env.ASSETS.fetch(request);
  },
};

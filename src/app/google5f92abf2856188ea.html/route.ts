export function GET() {
  return new Response("google-site-verification: google5f92abf2856188ea.html", {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

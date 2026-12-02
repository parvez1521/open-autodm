// TikTok domain verification (2026-12-02): signature file served at the
// opendm.in root so TikTok can verify the URL prefix https://opendm.in/
// for the "Open AutoDM" developer app (Content Posting API). The served
// bytes must match the file EXACTLY (68 bytes, no trailing newline).
// Mirrors the GSC verification-file route (google5f92abf2856188ea.html).
// This route must STAY live until the TikTok audit is approved.
export function GET() {
  return new Response("tiktok-developers-site-verification=Dqrf8hah0jBvp3GSYOECVkhoYgX9eNlb", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

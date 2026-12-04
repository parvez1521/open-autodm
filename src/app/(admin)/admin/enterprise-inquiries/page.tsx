/**
 * /admin/enterprise-inquiries — owner-only inquiry list (2026-12-04).
 *
 * Every Enterprise "Contact us" form submission, newest first, with
 * its mail status. A 'failed' mail status means MailChannels
 * rejected the send (usually the DNS records in
 * lib/enterpriseInquiries.ts are not in place yet) — the inquiry
 * itself is saved, so follow up by replying to the visitor's email
 * directly.
 *
 * Gate: isOwnerFree (src/lib/owner.ts) — the same identity as the
 * forever-free comp and the Cross Posting admin gate. Anyone else
 * gets notFound(), like /admin: the panel's existence is not
 * revealed. The service client is built only after the gate passes.
 */

import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase";
import { createServiceClient } from "@/lib/supabase/service";
import { isOwnerFree } from "@/lib/owner";
import { listEnterpriseInquiries, type EnterpriseInquiryRow } from "@/lib/enterpriseInquiries";

export const dynamic = "force-dynamic";

function dateOnly(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 10) : "—";
}

export default async function AdminEnterpriseInquiriesPage() {
  let user: { id: string; email?: string | null } | null = null;
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const {
      data: { user: sessionUser },
    } = await supabase.auth.getUser();
    user = sessionUser;
  } catch {
    user = null;
  }
  if (!user || !isOwnerFree({ id: user.id, email: user.email ?? undefined })) notFound();

  let inquiries: EnterpriseInquiryRow[];
  try {
    inquiries = await listEnterpriseInquiries(createServiceClient());
  } catch {
    inquiries = [];
  }
  const failed = inquiries.filter((i) => i.mail_status === "failed").length;

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Enterprise inquiries</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Form submissions from the Enterprise &ldquo;Contact us&rdquo; button. Reply to the
        visitor&rsquo;s email directly — the inquiry mail goes to support@opendm.in.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        {inquiries.length} inquir{inquiries.length === 1 ? "y" : "ies"}
        {failed > 0 ? ` · ${failed} mail failed — follow up by email directly` : ""}
      </p>

      {inquiries.length === 0 ? (
        <div className="mt-8 rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-foreground">No inquiries yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Submissions appear here when someone sends the Enterprise form.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {inquiries.map((inquiry) => (
            <section key={inquiry.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold">{inquiry.name}</h2>
                <p className="text-sm text-muted-foreground">{dateOnly(inquiry.created_at)}</p>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {inquiry.email}
                {inquiry.company ? ` · ${inquiry.company}` : ""} · {inquiry.accounts} Instagram
                account{inquiry.accounts === 1 ? "" : "s"}
              </p>
              {inquiry.message && (
                <p className="mt-3 text-sm leading-relaxed">{inquiry.message}</p>
              )}
              <p className="mt-3 text-[13px] text-muted-foreground">
                Mail: {inquiry.mail_status === "sent" ? "sent" : inquiry.mail_status === "failed" ? "failed" : "pending"}
                {inquiry.mail_status === "failed" && inquiry.mail_error ? ` — ${inquiry.mail_error}` : ""}
              </p>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

import { cookies } from 'next/headers';
import { createServerClient } from '@/lib/supabase';
import { canUseCrossPosting } from '@/lib/owner';
import { PublishModule } from '@/components/publish/PublishModule';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Cross Posting | Open AutoDM',
};

/**
 * Cross Posting admin-only gate (owner directive, 2026-12-02 ~20:46 IST).
 *
 * The session is resolved server-side from the verified Supabase
 * session (getUser — never client state) and the owner check is the
 * existing owner identity in src/lib/owner.ts (canUseCrossPosting):
 * the owner gets the tool exactly as before; a signed-in non-owner
 * gets a Coming Soon state instead — the route cannot be reached by
 * direct URL either. Unauthenticated visitors keep today's behaviour
 * (the auth shell / sign-in flow handles them, as before); the gate
 * applies to signed-in non-owners only.
 */
async function readVerifiedUser(): Promise<{ id: string; email: string | undefined } | null> {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;
    return { id: user.id, email: user.email };
  } catch {
    return null;
  }
}

function CrossPostComingSoon() {
  return (
    <div className="flex flex-col items-start gap-3 py-10">
      <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold bg-amber-500/15 text-amber-600">
        Coming Soon
      </span>
      <h1 className="text-xl font-heading font-semibold tracking-tight text-foreground">Cross Posting</h1>
      <p className="text-sm text-muted-foreground max-w-md">
        Cross Posting is coming soon. We are putting the finishing touches on it — check back after launch.
      </p>
    </div>
  );
}

export default async function PublishPage() {
  const user = await readVerifiedUser();
  if (user && !canUseCrossPosting(user)) {
    return <CrossPostComingSoon />;
  }
  return <PublishModule />;
}

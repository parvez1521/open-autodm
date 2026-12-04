"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { SPRING_SOFT } from "@/lib/motion/presets";
import { ArrowRight, CircleNotch, EnvelopeSimple } from "@/components/phosphor";
import { createBrowserClient } from "@/lib/supabase";
import { LogoMark } from "@/components/ui/Logo";
import { fetchPostAuthDestination } from "@/lib/billing/postAuthDestination";
import {
  AFFILIATE_COOKIE,
  AFFILIATE_COOKIE_MAX_AGE_SECONDS,
  AFFILIATE_COOKIE_SOURCE,
  isValidReferralCode,
} from "@/lib/affiliates";

/**
 * Affiliate referral code (2026-12-03): a 6-digit code typed at
 * signup overwrites any /ref link cookie — typed beats link. It is
 * stored on the shared odm_ref cookie so /auth/callback can
 * attribute the new account. Invalid codes are ignored silently
 * and never block signup. See LoginForm for the same helper.
 */
function rememberReferralCode(code: string): void {
  if (!isValidReferralCode(code.trim())) return;
  document.cookie = `${AFFILIATE_COOKIE}=${code.trim()}; max-age=${AFFILIATE_COOKIE_MAX_AGE_SECONDS}; path=/; samesite=lax`;
  document.cookie = `${AFFILIATE_COOKIE_SOURCE}=code; max-age=${AFFILIATE_COOKIE_MAX_AGE_SECONDS}; path=/; samesite=lax`;
}

/**
 * Self-service signup — the ONLY call site of supabase.auth.signUp in
 * this codebase (pinned by tests/signup-protection.test.ts, which
 * source-scans the whole tree for user-creation calls and exempts
 * exactly this file for exactly this one method).
 *
 * This component is rendered exclusively by
 * src/app/(saas)/get-started/page.tsx, and only when public signup
 * is open (PUBLIC_SIGNUP_ENABLED, on by default since the owner
 * decision of 2026-11-30). With the flag explicitly off that page
 * renders the closed state and this component never ships.
 *
 * Flow: signUp with emailRedirectTo pointing at /auth/callback. When
 * the Supabase project requires email confirmation, signUp returns no
 * session and the user confirms through the emailed link — the
 * callback route still runs the instance access gate
 * (src/lib/signupProtection.ts) before any session is minted, and
 * resolves the post-auth destination itself. When confirmation is
 * off, a session comes back and we land wherever the post-auth
 * routing sends a brand-new customer (owner directive, 2026-11-10,
 * Task F): the "Choose your plan" picker, via
 * fetchPostAuthDestination.
 */
export function SignupForm() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [referralCode, setReferralCode] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [checkEmail, setCheckEmail] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        rememberReferralCode(referralCode);
        const supabase = createBrowserClient();

        try {
            const { data, error: signUpError } = await supabase.auth.signUp({
                email,
                password,
                options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
            });
            if (signUpError) {
                setError(signUpError.message);
                return;
            }
            // With confirmation ON, an already-registered address comes
            // back as a user with no identities instead of an error —
            // say the honest thing rather than "check your email".
            if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
                setError("This email already has an account. Sign in instead.");
                return;
            }
            if (data.session) {
                window.location.href = await fetchPostAuthDestination();
                return;
            }
            setCheckEmail(email);
        } catch {
            setError("Something went wrong. Try again.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_SOFT, delay: 0.1 }}
            className="w-full max-w-sm bg-card border border-border rounded-xl overflow-hidden"
        >
            <div className="p-8">
                <div className="flex flex-col mb-7">
                    <LogoMark className="w-9 h-9 mb-5" />
                    <h1 className="text-lg font-heading font-semibold tracking-tight text-foreground mb-1">
                        Create your account
                    </h1>
                    <p className="text-[13px] text-muted-foreground">
                        Your automation console and Creator Studio.
                    </p>
                </div>

                {checkEmail ? (
                    <div className="flex flex-col items-start gap-3">
                        <EnvelopeSimple className="w-6 h-6 text-foreground" />
                        <p className="text-[13.5px] leading-relaxed text-foreground">
                            Check your email to confirm your account.
                        </p>
                        <p className="text-[13px] leading-relaxed text-muted-foreground">
                            We sent a confirmation link to{" "}
                            <span className="text-foreground font-medium">{checkEmail}</span>. Open it
                            and you will land in your console, signed in.
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setCheckEmail(null);
                                setPassword("");
                            }}
                            className="mt-1 text-[13px] font-medium text-foreground underline underline-offset-4"
                        >
                            Use a different email
                        </button>
                    </div>
                ) : (
                    <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col space-y-3">
                        {error && (
                            <p role="alert" className="text-[12.5px] text-destructive font-medium">
                                {error}
                            </p>
                        )}

                        <div>
                            <label htmlFor="signup-email" className="micro-label block mb-1">Email</label>
                            <input
                                id="signup-email"
                                type="email"
                                required
                                autoComplete="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                className="w-full h-10 px-3 text-[13.5px] bg-background border border-border rounded-lg outline-none focus:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring/30 transition-colors"
                            />
                        </div>
                        <div>
                            <label htmlFor="signup-password" className="micro-label block mb-1">Password</label>
                            <input
                                id="signup-password"
                                type="password"
                                required
                                autoComplete="new-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••••••"
                                className="w-full h-10 px-3 text-[13.5px] bg-background border border-border rounded-lg outline-none focus:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring/30 transition-colors"
                            />
                        </div>

                        <div>
                            <label htmlFor="signup-referral" className="micro-label block mb-1">
                                Referral code <span className="normal-case text-muted-foreground">(optional)</span>
                            </label>
                            <input
                                id="signup-referral"
                                type="text"
                                inputMode="numeric"
                                autoComplete="off"
                                maxLength={6}
                                value={referralCode}
                                onChange={(e) => setReferralCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
                                placeholder="6-digit code, if someone shared one"
                                className="w-full h-10 px-3 text-[13.5px] bg-background border border-border rounded-lg outline-none focus:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring/30 transition-colors"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="flex items-center justify-center gap-2 w-full h-10 mt-1 text-[13.5px] font-semibold bg-foreground text-background rounded-lg hover:opacity-90 disabled:opacity-60 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                        >
                            {isLoading ? <CircleNotch className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                            {isLoading ? "Creating account…" : "Create account"}
                        </button>
                    </form>
                )}

                <div className="mt-6 pt-5 border-t border-border">
                    <p className="text-[11.5px] text-muted-foreground leading-relaxed">
                        Already have an account?{" "}
                        <a href="/login" className="text-foreground/70 font-medium underline underline-offset-4">
                            Sign in
                        </a>
                        .
                    </p>
                </div>
            </div>
        </motion.div>
    );
}

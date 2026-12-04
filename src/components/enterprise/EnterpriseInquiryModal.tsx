"use client";

import { AnimatePresence, motion } from "motion/react";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { ChatCircle, Envelope, X } from "@/components/phosphor";
import {
  ENTERPRISE_MAILTO,
  ENTERPRISE_WHATSAPP_URL,
  validateEnterpriseInquiry,
  type EnterpriseInquiryErrors,
} from "@/lib/enterpriseInquiries";

/**
 * Enterprise inquiry modal — owner order 2026-12-04.
 *
 * The Enterprise "Contact us" button used to be a mailto: link that
 * did nothing on devices without a mail client. It now opens this
 * form (name, email, company, how many Instagram accounts they run,
 * message). Below the form: an Email button and a WhatsApp button so
 * anyone can reach the owner directly. Submitting saves the inquiry
 * and emails the details to the owner (POST /api/enterprise-inquiry).
 *
 * Modal shape follows the automations editor (NewAutomationModal):
 * portaled to document.body so `fixed` stays viewport-relative,
 * backdrop click + Escape + X dismiss, mounted gate so it never
 * renders on the server. Single-purpose and small — no steps.
 */
export function EnterpriseInquiryModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [accounts, setAccounts] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<EnterpriseInquiryErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Reset the form every time the modal opens.
  useEffect(() => {
    if (isOpen) {
      setName("");
      setEmail("");
      setCompany("");
      setAccounts("");
      setMessage("");
      setErrors({});
      setSubmitting(false);
      setSubmitError(null);
      setSubmitted(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    const validated = validateEnterpriseInquiry({
      name,
      email,
      company,
      accounts,
      message,
    });
    if (!validated.ok) {
      setErrors(validated.errors);
      return;
    }
    setErrors({});
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/enterprise-inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated.value),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
      if (!res.ok || !data?.ok) {
        setSubmitError(data?.message ?? "Could not send your inquiry. Try again, or email us directly.");
      } else {
        setSubmitted(true);
      }
    } catch {
      setSubmitError("Could not send your inquiry. Check your connection and try again.");
    }
    setSubmitting(false);
  }

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="enterprise-inquiry"
          data-no-reveal
          className="fixed inset-0 z-[200] flex items-center justify-center p-3"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 12 }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="relative z-10 max-h-[92vh] w-full max-w-md overflow-y-auto rounded-xl border border-border bg-background shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Enterprise inquiry"
          >
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-border px-4">
              <span className="text-[13px] font-semibold text-foreground">Enterprise inquiry</span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4">
              {submitted ? (
                <div data-testid="enterprise-inquiry-success">
                  <p className="text-sm font-medium text-foreground">Thanks — your inquiry is in.</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                    We will get back to you soon. For anything urgent, reach us directly below.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate>
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="enterprise-name" className="text-sm font-medium">
                        Name
                      </label>
                      <input
                        id="enterprise-name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="mt-1 block h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                      />
                      {errors.name && (
                        <p className="mt-1 text-[12px] font-medium text-destructive" role="alert">
                          {errors.name}
                        </p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="enterprise-email" className="text-sm font-medium">
                        Email
                      </label>
                      <input
                        id="enterprise-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="mt-1 block h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                      />
                      {errors.email && (
                        <p className="mt-1 text-[12px] font-medium text-destructive" role="alert">
                          {errors.email}
                        </p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="enterprise-company" className="text-sm font-medium">
                        Company <span className="font-normal text-muted-foreground">(optional)</span>
                      </label>
                      <input
                        id="enterprise-company"
                        type="text"
                        autoComplete="organization"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        className="mt-1 block h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                      />
                      {errors.company && (
                        <p className="mt-1 text-[12px] font-medium text-destructive" role="alert">
                          {errors.company}
                        </p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="enterprise-accounts" className="text-sm font-medium">
                        Instagram accounts you run
                      </label>
                      <input
                        id="enterprise-accounts"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        value={accounts}
                        onChange={(e) => setAccounts(e.target.value)}
                        className="mt-1 block h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                      />
                      {errors.accounts && (
                        <p className="mt-1 text-[12px] font-medium text-destructive" role="alert">
                          {errors.accounts}
                        </p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="enterprise-message" className="text-sm font-medium">
                        Message <span className="font-normal text-muted-foreground">(optional)</span>
                      </label>
                      <textarea
                        id="enterprise-message"
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="mt-1 block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      />
                      {errors.message && (
                        <p className="mt-1 text-[12px] font-medium text-destructive" role="alert">
                          {errors.message}
                        </p>
                      )}
                    </div>
                  </div>
                  {submitError && (
                    <p className="mt-3 text-[13px] font-medium text-destructive" role="alert">
                      {submitError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-4 flex h-10 w-full items-center justify-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {submitting ? "Sending…" : "Send inquiry"}
                  </button>
                </form>
              )}

              <div className="mt-4 border-t border-border pt-4">
                <p className="text-[12px] text-muted-foreground">Or reach us directly:</p>
                <div className="mt-2 flex gap-2">
                  <a
                    href={ENTERPRISE_MAILTO}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border px-3 text-[13px] font-medium transition-colors hover:bg-muted"
                  >
                    <Envelope className="h-4 w-4" />
                    Email
                  </a>
                  <a
                    href={ENTERPRISE_WHATSAPP_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border px-3 text-[13px] font-medium transition-colors hover:bg-muted"
                  >
                    <ChatCircle className="h-4 w-4" />
                    WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

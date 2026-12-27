"use client";

/**
 * ScrollMorph - site-wide scroll reveals, ported from SwitchRoute.
 *
 * The style is SwitchRoute's live V2 "Scale-Up Rotate" (PR #64, merge
 * 021fb11): a block starts smaller, lower and tilted - translateY(30px)
 * scale(0.78) rotate(-5deg), opacity 0 - and settles to full size and
 * level as it enters the viewport.
 *
 * Adaptation for open-autoDM: the dashboard does not scroll the window.
 * <main> is the scroll container (overflow-y-auto inside a 100vh flex
 * shell), so the IntersectionObserver is rooted on <main>, not the
 * viewport. The login page (src/app/page.tsx) is outside this layout
 * and keeps its own Framer Motion entrance - it is never touched.
 *
 * Safety rails (same as SwitchRoute):
 * - The hidden state only exists on elements this component tags from
 *   JS, so no-JS rendering and prerendered snapshots always show content.
 * - prefers-reduced-motion disables the system entirely (checked here
 *   and again in CSS).
 * - Only the outermost block of a nested group is tagged, so nothing
 *   double-animates.
 * - After a block's reveal finishes it gets .is-settled, which swaps
 *   the morph transition for the short hover transition, so card hovers
 *   stay responsive instead of replaying the 0.65s morph curve.
 * - Anything marked data-no-reveal is never touched.
 */

import { useEffect } from "react";

const TARGET_SELECTOR = '[data-reveal], .bg-card, article, section';

export function initScrollMorph(): (() => void) | undefined {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;

  const main = document.querySelector("main");
  if (!main) return;

  // The dashboard scrolls inside <main>; the homepage scrolls the window.
  // Observe against <main> only when it is the actual scroll container,
  // otherwise the viewport is the root.
  const mainStyle = window.getComputedStyle(main);
  const mainScrolls =
    (mainStyle.overflowY === "auto" || mainStyle.overflowY === "scroll") &&
    main.scrollHeight > main.clientHeight;
  const root: Element | null = mainScrolls ? main : null;

  const tagged = new WeakSet<Element>();
  const groupCounts = new WeakMap<Element, number>();
  const settleTimers = new Set<number>();

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        observer.unobserve(el);
        el.classList.add("is-revealed");
        const delay = Number(el.dataset.revealDelay || 0);
        const timerId = window.setTimeout(() => {
          settleTimers.delete(timerId);
          el.classList.add("is-settled");
        }, 800 + delay);
        settleTimers.add(timerId);
      }
    },
    { root, threshold: 0.08, rootMargin: "0px 0px -4% 0px" },
  );

  const hasTaggedAncestor = (
    el: Element,
    batchAccepted?: Set<Element>,
  ): boolean => {
    let ancestor = el.parentElement;
    while (ancestor && ancestor !== main) {
      if (tagged.has(ancestor) || batchAccepted?.has(ancestor)) {
        return true;
      }
      ancestor = ancestor.parentElement;
    }
    return false;
  };

  const isInsideTagged = (el: Element): boolean => {
    let current: Element | null = el;
    while (current && current !== main) {
      if (tagged.has(current)) return true;
      current = current.parentElement;
    }
    return false;
  };

  const tag = (roots: readonly Element[]) => {
    // Deduplicate nested roots so ancestors are always evaluated before descendants.
    const rootSet = roots.length > 1 ? new Set<Element>(roots) : null;

    // Phase 1 (read-only): collect eligible untagged, non-nested,
    // non-data-no-reveal candidates and read heights without mutating the DOM.
    const seen = new Set<Element>();
    const batchAccepted = new Set<Element>();
    const toTag: HTMLElement[] = [];

    const consider = (el: Element): boolean => {
      if (seen.has(el)) return false;
      seen.add(el);
      if (!el.isConnected) return false;
      if (tagged.has(el)) return false;
      if (el.closest("[data-no-reveal]")) return false;
      if (hasTaggedAncestor(el, batchAccepted)) return false;

      const htmlEl = el as HTMLElement;
      // Skip hidden or tiny inline blocks (chips, legend rows) - morphing
      // them looks jittery. Cards and sections are comfortably above 40px.
      const height = htmlEl.offsetHeight;
      if (height < 40) return false;

      batchAccepted.add(el);
      toTag.push(htmlEl);
      return true;
    };

    for (const scope of roots) {
      if (!scope.isConnected) continue;

      if (rootSet) {
        let ancestor = scope.parentElement;
        let coveredByRoot = false;
        while (ancestor && ancestor !== main) {
          if (rootSet.has(ancestor)) {
            coveredByRoot = true;
            break;
          }
          ancestor = ancestor.parentElement;
        }
        if (coveredByRoot) continue;
      }

      if (scope !== main) {
        if (scope.closest("[data-no-reveal]")) continue;
        if (isInsideTagged(scope) || hasTaggedAncestor(scope, batchAccepted)) {
          continue;
        }

        if (scope.matches(TARGET_SELECTOR)) {
          // If the added root itself is accepted, all descendants are nested
          // inside it and do not need to be queried.
          if (consider(scope)) continue;
        }
      }

      const candidates = scope.querySelectorAll(TARGET_SELECTOR);
      for (const el of candidates) {
        consider(el);
      }
    }

    // Phase 2 (write-only): apply reveal attributes/classes, mark tagged,
    // and register with IntersectionObserver.
    for (const htmlEl of toTag) {
      const parent = htmlEl.parentElement;
      const index = parent ? groupCounts.get(parent) || 0 : 0;
      if (parent) groupCounts.set(parent, index + 1);
      const delay = Math.min(index, 6) * 60;
      htmlEl.dataset.revealDelay = String(delay);
      htmlEl.style.setProperty("--reveal-delay", `${delay}ms`);

      htmlEl.classList.add("morph-reveal");
      tagged.add(htmlEl);
      observer.observe(htmlEl);
    }
  };

  tag([main]);

  // The router swaps page content inside <main> without remounting
  // this layout; inspect addedNodes incrementally and coalesce with rAF.
  let rafId: number | null = null;
  const pendingNodes = new Set<Element>();

  const flush = () => {
    rafId = null;
    if (pendingNodes.size === 0) return;
    const nodes = Array.from(pendingNodes);
    pendingNodes.clear();
    tag(nodes);
  };

  const scheduleFlush = () => {
    if (rafId !== null) return;
    rafId = window.requestAnimationFrame(flush);
  };

  const mutation = new MutationObserver((records) => {
    let queued = false;
    for (const record of records) {
      if (record.addedNodes.length === 0) continue;

      const targetEl =
        record.target.nodeType === 1 ? (record.target as Element) : null;
      if (
        targetEl &&
        (isInsideTagged(targetEl) || targetEl.closest("[data-no-reveal]"))
      ) {
        continue;
      }

      for (const node of record.addedNodes) {
        if (node.nodeType !== 1) continue;
        const el = node as Element;
        if (el.closest("[data-no-reveal]")) continue;
        if (
          !el.matches(TARGET_SELECTOR) &&
          (el.childElementCount === 0 || el.querySelector(TARGET_SELECTOR) === null)
        ) {
          continue;
        }
        pendingNodes.add(el);
        queued = true;
      }
    }

    if (queued) {
      scheduleFlush();
    }
  });
  mutation.observe(main, { childList: true, subtree: true });

  return () => {
    mutation.disconnect();
    observer.disconnect();
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    pendingNodes.clear();
    for (const timerId of settleTimers) {
      window.clearTimeout(timerId);
    }
    settleTimers.clear();
  };
}

export function ScrollMorph() {
  useEffect(() => initScrollMorph(), []);

  return null;
}

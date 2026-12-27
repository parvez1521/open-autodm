import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import ts from "typescript";

type OpKind = "read" | "write";

interface TestElementLike {
  tagName: string;
  nodeType: number;
  parentElement: MockElement | null;
  children: MockElement[];
  readonly childElementCount: number;
  isConnected: boolean;
  classList: {
    add: (...tokens: string[]) => void;
    remove: (...tokens: string[]) => void;
    contains: (token: string) => boolean;
  };
  dataset: Record<string, string>;
  style: {
    setProperty: (name: string, value: string) => void;
    getPropertyValue: (name: string) => string;
  };
  offsetHeight: number;
  scrollHeight: number;
  clientHeight: number;
  matches: (selector: string) => boolean;
  closest: (selector: string) => MockElement | null;
  querySelector: (selector: string) => MockElement | null;
  querySelectorAll: (selector: string) => MockElement[];
}

class MockTextNode {
  readonly nodeType = 3;
  textContent: string;
  constructor(text: string) {
    this.textContent = text;
  }
}

class MockElement implements TestElementLike {
  readonly nodeType = 1;
  readonly tagName: string;
  parentElement: MockElement | null = null;
  children: MockElement[] = [];
  isConnected = false;
  scrollHeight = 0;
  clientHeight = 0;
  querySelectorAllCount = 0;

  private classes = new Set<string>();
  private attrs = new Map<string, string>();
  private styles = new Map<string, string>();
  private _offsetHeight: number;
  private onOp?: (op: OpKind) => void;

  readonly classList: {
    add: (...tokens: string[]) => void;
    remove: (...tokens: string[]) => void;
    contains: (token: string) => boolean;
  };
  readonly dataset: Record<string, string>;
  readonly style: {
    setProperty: (name: string, value: string) => void;
    getPropertyValue: (name: string) => string;
  };

  constructor(
    tagName: string,
    opts?: {
      classes?: string[];
      attrs?: Record<string, string>;
      offsetHeight?: number;
      onOp?: (op: OpKind) => void;
    },
  ) {
    this.tagName = tagName.toUpperCase();
    this._offsetHeight = opts?.offsetHeight ?? 120;
    this.onOp = opts?.onOp;
    for (const cls of opts?.classes ?? []) {
      this.classes.add(cls);
    }
    for (const [k, v] of Object.entries(opts?.attrs ?? {})) {
      this.attrs.set(k, v);
    }

    this.classList = {
      add: (...tokens: string[]) => {
        this.onOp?.("write");
        for (const t of tokens) this.classes.add(t);
      },
      remove: (...tokens: string[]) => {
        this.onOp?.("write");
        for (const t of tokens) this.classes.delete(t);
      },
      contains: (token: string) => this.classes.has(token),
    };

    const datasetStore: Record<string, string> = {};
    this.dataset = new Proxy(datasetStore, {
      set: (target, prop, value) => {
        this.onOp?.("write");
        target[String(prop)] = String(value);
        return true;
      },
      get: (target, prop) => target[String(prop)],
    });

    this.style = {
      setProperty: (name: string, value: string) => {
        this.onOp?.("write");
        this.styles.set(name, value);
      },
      getPropertyValue: (name: string) => this.styles.get(name) ?? "",
    };
  }

  get offsetHeight(): number {
    this.onOp?.("read");
    return this._offsetHeight;
  }

  set offsetHeight(value: number) {
    this._offsetHeight = value;
  }

  get childElementCount(): number {
    return this.children.length;
  }

  appendChild(child: MockElement): MockElement {
    if (child.parentElement) {
      child.parentElement.removeChild(child);
    }
    child.parentElement = this;
    this.children.push(child);
    if (this.isConnected) {
      child.setConnectedRecursive(true);
    }
    return child;
  }

  removeChild(child: MockElement): MockElement {
    const idx = this.children.indexOf(child);
    if (idx !== -1) {
      this.children.splice(idx, 1);
      child.parentElement = null;
      child.setConnectedRecursive(false);
    }
    return child;
  }

  private setConnectedRecursive(connected: boolean): void {
    this.isConnected = connected;
    for (const child of this.children) {
      child.setConnectedRecursive(connected);
    }
  }

  matches(selector: string): boolean {
    const parts = selector.split(",").map((s) => s.trim());
    for (const part of parts) {
      if (part.startsWith(".")) {
        if (this.classes.has(part.slice(1))) return true;
      } else if (part.startsWith("[") && part.endsWith("]")) {
        const attrName = part.slice(1, -1);
        if (this.attrs.has(attrName)) return true;
      } else if (this.tagName === part.toUpperCase()) {
        return true;
      }
    }
    return false;
  }

  closest(selector: string): MockElement | null {
    let cur: MockElement | null = this;
    while (cur) {
      if (cur.matches(selector)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  querySelector(selector: string): MockElement | null {
    for (const child of this.children) {
      if (child.matches(selector)) return child;
      const found = child.querySelector(selector);
      if (found) return found;
    }
    return null;
  }

  querySelectorAll(selector: string): MockElement[] {
    this.querySelectorAllCount += 1;
    const results: MockElement[] = [];
    const walk = (node: MockElement) => {
      for (const child of node.children) {
        if (child.matches(selector)) {
          results.push(child);
        }
        walk(child);
      }
    };
    walk(this);
    return results;
  }
}

function loadInitScrollMorph(sandboxGlobals: Record<string, unknown>): () => (() => void) | undefined {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const sourcePath = path.join(dir, "ScrollMorph.tsx");
  const source = fs.readFileSync(sourcePath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
    fileName: sourcePath,
  });

  const moduleObj: { exports: Record<string, unknown> } = { exports: {} };
  const fakeRequire = (id: string) => {
    if (id === "react") {
      return { useEffect: () => undefined };
    }
    throw new Error(`Unexpected require: ${id}`);
  };

  const context = vm.createContext({
    ...sandboxGlobals,
    exports: moduleObj.exports,
    module: moduleObj,
    require: fakeRequire,
    console,
    Number,
    String,
    Math,
    Array,
    Set,
    Map,
    WeakSet,
    WeakMap,
  });

  const script = new vm.Script(transpiled.outputText, { filename: sourcePath });
  script.runInContext(context);

  return moduleObj.exports.initScrollMorph as () => (() => void) | undefined;
}

interface Harness {
  main: MockElement;
  initScrollMorph: () => (() => void) | undefined;
  emitMutations: (records: Array<{ target: MockElement; addedNodes: Array<MockElement | MockTextNode> }>) => void;
  flushRaf: () => number;
  pendingRafCount: () => number;
  triggerIntersection: (elements: MockElement[], isIntersecting?: boolean) => void;
  advanceTimersBy: (ms: number) => void;
  activeTimerCount: () => number;
  canceledRafIds: number[];
  clearedTimerIds: number[];
  observerDisconnected: () => boolean;
  mutationDisconnected: () => boolean;
  observedElements: WeakSet<MockElement>;
}

function createDomHarness(opts?: { reducedMotion?: boolean }): Harness {
  const main = new MockElement("main", { offsetHeight: 800 });
  main.isConnected = true;
  main.scrollHeight = 1600;
  main.clientHeight = 800;

  let nextRafId = 1;
  const rafQueue = new Map<number, () => void>();
  const canceledRafIds: number[] = [];

  let nextTimerId = 1;
  let now = 0;
  const timers = new Map<number, { fireAt: number; fn: () => void }>();
  const clearedTimerIds: number[] = [];

  let ioCallback: ((entries: Array<{ isIntersecting: boolean; target: MockElement }>) => void) | null = null;
  let ioDisconnected = false;
  const observedElements = new WeakSet<MockElement>();

  let moCallback: ((records: Array<{ target: MockElement; addedNodes: Array<MockElement | MockTextNode> }>) => void) | null = null;
  let moDisconnected = false;

  class MockIntersectionObserver {
    constructor(cb: (entries: Array<{ isIntersecting: boolean; target: MockElement }>) => void) {
      ioCallback = cb;
    }
    observe(el: MockElement) {
      observedElements.add(el);
    }
    unobserve(el: MockElement) {
      observedElements.delete(el);
    }
    disconnect() {
      ioDisconnected = true;
    }
  }

  class MockMutationObserver {
    constructor(cb: (records: Array<{ target: MockElement; addedNodes: Array<MockElement | MockTextNode> }>) => void) {
      moCallback = cb;
    }
    observe() {
      // no-op
    }
    disconnect() {
      moDisconnected = true;
    }
  }

  const fakeWindow = {
    matchMedia: (query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? Boolean(opts?.reducedMotion) : false,
    }),
    getComputedStyle: () => ({ overflowY: "auto" }),
    IntersectionObserver: MockIntersectionObserver,
    MutationObserver: MockMutationObserver,
    requestAnimationFrame: (cb: () => void) => {
      const id = nextRafId++;
      rafQueue.set(id, cb);
      return id;
    },
    cancelAnimationFrame: (id: number) => {
      canceledRafIds.push(id);
      rafQueue.delete(id);
    },
    setTimeout: (fn: () => void, delay = 0) => {
      const id = nextTimerId++;
      timers.set(id, { fireAt: now + delay, fn });
      return id;
    },
    clearTimeout: (id: number) => {
      clearedTimerIds.push(id);
      timers.delete(id);
    },
  };

  const fakeDocument = {
    querySelector: (selector: string) => (selector === "main" ? main : null),
  };

  const initScrollMorph = loadInitScrollMorph({
    window: fakeWindow,
    document: fakeDocument,
    IntersectionObserver: MockIntersectionObserver,
    MutationObserver: MockMutationObserver,
  });

  return {
    main,
    initScrollMorph,
    emitMutations: (records) => {
      if (!moDisconnected && moCallback) {
        moCallback(records);
      }
    },
    flushRaf: () => {
      const entries = Array.from(rafQueue.entries());
      rafQueue.clear();
      for (const [, cb] of entries) {
        cb();
      }
      return entries.length;
    },
    pendingRafCount: () => rafQueue.size,
    triggerIntersection: (elements, isIntersecting = true) => {
      if (!ioDisconnected && ioCallback) {
        ioCallback(elements.map((target) => ({ isIntersecting, target })));
      }
    },
    advanceTimersBy: (ms) => {
      now += ms;
      for (const [id, entry] of Array.from(timers.entries())) {
        if (entry.fireAt <= now) {
          timers.delete(id);
          entry.fn();
        }
      }
    },
    activeTimerCount: () => timers.size,
    canceledRafIds,
    clearedTimerIds,
    observerDisconnected: () => ioDisconnected,
    mutationDisconnected: () => moDisconnected,
    observedElements,
  };
}

function countReadAfterWriteTransitions(ops: OpKind[]): number {
  let seenWrite = false;
  let readAfterWrite = 0;
  for (const op of ops) {
    if (op === "write") {
      seenWrite = true;
    } else if (op === "read" && seenWrite) {
      readAfterWrite += 1;
    }
  }
  return readAfterWrite;
}

test("batches all 50 card height reads before any DOM writes (and regression check catches interleaving)", () => {
  const harness = createDomHarness();
  const cleanup = harness.initScrollMorph();
  assert.ok(cleanup);

  const ops: OpKind[] = [];
  const container = new MockElement("div", { offsetHeight: 600 });
  const cards: MockElement[] = [];
  for (let i = 0; i < 50; i += 1) {
    const card = new MockElement("div", {
      classes: ["bg-card"],
      offsetHeight: 120,
      onOp: (op) => ops.push(op),
    });
    container.appendChild(card);
    cards.push(card);
  }
  harness.main.appendChild(container);
  harness.emitMutations([{ target: harness.main, addedNodes: [container] }]);

  assert.equal(harness.pendingRafCount(), 1, "should coalesce into a single rAF");
  harness.flushRaf();

  // All 50 cards were tagged and observed.
  for (let i = 0; i < cards.length; i += 1) {
    const card = cards[i]!;
    assert.equal(card.classList.contains("morph-reveal"), true);
    const expectedDelay = Math.min(i, 6) * 60;
    assert.equal(card.dataset.revealDelay, String(expectedDelay));
    assert.equal(card.style.getPropertyValue("--reveal-delay"), `${expectedDelay}ms`);
    assert.equal(harness.observedElements.has(card), true);
  }

  const readCount = ops.filter((op) => op === "read").length;
  const writeCount = ops.filter((op) => op === "write").length;
  assert.equal(readCount, 50, "should read offsetHeight once per card");
  assert.ok(writeCount >= 150, "should perform dataset, style, and class writes");
  assert.equal(
    countReadAfterWriteTransitions(ops),
    0,
    "all reads must complete before any DOM write occurs",
  );

  // Regression check: an interleaved implementation (read then write per card)
  // produces 49 read-after-write transitions and fails the assertion.
  const interleavedOps: OpKind[] = [];
  for (let i = 0; i < 50; i += 1) {
    interleavedOps.push("read", "write", "write", "write");
  }
  assert.equal(countReadAfterWriteTransitions(interleavedOps), 49);
  assert.ok(countReadAfterWriteTransitions(interleavedOps) > 0);

  cleanup();
});

test("releases detached tagged elements and parent containers for GC (WeakSet / WeakMap)", async (t) => {
  const gc = (globalThis as unknown as { gc?: () => void }).gc;
  if (typeof gc !== "function") {
    t.skip("Run with --expose-gc to execute GC lifecycle test");
    return;
  }

  const harness = createDomHarness();
  const cleanup = harness.initScrollMorph();
  assert.ok(cleanup);

  let parentRef: WeakRef<MockElement>;
  let cardRefs: Array<WeakRef<MockElement>> = [];

  (() => {
    const parent = new MockElement("div", { offsetHeight: 400 });
    const cards: MockElement[] = [];
    for (let i = 0; i < 5; i += 1) {
      const card = new MockElement("div", { classes: ["bg-card"], offsetHeight: 120 });
      parent.appendChild(card);
      cards.push(card);
    }
    harness.main.appendChild(parent);
    harness.emitMutations([{ target: harness.main, addedNodes: [parent] }]);
    harness.flushRaf();

    // Reveal and settle so IntersectionObserver unobserves and settle timers complete.
    harness.triggerIntersection(cards, true);
    harness.advanceTimersBy(1500);

    parentRef = new WeakRef(parent);
    cardRefs = cards.map((c) => new WeakRef(c));

    // Simulate route transition removing the container from <main>.
    harness.main.removeChild(parent);
  })();

  for (let i = 0; i < 6; i += 1) {
    gc();
    await new Promise((resolve) => setTimeout(resolve, 10));
  }

  assert.equal(
    parentRef!.deref(),
    undefined,
    "parent container should be garbage-collected (WeakMap must not retain it)",
  );
  for (const ref of cardRefs) {
    assert.equal(
      ref.deref(),
      undefined,
      "tagged element should be garbage-collected (WeakSet must not retain it)",
    );
  }

  cleanup();
});

test("AutomationDebugPanel log row mutations never call main.querySelectorAll or schedule rAF", () => {
  const harness = createDomHarness();
  const debugPanel = new MockElement("div", {
    classes: ["rounded-2xl", "bg-zinc-950"],
    offsetHeight: 420,
  });
  const logList = new MockElement("div", { offsetHeight: 380 });
  debugPanel.appendChild(logList);
  harness.main.appendChild(debugPanel);

  const cleanup = harness.initScrollMorph();
  assert.ok(cleanup);

  // Reset counter after initial mount scan.
  harness.main.querySelectorAllCount = 0;

  // Simulate 5 polling cycles appending log rows and text nodes.
  for (let cycle = 0; cycle < 5; cycle += 1) {
    const row = new MockElement("div", { classes: ["group"], offsetHeight: 28 });
    const inner = new MockElement("div", { offsetHeight: 24 });
    const timestamp = new MockElement("span", { offsetHeight: 16 });
    const badge = new MockElement("span", { offsetHeight: 16 });
    inner.appendChild(timestamp);
    inner.appendChild(badge);
    row.appendChild(inner);
    logList.appendChild(row);

    harness.emitMutations([
      { target: logList, addedNodes: [row, new MockTextNode("event text")] },
    ]);
  }

  assert.equal(
    harness.main.querySelectorAllCount,
    0,
    "main.querySelectorAll must not be called for debug log mutations",
  );
  assert.equal(
    harness.pendingRafCount(),
    0,
    "no rAF should be scheduled for non-revealable log rows or text nodes",
  );

  cleanup();
});

test("tracks settle timers and clears all pending timers and rAF on cleanup", () => {
  const harness = createDomHarness();
  const container = new MockElement("div", { offsetHeight: 400 });
  const card1 = new MockElement("div", { classes: ["bg-card"], offsetHeight: 120 });
  const card2 = new MockElement("div", { classes: ["bg-card"], offsetHeight: 120 });
  container.appendChild(card1);
  container.appendChild(card2);
  harness.main.appendChild(container);

  const cleanup = harness.initScrollMorph();
  assert.ok(cleanup);

  harness.triggerIntersection([card1, card2], true);
  assert.equal(card1.classList.contains("is-revealed"), true);
  assert.equal(card2.classList.contains("is-revealed"), true);
  assert.equal(harness.activeTimerCount(), 2);

  // Advance 800ms: card1 (delay 0) settles, card2 (delay 60) is still pending.
  harness.advanceTimersBy(800);
  assert.equal(card1.classList.contains("is-settled"), true);
  assert.equal(card2.classList.contains("is-settled"), false);
  assert.equal(harness.activeTimerCount(), 1);

  // Queue another mutation so a rAF is pending when cleanup runs.
  const card3 = new MockElement("div", { classes: ["bg-card"], offsetHeight: 120 });
  container.appendChild(card3);
  harness.emitMutations([{ target: container, addedNodes: [card3] }]);
  assert.equal(harness.pendingRafCount(), 1);

  // Unmount cleanup cancels pending rAF, clears remaining settle timer, disconnects observers.
  cleanup();
  assert.equal(harness.pendingRafCount(), 0);
  assert.equal(harness.canceledRafIds.length, 1);
  assert.equal(harness.activeTimerCount(), 0);
  assert.equal(harness.clearedTimerIds.length, 1);
  assert.equal(harness.observerDisconnected(), true);
  assert.equal(harness.mutationDisconnected(), true);

  // Advancing timers further must not settle card2.
  harness.advanceTimersBy(1000);
  assert.equal(card2.classList.contains("is-settled"), false);
});

test("preserves data-no-reveal, outermost-only nesting, 40px threshold, and reduced-motion exit", () => {
  // 1. Exclusions, nesting, and height threshold
  const harness = createDomHarness();

  const section = new MockElement("section", { offsetHeight: 400 });
  const nestedCard = new MockElement("div", { classes: ["bg-card"], offsetHeight: 150 });
  section.appendChild(nestedCard);

  const optedOutWrapper = new MockElement("div", {
    attrs: { "data-no-reveal": "" },
    offsetHeight: 200,
  });
  const optedOutCard = new MockElement("div", { classes: ["bg-card"], offsetHeight: 120 });
  optedOutWrapper.appendChild(optedOutCard);

  const tinyCard = new MockElement("div", { classes: ["bg-card"], offsetHeight: 24 });
  const hiddenCard = new MockElement("div", { classes: ["bg-card"], offsetHeight: 0 });

  harness.main.appendChild(section);
  harness.main.appendChild(optedOutWrapper);
  harness.main.appendChild(tinyCard);
  harness.main.appendChild(hiddenCard);

  const cleanup = harness.initScrollMorph();
  assert.ok(cleanup);

  assert.equal(section.classList.contains("morph-reveal"), true, "outermost section should be tagged");
  assert.equal(nestedCard.classList.contains("morph-reveal"), false, "nested card inside section must not be tagged");
  assert.equal(optedOutCard.classList.contains("morph-reveal"), false, "data-no-reveal descendant must not be tagged");
  assert.equal(tinyCard.classList.contains("morph-reveal"), false, "< 40px block must not be tagged");
  assert.equal(hiddenCard.classList.contains("morph-reveal"), false, "0px block must not be tagged");

  cleanup();

  // 2. prefers-reduced-motion early exit
  const reducedHarness = createDomHarness({ reducedMotion: true });
  const card = new MockElement("div", { classes: ["bg-card"], offsetHeight: 120 });
  reducedHarness.main.appendChild(card);

  const reducedCleanup = reducedHarness.initScrollMorph();
  assert.equal(reducedCleanup, undefined);
  assert.equal(card.classList.contains("morph-reveal"), false);
});

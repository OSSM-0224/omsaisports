"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import {
  registerThemeTransition,
  type StitchTechnique,
  type ThemeTransitionRequest,
} from "./theme";
import {
  Fibers,
  createStitchMode,
  makeNeedle,
  type Direction,
  type EdgeCut,
  type EngineEnv,
  type StitchMode,
  type StitchStyle,
} from "./stitchEngine";

/** The reference uses 2.6 s by default. */
const TRANSITION_SECONDS = 2.6;

type Look = {
  stitch: StitchStyle;
  direction: Direction;
  edge: EdgeCut;
};

/**
 * Each technique carries one of the three real stitch styles so all of them
 * show up: running seams, cross-stitch patches, zigzag zipper tape, running hoop.
 */
const TECHNIQUE_LOOKS: Record<StitchTechnique, Look> = {
  seams: { stitch: "running", direction: "right", edge: "pinked" },
  patchwork: { stitch: "cross", direction: "right", edge: "pinked" },
  zipper: { stitch: "zigzag", direction: "right", edge: "pinked" },
  hoop: { stitch: "running", direction: "right", edge: "pinked" },
};

function readToken(
  styles: CSSStyleDeclaration,
  name: string,
  fallback: string,
) {
  return styles.getPropertyValue(name).trim() || fallback;
}

/**
 * The stitch engine draws its clip shape in viewport coordinates, but the
 * clip is applied to `#root`, whose coordinate system starts at the top of
 * the document. Offset every point by the current scroll so the reveal stays
 * pinned to the viewport even while the user scrolls mid-transition.
 */
function translateClip(clip: string, dx: number, dy: number) {
  if (clip.startsWith("polygon(")) {
    return clip.replace(
      /(-?\d+(?:\.\d+)?)px\s+(-?\d+(?:\.\d+)?)px/g,
      (_match, px: string, py: string) =>
        `${(parseFloat(px) + dx).toFixed(1)}px ${(parseFloat(py) + dy).toFixed(1)}px`,
    );
  }

  const path = clip.match(/^path\('(.+)'\)$/);
  if (path) {
    const moved = path[1].replace(
      /([ML])\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g,
      (_match, command: string, px: string, py: string) =>
        `${command}${parseFloat(px) + dx} ${parseFloat(py) + dy}`,
    );
    return `path('${moved}')`;
  }

  return clip;
}

function syncFormValues(source: HTMLElement, clone: HTMLElement) {
  source.querySelectorAll("input").forEach((node, index) => {
    if (!(node instanceof HTMLInputElement)) return;
    const target = clone.querySelectorAll("input")[index];
    if (!(target instanceof HTMLInputElement)) return;
    if (node.type === "checkbox" || node.type === "radio") {
      if (node.checked) target.setAttribute("checked", "");
      else target.removeAttribute("checked");
    } else {
      target.setAttribute("value", node.value);
    }
  });

  source.querySelectorAll("textarea").forEach((node, index) => {
    if (!(node instanceof HTMLTextAreaElement)) return;
    const target = clone.querySelectorAll("textarea")[index];
    if (target instanceof HTMLTextAreaElement) target.textContent = node.value;
  });

  source.querySelectorAll("select").forEach((node, index) => {
    if (!(node instanceof HTMLSelectElement)) return;
    const target = clone.querySelectorAll("select")[index];
    if (!(target instanceof HTMLSelectElement)) return;
    Array.from(node.options).forEach((option, optionIndex) => {
      const copy = target.options[optionIndex];
      if (!copy) return;
      if (option.selected) copy.setAttribute("selected", "");
      else copy.removeAttribute("selected");
    });
  });
}

/** A cloned <canvas> is blank; paint the live one into a 2D copy. */
function copyCanvases(source: HTMLElement, target: ParentNode) {
  const from = source.querySelectorAll<HTMLCanvasElement>("canvas");
  const to = target.querySelectorAll<HTMLCanvasElement>("canvas");
  from.forEach((src, index) => {
    const dst = to[index];
    if (!dst) return;
    try {
      const targetDoc = (target as Node).ownerDocument ?? (target as Document);
      const copy = targetDoc.createElement("canvas");
      copy.width = src.width;
      copy.height = src.height;
      copy.className = dst.className;
      copy.style.cssText = dst.getAttribute("style") ?? "";
      copy.dataset.stitchCopy = "1";
      const ctx = copy.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(src, 0, 0);
      dst.replaceWith(copy);
    } catch {
      /* the canvas may be tainted or already cleared; leave it blank */
    }
  });
}

/** Inline every same-origin rule; remember cross-origin sheets as links. */
function collectStyles() {
  let css = "";
  const links: string[] = [];

  const serializeRule = (rule: CSSRule, baseHref: string) => {
    // Inlined rules lose their stylesheet's URL (next/font uses ../media/...),
    // so resolve relative url() references against the source sheet first.
    return rule.cssText.replace(
      /url\((['"]?)([^'")]+)\1\)/g,
      (match, quote: string, raw: string) => {
        if (/^(?:data:|https?:|\/\/|\/|#)/i.test(raw)) return match;
        try {
          return `url(${quote}${new URL(raw, baseHref).href}${quote})`;
        } catch {
          return match;
        }
      },
    );
  };

  for (const sheet of Array.from(document.styleSheets)) {
    const baseHref = sheet.href ?? document.baseURI;
    try {
      const rules = sheet.cssRules;
      for (const rule of Array.from(rules)) {
        css += `${serializeRule(rule, baseHref)}\n`;
      }
    } catch {
      const owner = sheet.ownerNode;
      const href =
        owner instanceof HTMLLinkElement
          ? owner.href
          : owner instanceof HTMLStyleElement
            ? null
            : null;
      if (href) links.push(href);
    }
  }

  return { css, links };
}

function buildFrameDocument(
  theme: string,
  clone: HTMLElement,
  css: string,
  links: string[],
) {
  const head = [
    '<meta charset="utf-8">',
    `<base href="${document.baseURI}">`,
    ...links.map((href) => `<link rel="stylesheet" href="${href}">`),
    `<style>${css}</style>`,
    "<style>html{scrollbar-width:none}html::-webkit-scrollbar{display:none}body{margin:0}</style>",
  ].join("");

  const bodyClass = document.body.className
    ? ` class="${document.body.className}"`
    : "";
  const htmlClass = document.documentElement.className
    ? ` class="${document.documentElement.className}"`
    : "";

  return `<!doctype html><html data-theme="${theme}"${htmlClass}><head>${head}</head><body${bodyClass}>${clone.outerHTML}</body></html>`;
}

export default function TopstitchTransition() {
  useEffect(() => {
    let busy = false;
    let cleanupCurrent: (() => void) | null = null;

    const run = (request: ThemeTransitionRequest) => {
      if (busy) return false;

      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (reducedMotion) {
        request.apply();
        return true;
      }

      const root = document.getElementById("root");
      if (!root) {
        request.apply();
        return true;
      }

      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      if (vw < 2 || vh < 2) {
        request.apply();
        return true;
      }

      // `#root` normally starts at the document origin, but measure it once so
      // the viewport-relative clip stays correct on any scrolled page.
      const rootRect = root.getBoundingClientRect();
      const rootDocX = rootRect.left + window.scrollX;
      const rootDocY = rootRect.top + window.scrollY;

      busy = true;

      /*
       * The clone is the OUTGOING theme and stays static on top of the live
       * page. The live page switches to the new theme immediately, then the
       * stitch clip opens over the live page. Because the reveal shows the
       * real page (not a frozen clone), the hero shader, React copy and all
       * CSS tokens change together with the wipe instead of after it.
       */
      const overlay = document.createElement("div");
      overlay.className = "stitch-overlay";
      overlay.dataset.theme = request.from;
      overlay.setAttribute("aria-hidden", "true");
      overlay.setAttribute("inert", "");
      // Fill the live viewport rather than a fixed pixel height: mobile browser
      // chrome changes `innerHeight` while the user scrolls during the switch.
      overlay.style.inset = "0";
      overlay.style.width = "auto";
      overlay.style.height = "auto";
      overlay.style.visibility = "hidden";

      const frame = document.createElement("iframe");
      frame.className = "stitch-frame";
      frame.setAttribute("aria-hidden", "true");
      frame.setAttribute("tabindex", "-1");
      frame.title = "";
      overlay.appendChild(frame);
      document.body.appendChild(overlay);

      const clone = root.cloneNode(true) as HTMLElement;
      clone.removeAttribute("id");
      clone.setAttribute("aria-hidden", "true");
      clone.querySelectorAll("[id]").forEach((node) => {
        node.removeAttribute("id");
      });
      syncFormValues(root, clone);

      const { css, links } = collectStyles();
      frame.srcdoc = buildFrameDocument(request.from, clone, css, links);

      const canvas = document.createElement("canvas");
      canvas.className = "stitch-canvas";
      canvas.setAttribute("aria-hidden", "true");
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      canvas.style.zIndex = "9993";
      document.body.appendChild(canvas);

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        overlay.remove();
        canvas.remove();
        busy = false;
        request.apply();
        return true;
      }

      const look = TECHNIQUE_LOOKS[request.technique];
      const styles = getComputedStyle(overlay);
      const colors = {
        bg: readToken(styles, "--bg", request.fromBg),
        fg: readToken(styles, "--ink", "#f7f1e9"),
        thread: readToken(styles, "--accent", request.accent),
        shadow: readToken(styles, "--shadow", "rgba(0,0,0,0.45)"),
      };

      const settings = {
        mode: request.technique as StitchMode,
        stitch: look.stitch,
        direction: look.direction,
        edge: look.edge,
        duration: TRANSITION_SECONDS,
        thread: colors.thread,
      };

      const env: EngineEnv = {
        vw,
        vh,
        ctx,
        o: settings,
        origin: [request.origin.x, request.origin.y] as [number, number],
        cols: colors,
        F: { fade: 1 },
        fx: new Fibers(),
        sfx: () => {},
        setClip: (value: string) => {
          if (!started || finished) return;
          root.style.clipPath = translateClip(
            value,
            window.scrollX - rootDocX,
            window.scrollY - rootDocY,
          );
        },
        needle: null as unknown as EngineEnv["needle"],
      };
      env.needle = makeNeedle(env);

      const mode = createStitchMode(settings.mode, env);
      let timeline: gsap.core.Timeline | null = null;
      let finishCall: gsap.core.Tween | null = null;
      let finished = false;
      let started = false;
      let revealing = false;
      let copyWatch = 0;
      let paintCount = 0;
      let finishGuard = 0;
      let revealPoll = 0;
      let revealFallback = 0;

      const syncFrame = () => {
        const win = frame.contentWindow;
        if (!win) return;
        if (Math.abs(win.scrollY - window.scrollY) > 1) {
          win.scrollTo(0, window.scrollY);
        }
      };

      const cleanup = () => {
        gsap.ticker.remove(frameStep);
        window.clearInterval(copyWatch);
        window.clearInterval(revealPoll);
        window.clearTimeout(revealFallback);
        window.clearTimeout(finishGuard);
        finishCall?.kill();
        finishCall = null;
        timeline?.kill();
        timeline = null;
        root.style.clipPath = "";
        root.style.position = "";
        root.style.zIndex = "";
        root.style.willChange = "";
        overlay.remove();
        canvas.remove();
        if (cleanupCurrent === cleanup) cleanupCurrent = null;
        busy = false;
      };

      const finish = () => {
        if (finished) return;
        finished = true;
        // The live page is already on the new theme; unclipping it above the
        // old clone makes the final frame land with no late colour snap.
        cleanup();
      };

      const frameStep = (time: number, deltaTime: number) => {
        const dt = Math.min(
          Math.max((deltaTime || 16.7) / 1000, 0.001),
          0.033,
        );
        syncFrame();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, vw, vh);
        mode.render(dt, time);
        env.fx.step(dt);
        env.fx.draw(ctx, colors.thread, colors.fg, env.F.fade);
      };

      const start = () => {
        if (started || finished) return;
        started = true;
        syncFrame();
        timeline?.play();
        // Hard stop at the reference duration; a few decorative tweens can
        // spill past the cloth fade, and the theme should flip on time.
        finishCall = gsap.delayedCall(TRANSITION_SECONDS, finish);
        // Safety net: if the GSAP ticker is throttled (tab switch, low power),
        // never leave the old clone or the clip path behind.
        window.clearTimeout(finishGuard);
        finishGuard = window.setTimeout(finish, (TRANSITION_SECONDS + 1) * 1000);
      };

      const beginReveal = () => {
        if (started || finished || revealing) return;
        revealing = true;

        // The old-theme clone now covers the viewport, so the live page can
        // switch theme without flashing. Lift the live page above the clone
        // and clip it open from nothing.
        window.clearInterval(copyWatch);
        overlay.style.visibility = "visible";
        root.style.position = "relative";
        root.style.zIndex = "9992";
        root.style.willChange = "clip-path";
        root.style.clipPath = "polygon(0 0,0 0,0 0)";

        request.apply();

        // Stitch thread/pigment follow the incoming theme.
        const target = getComputedStyle(document.documentElement);
        colors.bg = readToken(target, "--bg", colors.bg);
        colors.fg = readToken(target, "--ink", colors.fg);
        colors.thread = readToken(target, "--accent", colors.thread);
        colors.shadow = readToken(target, "--shadow", colors.shadow);

        // Give React + the hero shader a couple of frames to paint the new
        // theme underneath the clone before the first stitch opens.
        requestAnimationFrame(() =>
          requestAnimationFrame(() => requestAnimationFrame(start)),
        );
      };

      /**
       * The iframe starts as a blank document; its `load` event waits for every
       * image, which can be later than the switch itself. Poll until the parsed
       * clone has its DOM and canvases, then snapshot the live WebGL frames.
       */
      let canvasesPainted = false;
      const paintCanvases = () => {
        if (canvasesPainted) return true;
        const doc = frame.contentDocument;
        if (!doc || !doc.querySelector("canvas")) return false;
        copyCanvases(root, doc);
        canvasesPainted = true;
        return true;
      };

      /** True once the outgoing-theme clone has parsed and can be painted. */
      const cloneReady = () => {
        const doc = frame.contentDocument;
        if (!doc) return false;
        if (doc.documentElement.dataset.theme !== request.from) return false;
        if (!doc.body || !doc.body.firstElementChild) return false;
        if (root.querySelector("canvas") && !paintCanvases()) return false;
        return true;
      };

      const tryReveal = () => {
        if (started || finished) {
          window.clearInterval(revealPoll);
          return;
        }
        if (!cloneReady()) return;
        window.clearInterval(revealPoll);
        window.clearTimeout(revealFallback);
        // Two frames so the parsed clone has actually painted before the live
        // page flips theme underneath it.
        requestAnimationFrame(() => requestAnimationFrame(beginReveal));
      };

      copyWatch = window.setInterval(() => {
        if (started || finished) {
          window.clearInterval(copyWatch);
          return;
        }
        if (!paintCanvases()) return;
        paintCount += 1;
        if (paintCount >= 3) window.clearInterval(copyWatch);
      }, 120);

      const onFrameLoad = () => {
        if (finished) return;
        try {
          const doc = frame.contentDocument;
          const win = frame.contentWindow;
          if (doc) {
            doc.documentElement.dataset.theme = request.from;
            if (doc.body) doc.body.style.margin = "0";
            win?.scrollTo(0, window.scrollY);
          }
        } catch {
          /* keep the stitched background if the frame cannot be read */
        }
        syncFrame();
        if (!started) paintCanvases();
        beginReveal();
      };

      frame.addEventListener("load", onFrameLoad, { once: true });
      // Wait for the outgoing clone to exist before covering the live page.
      // Revealing too early shows a blank overlay while React flips theme,
      // which reads as a full-page re-render.
      revealPoll = window.setInterval(tryReveal, 40);
      revealFallback = window.setTimeout(() => {
        window.clearInterval(revealPoll);
        requestAnimationFrame(() => requestAnimationFrame(beginReveal));
      }, 700);

      frameStep(gsap.ticker.time, 16.7);
      gsap.ticker.add(frameStep);

      const drawFor = Math.max(0.8, TRANSITION_SECONDS - 0.4);
      timeline = gsap.timeline({ paused: true, onComplete: finish });
      mode.build(timeline, drawFor);
      timeline.to(
        env.F,
        { fade: 0, duration: 0.4, ease: "power1.in" },
        drawFor,
      );

      cleanupCurrent = cleanup;
      // Independent of the GSAP clock: never leave the overlay or clip behind.
      window.clearTimeout(finishGuard);
      finishGuard = window.setTimeout(finish, (TRANSITION_SECONDS + 3) * 1000);
      return true;
    };

    const unregister = registerThemeTransition(run);

    return () => {
      unregister();
      cleanupCurrent?.();
    };
  }, []);

  return null;
}

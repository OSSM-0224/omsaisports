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
  const from = source.querySelectorAll("canvas");
  const to = target.querySelectorAll("canvas");
  from.forEach((src, index) => {
    const dst = to[index];
    if (
      !(src instanceof HTMLCanvasElement) ||
      !(dst instanceof HTMLCanvasElement)
    ) {
      return;
    }
    try {
      const copy = document.createElement("canvas");
      copy.width = src.width;
      copy.height = src.height;
      copy.className = dst.className;
      copy.style.cssText = dst.style.cssText;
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

  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      for (const rule of Array.from(rules)) css += `${rule.cssText}\n`;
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

  return `<!doctype html><html data-theme="${theme}"><head>${head}</head><body${bodyClass}>${clone.outerHTML}</body></html>`;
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

      busy = true;

      /* New-theme layer: an isolated document so both themes style cleanly. */
      const overlay = document.createElement("div");
      overlay.className = "stitch-overlay";
      overlay.dataset.theme = request.to;
      overlay.setAttribute("aria-hidden", "true");
      overlay.setAttribute("inert", "");
      overlay.style.width = `${vw}px`;
      overlay.style.height = `${vh}px`;
      overlay.style.clipPath = "polygon(0 0,0 0,0 0)";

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
      frame.srcdoc = buildFrameDocument(request.to, clone, css, links);

      const canvas = document.createElement("canvas");
      canvas.className = "stitch-canvas";
      canvas.setAttribute("aria-hidden", "true");
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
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
          overlay.style.clipPath = value;
        },
        needle: null as unknown as EngineEnv["needle"],
      };
      env.needle = makeNeedle(env);

      const mode = createStitchMode(settings.mode, env);
      let timeline: gsap.core.Timeline | null = null;
      let finishCall: gsap.core.Tween | null = null;
      let finished = false;
      let started = false;

      const syncFrame = () => {
        const win = frame.contentWindow;
        if (!win) return;
        if (Math.abs(win.scrollY - window.scrollY) > 1) {
          win.scrollTo(0, window.scrollY);
        }
      };

      const cleanup = () => {
        gsap.ticker.remove(frameStep);
        finishCall?.kill();
        finishCall = null;
        timeline?.kill();
        timeline = null;
        overlay.remove();
        canvas.remove();
        if (cleanupCurrent === cleanup) cleanupCurrent = null;
        busy = false;
      };

      const finish = () => {
        if (finished) return;
        finished = true;
        request.apply();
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
      };

      /**
       * The iframe can take a while to fire `load` (web fonts hold it up), so
       * play the reference's 2.6 s right away and only use `load` to paint the
       * cloned canvases into the fresh document.
       */
      const onFrameLoad = () => {
        try {
          const doc = frame.contentDocument;
          const win = frame.contentWindow;
          if (doc) {
            doc.documentElement.dataset.theme = request.to;
            if (doc.body) doc.body.style.margin = "0";
            win?.scrollTo(0, window.scrollY);
            copyCanvases(root, doc);
          }
        } catch {
          /* keep the stitched background if the frame cannot be read */
        }
        syncFrame();
        start();
      };

      frame.addEventListener("load", onFrameLoad, { once: true });
      requestAnimationFrame(() => requestAnimationFrame(start));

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

/* ══════════════════════════════════════════════════════════════
   TOPSTITCH ENGINE
   Faithful port of the four reference techniques:
   seams · patchwork · zipper · hoop.

   The engine only draws. TopstitchTransition owns the overlay,
   the clone of the page and the GSAP timeline.
   ══════════════════════════════════════════════════════════════ */

import { gsap } from "gsap";

export type StitchMode = "seams" | "patchwork" | "zipper" | "hoop";
export type StitchStyle = "running" | "cross" | "zigzag";
export type Direction = "right" | "left" | "down" | "up";
export type EdgeCut = "pinked" | "scalloped" | "straight";

export type StitchSettings = {
  mode: StitchMode;
  direction: Direction;
  stitch: StitchStyle;
  edge: EdgeCut;
  duration: number;
  thread?: string;
};

export type StitchColors = {
  bg: string;
  fg: string;
  thread: string;
  shadow: string;
};

export type NeedleGeom = {
  dip: number;
  tip: [number, number];
  tail: [number, number];
  eye: [number, number];
  spool: [number, number];
};

export type Needle = {
  update: (g: NeedleGeom, dt: number, tm: number) => void;
  draw: (g: NeedleGeom) => void;
};

export type EngineEnv = {
  vw: number;
  vh: number;
  ctx: CanvasRenderingContext2D;
  o: StitchSettings;
  origin: [number, number] | null;
  cols: StitchColors;
  F: { fade: number };
  fx: Fibers;
  sfx: (name: string) => void;
  setClip: (value: string) => void;
  needle: Needle;
};

export type StitchModeInstance = {
  count: number;
  render: (dt: number, tm: number) => void;
  build: (tl: gsap.core.Timeline, duration: number) => void;
};

const TAU = Math.PI * 2;
const SPACING = 22;

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---------- a small verlet rope: the needle's thread ---------- */
class Rope {
  n: number;
  seg: number;
  p: { x: number; y: number; ox: number; oy: number }[];

  constructor(n: number, seg: number) {
    this.n = n;
    this.seg = seg;
    this.p = [];
    for (let i = 0; i < n; i++) this.p.push({ x: 0, y: 0, ox: 0, oy: 0 });
  }

  reset(x0: number, y0: number, x1: number, y1: number) {
    for (let i = 0; i < this.n; i++) {
      const t = i / (this.n - 1);
      const q = this.p[i];
      q.x = q.ox = lerp(x0, x1, t);
      q.y = q.oy = lerp(y0, y1, t);
    }
  }

  step(
    dt: number,
    head: [number, number] | null,
    tail: [number, number] | null,
    gx: number,
    gy: number,
    damp: number,
    iters: number,
  ) {
    const p = this.p;
    const n = this.n;

    for (let i = 0; i < n; i++) {
      const q = p[i];
      const vx = (q.x - q.ox) * damp;
      const vy = (q.y - q.oy) * damp;
      q.ox = q.x;
      q.oy = q.y;
      q.x += vx + gx * dt * dt;
      q.y += vy + gy * dt * dt;
    }

    if (head) {
      p[0].x = head[0];
      p[0].y = head[1];
    }
    if (tail) {
      p[n - 1].x = tail[0];
      p[n - 1].y = tail[1];
    }

    for (let it = 0; it < iters; it++) {
      for (let i = 0; i < n - 1; i++) {
        const a = p[i];
        const b = p[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.0001;
        const corr = (d - this.seg) / d;
        const wa = i === 0 && head ? 0 : 1;
        const wb = i + 1 === n - 1 && tail ? 0 : 1;
        const tot = wa + wb;
        if (!tot) continue;
        a.x += (dx * corr * wa) / tot;
        a.y += (dy * corr * wa) / tot;
        b.x -= (dx * corr * wb) / tot;
        b.y -= (dy * corr * wb) / tot;
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    const p = this.p;
    const n = this.n;
    ctx.beginPath();
    ctx.moveTo(p[0].x, p[0].y);
    for (let i = 1; i < n - 1; i++) {
      ctx.quadraticCurveTo(
        p[i].x,
        p[i].y,
        (p[i].x + p[i + 1].x) / 2,
        (p[i].y + p[i + 1].y) / 2,
      );
    }
    ctx.lineTo(p[n - 1].x, p[n - 1].y);
    ctx.stroke();
  }
}

/* ---------- loose fibers that fly off the seam ---------- */
type Fiber = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  len: number;
  ang: number;
  spin: number;
  c: number;
};

export class Fibers {
  l: Fiber[] = [];

  emit(
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    len: number,
  ) {
    if (this.l.length > 150) return;
    this.l.push({
      x,
      y,
      vx,
      vy,
      life,
      max: life,
      len,
      ang: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 9,
      c: Math.random() < 0.6 ? 0 : 1,
    });
  }

  burst(x: number, y: number, n: number, sp: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const s = sp * (0.4 + Math.random());
      this.emit(
        x,
        y,
        Math.cos(a) * s,
        Math.sin(a) * s,
        0.4 + Math.random() * 0.6,
        4 + Math.random() * 8,
      );
    }
  }

  step(dt: number) {
    const drag = Math.pow(0.12, dt);
    for (let i = this.l.length - 1; i >= 0; i--) {
      const q = this.l[i];
      q.life -= dt;
      if (q.life <= 0) {
        this.l.splice(i, 1);
        continue;
      }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= drag;
      q.vy *= drag;
      q.ang += q.spin * dt;
    }
  }

  draw(
    ctx: CanvasRenderingContext2D,
    cA: string,
    cB: string,
    alpha: number,
  ) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < this.l.length; i++) {
      const q = this.l[i];
      const c = (Math.cos(q.ang) * q.len) / 2;
      const s = (Math.sin(q.ang) * q.len) / 2;
      ctx.globalAlpha = clamp((q.life / q.max) * 1.3, 0, 1) * 0.85 * alpha;
      ctx.strokeStyle = q.c ? cB : cA;
      ctx.beginPath();
      ctx.moveTo(q.x - c, q.y - s);
      ctx.lineTo(q.x + c, q.y + s);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/* ---------- shared drawing helpers ---------- */
export function stitchSeg(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  style: StitchStyle,
  frac: number,
) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const L = Math.hypot(dx, dy);
  if (L < 1 || frac <= 0) return;
  const ux = dx / L;
  const uy = dy / L;
  const nx = -uy;
  const ny = ux;
  const len = L * Math.min(frac, 1);

  if (style === "zigzag") {
    const n = Math.floor(len / 7);
    for (let i = 0; i <= n; i++) {
      const p = i * 7;
      const s = i % 2 ? 4 : -4;
      const x = x0 + ux * p + nx * s;
      const y = y0 + uy * p + ny * s;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  } else if (style === "cross") {
    for (let p = 5; p < len; p += 14) {
      const cx = x0 + ux * p;
      const cy = y0 + uy * p;
      const ax = (ux + nx) * 3.6;
      const ay = (uy + ny) * 3.6;
      const bx = (ux - nx) * 3.6;
      const by = (uy - ny) * 3.6;
      ctx.moveTo(cx - ax, cy - ay);
      ctx.lineTo(cx + ax, cy + ay);
      ctx.moveTo(cx - bx, cy - by);
      ctx.lineTo(cx + bx, cy + by);
    }
  } else {
    for (let p = 0; p < len; p += 14) {
      const e = Math.min(p + 8, len);
      ctx.moveTo(x0 + ux * p, y0 + uy * p);
      ctx.lineTo(x0 + ux * e, y0 + uy * e);
    }
  }
}

export type Dir = {
  U: number;
  V: number;
  du: [number, number];
  pv: [number, number];
  P: (u: number, v: number) => [number, number];
  UV: (x: number, y: number) => [number, number];
};

export function makeDir(dir: Direction, vw: number, vh: number): Dir {
  const horizontal = dir === "right" || dir === "left";
  const vectors: Record<Direction, [number, number]> = {
    right: [1, 0],
    left: [-1, 0],
    down: [0, 1],
    up: [0, -1],
  };
  const du = vectors[dir] || [1, 0];

  return {
    U: horizontal ? vw : vh,
    V: horizontal ? vh : vw,
    du,
    pv: [-du[1], du[0]],
    P: (u: number, v: number): [number, number] => {
      switch (dir) {
        case "right":
          return [u, v];
        case "left":
          return [vw - u, v];
        case "down":
          return [v, u];
        default:
          return [v, vh - u];
      }
    },
    UV: (x: number, y: number): [number, number] => {
      switch (dir) {
        case "right":
          return [x, y];
        case "left":
          return [vw - x, y];
        case "down":
          return [y, x];
        default:
          return [vh - y, x];
      }
    },
  };
}

/* the needle with its swinging thread */
export function makeNeedle(E: EngineEnv): Needle {
  const rope = new Rope(18, 15);
  let anchor: [number, number] | null = null;
  let acc = 0;

  return {
    update(g: NeedleGeom, dt: number, tm: number) {
      if (!anchor) {
        anchor = [g.spool[0], g.spool[1]];
        rope.reset(g.eye[0], g.eye[1], anchor[0], anchor[1]);
      }

      const kf = 1 - Math.exp(-dt * 5.5);
      anchor[0] += (g.spool[0] - anchor[0]) * kf;
      anchor[1] += (g.spool[1] - anchor[1]) * kf;

      const want =
        (Math.hypot(anchor[0] - g.eye[0], anchor[1] - g.eye[1]) * 1.18) /
        (rope.n - 1);
      rope.seg += (want - rope.seg) * 0.12;

      acc += dt;
      let n = 0;
      while (acc >= 1 / 60 && n < 4) {
        rope.step(
          1 / 60,
          g.eye,
          anchor,
          60 * Math.sin(tm * 2.3),
          60 * Math.cos(tm * 1.7),
          0.985,
          6,
        );
        acc -= 1 / 60;
        n++;
      }
      if (n === 4) acc = 0;
    },

    draw(g: NeedleGeom) {
      const ctx = E.ctx;
      ctx.save();
      ctx.globalAlpha = E.F.fade;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      ctx.save();
      ctx.translate(1.5, 2.5);
      ctx.strokeStyle = "rgba(0,0,0,.25)";
      ctx.lineWidth = 2.4;
      rope.draw(ctx);
      ctx.restore();

      ctx.strokeStyle = E.cols.thread;
      ctx.lineWidth = 2.2;
      rope.draw(ctx);

      const gr = ctx.createLinearGradient(
        g.tip[0],
        g.tip[1],
        g.tail[0],
        g.tail[1],
      );
      gr.addColorStop(0, "#f1f4f8");
      gr.addColorStop(1, "#7b879a");

      ctx.strokeStyle = "rgba(0,0,0,.28)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(g.tip[0] + 3, g.tip[1] + 5);
      ctx.lineTo(g.tail[0] + 3, g.tail[1] + 5);
      ctx.stroke();

      ctx.strokeStyle = gr;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(g.tip[0], g.tip[1]);
      ctx.lineTo(g.tail[0], g.tail[1]);
      ctx.stroke();

      ctx.fillStyle = "#1f2838";
      ctx.beginPath();
      ctx.arc(g.eye[0], g.eye[1], 1.6, 0, TAU);
      ctx.fill();
      ctx.restore();
    },
  };
}

/* =====================================================================
   TRANSITION MODES. Each takes the shared environment E and returns
   { count, render(dt, tm), build(tl, budget) }.
   ===================================================================== */

/* seams: a needle sews seams, each new panel is pulled up to the last one */
function modeSeams(E: EngineEnv): StitchModeInstance {
  const { vw, vh, ctx, o, cols: c } = E;
  const D = makeDir(o.direction, vw, vh);
  const { U, V, P } = D;
  const du = D.du;
  const N = Math.max(
    3,
    Math.min(8, Math.round(U / (du[0] ? 210 : 230))),
  );
  const M = Math.floor(V / SPACING);
  const STEP = o.edge === "scalloped" ? 6 : 11;

  const edgeOffset = (i: number, v: number) => {
    if (o.edge === "straight") return 0;
    if (o.edge === "pinked") return i % 2 ? 7 : -7;
    const w = 28;
    const m = (((v % w) + w) % w) / w;
    return Math.sin(m * Math.PI) * 9 - 4;
  };

  type Seam = { u: number; t: number; pulse: number };
  const S = {
    B: -80,
    bow: 0,
    bowV: 0,
    energy: 0,
    seams: [] as Seam[],
  };
  for (let k = 0; k < N; k++) {
    S.seams.push({ u: (U * (k + 1)) / N, t: 0, pulse: 0 });
  }

  let prevB = S.B;
  let spawnAcc = 0;
  let wasDip = false;

  const needleV = (k: number, t: number) =>
    k % 2 === 0 ? lerp(-30, V + 30, t) : lerp(V + 30, -30, t);

  function edgePoints(tm: number): [number, number][] {
    const pts: [number, number][] = [];
    let i = 0;
    const rip = S.energy * 6;
    for (let v = -STEP; v <= V + STEP; v += STEP, i++) {
      const s = Math.sin(Math.PI * clamp(v / V, 0, 1));
      pts.push(
        P(
          S.B +
            S.bow * s +
            rip * Math.sin(v * 0.02 - tm * 11) +
            edgeOffset(i, v),
          v,
        ),
      );
    }
    return pts;
  }

  function trace(pts: [number, number][]) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i) ctx.lineTo(pts[i][0], pts[i][1]);
      else ctx.moveTo(pts[i][0], pts[i][1]);
    }
  }

  function seamPath(k: number, sm: Seam, tm: number) {
    const dirV = k % 2 === 0 ? 1 : -1;
    const nv = needleV(k, sm.t);
    const base = sm.u - 12;
    const rp = (v: number) =>
      sm.pulse > 0.01 ? sm.pulse * 3.5 * Math.sin(v * 0.045 - tm * 14) : 0;

    ctx.beginPath();

    if (o.stitch === "zigzag") {
      for (let i = 1; i <= M; i++) {
        const va = (i - 1) * SPACING + SPACING / 2;
        const vb = i * SPACING + SPACING / 2;
        const pa = P(base + rp(va) + ((i - 1) % 2 ? 9 : -9), va);
        const pb = P(base + rp(vb) + (i % 2 ? 9 : -9), vb);
        let from: [number, number];
        let to: [number, number];
        let g: number;
        if (dirV > 0) {
          g = clamp((nv - va) / SPACING, 0, 1);
          from = pa;
          to = pb;
        } else {
          g = clamp((vb - nv) / SPACING, 0, 1);
          from = pb;
          to = pa;
        }
        if (g <= 0) continue;
        ctx.moveTo(from[0], from[1]);
        ctx.lineTo(
          from[0] + (to[0] - from[0]) * g,
          from[1] + (to[1] - from[1]) * g,
        );
      }
      return;
    }

    for (let i = 0; i <= M; i++) {
      const vc = i * SPACING + SPACING / 2;
      if (o.stitch === "running") {
        const vs = vc - 7 * dirV;
        const u0 = base + rp(vs);
        const g = clamp((dirV * (nv - vs)) / 14, 0, 1);
        if (g <= 0) continue;
        const a = P(u0, vs);
        const b = P(u0, vs + 14 * dirV * g);
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
      } else {
        const vx = vc - 6 * dirV;
        const ux = base + rp(vx);
        const g = clamp((dirV * (nv - vx)) / 12, 0, 1);
        if (g <= 0) continue;
        const a = P(ux - 6, vx);
        const b = P(ux - 6 + 12 * g, vx + 12 * dirV * g);
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        const a2 = P(ux + 6, vx);
        const b2 = P(ux + 6 - 12 * g, vx + 12 * dirV * g);
        ctx.moveTo(a2[0], a2[1]);
        ctx.lineTo(b2[0], b2[1]);
      }
    }
  }

  function needleGeom(k: number, sm: Seam): NeedleGeom {
    const dirV = k % 2 === 0 ? 1 : -1;
    const nv = needleV(k, sm.t);
    const u0 = sm.u - 12;
    const dp = ((dirV > 0 ? nv + 30 : V + 30 - nv) / SPACING) % 1;
    const dip = dp > 0.64 ? Math.sin(((dp - 0.64) / 0.36) * Math.PI) : 0;
    const tailU = 24 + 5 * Math.sin(dp * Math.PI * 2);
    const tailV = -dirV * 58;
    const L = Math.hypot(tailU, tailV);
    const ax = tailU / L;
    const av = tailV / L;
    const retract = dip * 20;

    return {
      dip,
      tip: P(u0 + ax * retract, nv + av * retract),
      tail: P(u0 + tailU, nv + tailV),
      eye: P(u0 + tailU - ax * 7, nv + tailV - av * 7),
      spool: P(u0 + 150, nv - dirV * 170),
    };
  }

  return {
    count: N * (M + 1),
    render(dt: number, tm: number) {
      const vel = (S.B - prevB) / dt;
      prevB = S.B;

      const target = clamp(vel * 0.03, -52, 52);
      S.bowV += (200 * (target - S.bow) - 15 * S.bowV) * dt;
      S.bow += S.bowV * dt;
      S.energy +=
        (clamp(Math.abs(vel) / 1400, 0, 1) - S.energy) *
        (1 - Math.exp(-dt * 10));

      const pts = edgePoints(tm);
      const c1 = P(-200, V + STEP);
      const c2 = P(-200, -STEP);
      const poly = pts.map(
        (q) => `${q[0].toFixed(1)}px ${q[1].toFixed(1)}px`,
      );
      poly.push(`${c1[0]}px ${c1[1]}px`, `${c2[0]}px ${c2[1]}px`);
      E.setClip(`polygon(${poly.join(",")})`);

      const offs = [3, 7, 12, 18];
      const wid = [6, 10, 16, 24];
      const alp = [0.5, 0.38, 0.26, 0.15];

      ctx.save();
      ctx.lineJoin = "round";
      ctx.strokeStyle = c.shadow;
      for (let j = 0; j < 4; j++) {
        ctx.save();
        ctx.globalAlpha = alp[j];
        ctx.translate(du[0] * offs[j], du[1] * offs[j]);
        trace(pts);
        ctx.lineWidth = wid[j];
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      ctx.save();
      ctx.lineJoin = "round";
      trace(pts);
      ctx.strokeStyle = c.bg;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.translate(-du[0] * 6, -du[1] * 6);
      trace(pts);
      ctx.strokeStyle = `rgba(255,255,255,${(
        0.14 +
        0.3 * S.energy
      ).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = E.F.fade;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let k = 0; k < S.seams.length; k++) {
        const sm = S.seams[k];
        if (sm.t <= 0) continue;
        const w = 3.2 + sm.pulse * 1.3;
        seamPath(k, sm, tm);
        ctx.save();
        ctx.translate(1.5, 2);
        ctx.strokeStyle = "rgba(0,0,0,.28)";
        ctx.lineWidth = w + 0.6;
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = c.thread;
        ctx.lineWidth = w;
        ctx.stroke();
      }
      ctx.restore();

      let active = -1;
      if (S.seams[0].t > 0) {
        for (let m = 0; m < N; m++) {
          if (S.seams[m].t < 1) {
            active = m;
            break;
          }
        }
      }
      if (active >= 0) {
        const g = needleGeom(active, S.seams[active]);
        E.needle.update(g, dt, tm);
        E.needle.draw(g);
        const dipNow = g.dip > 0.5;
        if (dipNow && !wasDip) E.sfx("tick");
        wasDip = dipNow;
      }

      spawnAcc += S.energy * dt * 100;
      while (spawnAcc >= 1) {
        spawnAcc -= 1;
        const v = Math.random() * V;
        const s = Math.sin(Math.PI * clamp(v / V, 0, 1));
        const xy = P(S.B + S.bow * s + 4, v);
        const sp = 70 + Math.random() * 230 * S.energy;
        const side = (Math.random() - 0.5) * 140;
        E.fx.emit(
          xy[0],
          xy[1],
          du[0] * sp + D.pv[0] * side,
          du[1] * sp + D.pv[1] * side,
          0.45 + Math.random() * 0.75,
          4 + Math.random() * 8,
        );
      }
    },
    build(tl: gsap.core.Timeline, Dm: number) {
      const Pd = Dm / (N + 0.85);
      S.seams.forEach((sm, k) => {
        const last = k === N - 1;
        tl.to(sm, { t: 1, duration: Pd, ease: "sine.inOut" }, k * Pd);
        const start = last ? N * Pd - 0.15 * Pd : k * Pd + 0.62 * Pd;
        tl.to(
          S,
          {
            B: last ? U + 90 : sm.u,
            duration: last ? Pd : 0.9 * Pd,
            ease: last ? "power2.in" : "power3.out",
            onStart: last
              ? () => {
                  E.sfx("rip");
                }
              : undefined,
            onComplete: last
              ? undefined
              : () => {
                  E.sfx("thud");
                },
          },
          start,
        );
        tl.fromTo(
          sm,
          { pulse: 1 },
          {
            pulse: 0,
            duration: 1.2,
            ease: "power2.out",
            immediateRender: false,
          },
          start + 0.5 * Pd,
        );
      });
    },
  };
}

/* patchwork: square patches pop in outward from the origin, each stitched */
function modePatch(E: EngineEnv): StitchModeInstance {
  const { vw, vh, ctx, o, cols: c } = E;
  const cols = clamp(Math.round(vw / 150), 4, 9);
  const rows = clamp(Math.round(vh / 150), 3, 7);
  const cw = vw / cols;
  const ch = vh / rows;
  const org = E.origin || [vw / 2, vh / 2];

  type Patch = {
    cx: number;
    cy: number;
    d: number;
    t: number;
    rot: number;
    hw: number;
    hh: number;
  };

  const patches: Patch[] = [];
  let dmax = 1;

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const cx = (i + 0.5) * cw;
      const cy = (j + 0.5) * ch;
      const d = Math.hypot(cx - org[0], cy - org[1]);
      dmax = Math.max(dmax, d);
      patches.push({
        cx,
        cy,
        d,
        t: 0,
        rot: (Math.random() - 0.5) * 0.16,
        hw: cw / 2 + 3,
        hh: ch / 2 + 3,
      });
    }
  }
  patches.sort((a, b) => a.d - b.d);

  function corners(p: Patch, inset: number): [number, number][] {
    const a = p.rot * (1 - clamp(p.t, 0, 1));
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const hw = Math.max(0, p.hw * p.t - inset);
    const hh = Math.max(0, p.hh * p.t - inset);
    return (
      [
        [-hw, -hh],
        [hw, -hh],
        [hw, hh],
        [-hw, hh],
      ] as [number, number][]
    ).map((q) => [
      p.cx + q[0] * ca - q[1] * sa,
      p.cy + q[0] * sa + q[1] * ca,
    ]);
  }

  const perim = Math.floor((2 * (cw + ch) - 64) / 14);

  return {
    count:
      cols *
      rows *
      Math.max(1, perim) *
      (o.stitch === "zigzag" ? 2 : 1),
    render(_dt: number, _tm: number) {
      let d = "";
      for (let n = 0; n < patches.length; n++) {
        const p = patches[n];
        if (p.t < 0.01) continue;
        const q = corners(p, 0);
        d +=
          "M" +
          q.map((z) => `${z[0].toFixed(1)} ${z[1].toFixed(1)}`).join("L") +
          "Z";
      }
      E.setClip(d ? `path('${d}')` : "polygon(0 0,0 0,0 0)");

      ctx.save();
      ctx.lineJoin = "round";

      for (let n = 0; n < patches.length; n++) {
        const pt = patches[n];
        if (pt.t < 0.02) continue;
        const cs = corners(pt, 0);
        ctx.beginPath();
        ctx.moveTo(cs[0][0], cs[0][1]);
        for (let e = 1; e < 4; e++) ctx.lineTo(cs[e][0], cs[e][1]);
        ctx.closePath();
        ctx.save();
        ctx.translate(2, 3);
        ctx.globalAlpha = 0.34 * E.F.fade;
        ctx.strokeStyle = c.shadow;
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.restore();
        ctx.globalAlpha = E.F.fade;
        ctx.strokeStyle = c.bg;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      ctx.lineCap = "round";
      ctx.strokeStyle = c.thread;
      ctx.lineWidth = 2.6;
      ctx.beginPath();

      for (let n = 0; n < patches.length; n++) {
        const pp = patches[n];
        const frac = clamp((pp.t - 0.2) / 0.7, 0, 1);
        if (frac <= 0) continue;
        const ic = corners(pp, 9);
        for (let e = 0; e < 4; e++) {
          const f = clamp(frac * 4 - e, 0, 1);
          const a = ic[e];
          const b = ic[(e + 1) % 4];
          stitchSeg(ctx, a[0], a[1], b[0], b[1], o.stitch, f);
        }
      }

      ctx.globalAlpha = E.F.fade;
      ctx.stroke();
      ctx.restore();
    },
    build(tl: gsap.core.Timeline, Dm: number) {
      const stagger = Dm * 0.58;
      const dur = Dm * 0.34;
      patches.forEach((p) => {
        const start = (p.d / dmax) * stagger + Math.random() * 0.04 * Dm;
        tl.to(
          p,
          {
            t: 1,
            duration: dur,
            ease: "back.out(1.6)",
            onStart: () => {
              E.sfx("pop");
              E.fx.burst(p.cx, p.cy, 4, 170);
            },
          },
          start,
        );
      });
    },
  };
}

/* zipper: a slider pulls up the old page, a wedge of new cloth opens behind */
function modeZipper(E: EngineEnv): StitchModeInstance {
  const { vw, vh, ctx, o, cols: c } = E;
  const D = makeDir(o.direction, vw, vh);
  const { U, V, P } = D;
  const org: [number, number] = E.origin
    ? D.UV(E.origin[0], E.origin[1])
    : [U / 2, V / 2];

  const v0 = clamp(org[1], V * 0.25, V * 0.75);
  const maxV = Math.max(v0, V - v0);
  const k = 1.15;
  const Zend = U + maxV / k + 50;
  const pitch = 13;

  const S = { Z: -60, appear: 0, tab: 0, tabV: 0, energy: 0 };
  let prevZ = S.Z;
  let lastTooth = -1;
  const maxLen = Math.hypot(vw, vh) * 1.2 + 200;

  function unit(a: [number, number], b: [number, number]): [number, number] {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    return [dx / l, dy / l];
  }

  function zipEase(p: number) {
    const b =
      p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    return clamp(
      b + 0.011 * Math.sin(p * 64) * Math.sin(p * Math.PI),
      0,
      1,
    );
  }

  return {
    count: 2 * Math.floor(Math.min(Zend * 1.5, maxLen) / 14),
    render(dt: number, _tm: number) {
      const Z = S.Z;
      const a = P(Z, v0);
      const A = P(-90, v0 - (Z + 90) * k);
      const B = P(-90, v0 + (Z + 90) * k);
      E.setClip(
        `polygon(${a[0].toFixed(1)}px ${a[1].toFixed(1)}px,${A[0].toFixed(
          1,
        )}px ${A[1].toFixed(1)}px,${B[0].toFixed(1)}px ${B[1].toFixed(1)}px)`,
      );

      const vel = (Z - prevZ) / dt;
      prevZ = Z;
      S.tabV +=
        (160 * (clamp(vel * 0.0009, -1.1, 1.1) - S.tab) - 9 * S.tabV) * dt;
      S.tab += S.tabV * dt;
      S.energy +=
        (clamp(Math.abs(vel) / 1800, 0, 1) - S.energy) *
        (1 - Math.exp(-dt * 10));

      const tooth = Math.floor(Z / pitch);
      if (tooth !== lastTooth && Z > 0 && Z < U) {
        E.sfx("zip");
        lastTooth = tooth;
      }

      const alpha = S.appear * E.F.fade;
      if (alpha <= 0.01) return;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      /* closed zip ahead of the slider */
      const uStart = Math.max(Z, -20);
      const pa = P(uStart, v0);
      const pb = P(U + 20, v0);
      if (uStart < U + 20) {
        ctx.strokeStyle = c.thread;
        ctx.lineWidth = 32;
        ctx.lineCap = "butt";
        ctx.beginPath();
        ctx.moveTo(pa[0], pa[1]);
        ctx.lineTo(pb[0], pb[1]);
        ctx.stroke();

        ctx.lineCap = "round";
        ctx.strokeStyle = c.bg;
        ctx.lineWidth = 2;
        [-11, 11].forEach((off) => {
          const q0 = P(uStart, v0 + off);
          const q1 = P(U + 20, v0 + off);
          ctx.beginPath();
          stitchSeg(ctx, q0[0], q0[1], q1[0], q1[1], o.stitch, 1);
          ctx.stroke();
        });

        const teeth: [[number, number], [number, number]][] = [];
        for (
          let s = Math.ceil(uStart / pitch) * pitch, i = 0;
          s < U + 20;
          s += pitch, i++
        ) {
          const side = i % 2 ? 1 : -1;
          teeth.push([P(s, v0), P(s, v0 + side * 9)]);
        }

        const passes: [number, number, string][] = [
          [2, 3, "rgba(0,0,0,.35)"],
          [0, 0, "#e8ecf2"],
        ];
        passes.forEach((pass) => {
          ctx.strokeStyle = pass[2];
          ctx.lineWidth = 5;
          ctx.beginPath();
          teeth.forEach((t) => {
            ctx.moveTo(t[0][0] + pass[0], t[0][1] + pass[1]);
            ctx.lineTo(t[1][0] + pass[0], t[1][1] + pass[1]);
          });
          ctx.stroke();
        });
      }

      /* the two open sides: tape, stitching and teeth */
      const eA = unit(a, A);
      const eB = unit(a, B);
      const bis: [number, number] = [eA[0] + eB[0], eA[1] + eB[1]];
      const lenA = Math.min(
        Math.hypot(A[0] - a[0], A[1] - a[1]),
        maxLen,
      );
      const lenB = Math.min(
        Math.hypot(B[0] - a[0], B[1] - a[1]),
        maxLen,
      );

      const sides: { e: [number, number]; len: number; phase: number }[] = [
        { e: eA, len: lenA, phase: 0 },
        { e: eB, len: lenB, phase: 6.5 },
      ];

      sides.forEach(({ e, len, phase }) => {
        let nrm: [number, number] = [-e[1], e[0]];
        if (nrm[0] * bis[0] + nrm[1] * bis[1] > 0) {
          nrm = [-nrm[0], -nrm[1]];
        }
        const t0: [number, number] = [
          a[0] + nrm[0] * 12,
          a[1] + nrm[1] * 12,
        ];
        const t1: [number, number] = [
          a[0] + e[0] * len + nrm[0] * 12,
          a[1] + e[1] * len + nrm[1] * 12,
        ];

        ctx.strokeStyle = c.thread;
        ctx.lineWidth = 24;
        ctx.lineCap = "butt";
        ctx.beginPath();
        ctx.moveTo(t0[0], t0[1]);
        ctx.lineTo(t1[0], t1[1]);
        ctx.stroke();

        ctx.lineCap = "round";
        ctx.strokeStyle = c.bg;
        ctx.lineWidth = 2;
        ctx.beginPath();
        stitchSeg(
          ctx,
          t0[0] + nrm[0] * 5,
          t0[1] + nrm[1] * 5,
          t1[0] + nrm[0] * 5,
          t1[1] + nrm[1] * 5,
          o.stitch,
          1,
        );
        ctx.stroke();

        const tt: [number, number, number, number][] = [];
        for (let q = 14 + phase; q < len; q += pitch) {
          const px = a[0] + e[0] * q;
          const py = a[1] + e[1] * q;
          tt.push([
            px + nrm[0] * 3,
            py + nrm[1] * 3,
            px - nrm[0] * 8,
            py - nrm[1] * 8,
          ]);
        }

        const passes: [number, number, string][] = [
          [2, 3, "rgba(0,0,0,.35)"],
          [0, 0, "#e8ecf2"],
        ];
        passes.forEach((pass) => {
          ctx.strokeStyle = pass[2];
          ctx.lineWidth = 5;
          ctx.beginPath();
          tt.forEach((t) => {
            ctx.moveTo(t[0] + pass[0], t[1] + pass[1]);
            ctx.lineTo(t[2] + pass[0], t[3] + pass[1]);
          });
          ctx.stroke();
        });
      });

      /* the slider and its swinging pull tab */
      const f = D.du;
      const l = D.pv;
      const poly: [number, number][] = (
        [
          [16, -7],
          [16, 7],
          [-22, 18],
          [-22, -18],
        ] as [number, number][]
      ).map((q) => [
        a[0] + f[0] * q[0] + l[0] * q[1],
        a[1] + f[1] * q[0] + l[1] * q[1],
      ]);

      ctx.save();
      ctx.translate(4, 6);
      ctx.fillStyle = "rgba(0,0,0,.3)";
      ctx.beginPath();
      poly.forEach((q, n) => {
        if (n) ctx.lineTo(q[0], q[1]);
        else ctx.moveTo(q[0], q[1]);
      });
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const gr = ctx.createLinearGradient(
        a[0] - f[0] * 22,
        a[1] - f[1] * 22,
        a[0] + f[0] * 16,
        a[1] + f[1] * 16,
      );
      gr.addColorStop(0, "#e6ebf2");
      gr.addColorStop(1, "#98a4b6");

      ctx.fillStyle = gr;
      ctx.strokeStyle = "#5b677a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      poly.forEach((q, n) => {
        if (n) ctx.lineTo(q[0], q[1]);
        else ctx.moveTo(q[0], q[1]);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const pv: [number, number] = [
        a[0] - f[0] * 4,
        a[1] - f[1] * 4,
      ];
      const ang = S.tab;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const bx = -f[0];
      const by = -f[1];
      const td: [number, number] = [
        bx * ca - by * sa,
        bx * sa + by * ca,
      ];

      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(0,0,0,.28)";
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(pv[0] + 3, pv[1] + 5);
      ctx.lineTo(pv[0] + td[0] * 40 + 3, pv[1] + td[1] * 40 + 5);
      ctx.stroke();

      ctx.strokeStyle = "#aab4c4";
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(pv[0], pv[1]);
      ctx.lineTo(pv[0] + td[0] * 40, pv[1] + td[1] * 40);
      ctx.stroke();

      ctx.strokeStyle = "#e7ecf3";
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(pv[0], pv[1]);
      ctx.lineTo(pv[0] + td[0] * 40, pv[1] + td[1] * 40);
      ctx.stroke();

      ctx.strokeStyle = "#5b677a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pv[0] + td[0] * 14, pv[1] + td[1] * 14);
      ctx.lineTo(pv[0] + td[0] * 30, pv[1] + td[1] * 30);
      ctx.stroke();

      ctx.fillStyle = "#5b677a";
      ctx.beginPath();
      ctx.arc(pv[0], pv[1], 3.5, 0, TAU);
      ctx.fill();
      ctx.restore();

      if (S.energy > 0.05 && Math.random() < S.energy * 0.9) {
        const ang2 = Math.random() * TAU;
        const sp = 60 + Math.random() * 160 * S.energy;
        E.fx.emit(
          a[0],
          a[1],
          Math.cos(ang2) * sp,
          Math.sin(ang2) * sp,
          0.4 + Math.random() * 0.5,
          4 + Math.random() * 7,
        );
      }
    },
    build(tl: gsap.core.Timeline, Dm: number) {
      tl.to(S, { appear: 1, duration: 0.22, ease: "power1.out" }, 0);
      tl.to(
        S,
        {
          Z: Zend,
          duration: Math.max(0.5, Dm - 0.12),
          ease: zipEase,
        },
        0.12,
      );
    },
  };
}

/* hoop: an embroidery hoop stretches out from the origin, wobbling */
function modeHoop(E: EngineEnv): StitchModeInstance {
  const { vw, vh, ctx, o, cols: c } = E;
  const org = E.origin || [vw / 2, vh / 2];
  const Rmax =
    Math.max(
      Math.hypot(org[0], org[1]),
      Math.hypot(vw - org[0], org[1]),
      Math.hypot(org[0], vh - org[1]),
      Math.hypot(vw - org[0], vh - org[1]),
    ) *
      1.12 +
    70;

  const S = { R: 0, wob: 0.3 };
  let prevR = 0;
  let lastBucket = 0;
  let wasDip = false;

  const nRays = clamp(Math.round(Rmax / 14), 40, 72);
  const rays: { a: number; r0: number; k: number }[] = [];
  for (let i = 0; i < nRays; i++) {
    rays.push({
      a: (i / nRays) * TAU + (Math.random() - 0.5) * 0.05,
      r0: 10 + Math.random() * 60,
      k: Math.random() < 0.4 ? 1 : 0.55 + Math.random() * 0.45,
    });
  }

  const bands: [number, number, number][] = [
    [0, 0.34, 0.28],
    [0.34, 0.68, 0.55],
    [0.68, 1, 0.95],
  ];

  function ringPts(r: number, tm: number): [number, number][] {
    const n = clamp(Math.round(r / 6), 48, 140);
    const pts: [number, number][] = [];
    for (let q = 0; q < n; q++) {
      const th = (q / n) * TAU;
      const w =
        1 +
        S.wob *
          (0.035 * Math.sin(3 * th + tm * 3.1) +
            0.022 * Math.sin(5 * th - tm * 4.3) +
            0.012 * Math.sin(9 * th + tm * 6));
      pts.push([
        org[0] + Math.cos(th) * r * w,
        org[1] + Math.sin(th) * r * w,
      ]);
    }
    return pts;
  }

  function tracePoly(pts: [number, number][]) {
    ctx.beginPath();
    for (let q = 0; q < pts.length; q++) {
      if (q) ctx.lineTo(pts[q][0], pts[q][1]);
      else ctx.moveTo(pts[q][0], pts[q][1]);
    }
    ctx.closePath();
  }

  return {
    count:
      Math.round(((nRays * Rmax * 0.65) / 14) * (o.stitch === "zigzag" ? 2 : 1)),
    render(dt: number, tm: number) {
      const R = S.R;
      const vel = (R - prevR) / dt;
      prevR = R;

      S.wob +=
        (0.3 + clamp(Math.abs(vel) / 1500, 0, 1) * 0.9 - S.wob) *
        (1 - Math.exp(-dt * 8));

      if (R < 3) {
        E.setClip("polygon(0 0,0 0,0 0)");
        return;
      }

      const ring = ringPts(R, tm);
      E.setClip(
        `polygon(${ring
          .map((q) => `${q[0].toFixed(1)}px ${q[1].toFixed(1)}px`)
          .join(",")})`,
      );

      const bucket = Math.floor(R / 160);
      if (bucket !== lastBucket) {
        lastBucket = bucket;
        E.sfx("thud");
      }

      /* satin rays */
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = c.thread;
      ctx.lineWidth = 2.4;
      bands.forEach((bd) => {
        ctx.beginPath();
        rays.forEach((ry) => {
          const r1 = Math.max(ry.r0 + 6, (R - 14) * ry.k);
          if (r1 <= ry.r0 + 4) return;
          const s0 = ry.r0 + (r1 - ry.r0) * bd[0];
          const s1 = ry.r0 + (r1 - ry.r0) * bd[1];
          const cs = Math.cos(ry.a);
          const sn = Math.sin(ry.a);
          stitchSeg(
            ctx,
            org[0] + cs * s0,
            org[1] + sn * s0,
            org[0] + cs * s1,
            org[1] + sn * s1,
            o.stitch,
            1,
          );
        });
        ctx.globalAlpha = bd[2] * E.F.fade;
        ctx.stroke();
      });

      /* marching satin border just inside the ring */
      ctx.globalAlpha = E.F.fade;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -tm * 40;
      tracePoly(ringPts(R - 20, tm));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      /* the hoop itself */
      ctx.save();
      ctx.lineJoin = "round";
      tracePoly(ring);
      ctx.save();
      ctx.translate(0, 5);
      ctx.strokeStyle = c.shadow;
      ctx.globalAlpha = 0.12;
      ctx.lineWidth = 34;
      ctx.stroke();
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 22;
      ctx.stroke();
      ctx.restore();

      let wood: string | CanvasGradient = "#c79a5b";
      if (ctx.createConicGradient) {
        wood = ctx.createConicGradient(tm * 0.5, org[0], org[1]);
        wood.addColorStop(0, "#d8ab6a");
        wood.addColorStop(0.25, "#b8884a");
        wood.addColorStop(0.5, "#e0b878");
        wood.addColorStop(0.75, "#b0803f");
        wood.addColorStop(1, "#d8ab6a");
      }
      ctx.strokeStyle = wood;
      ctx.lineWidth = 16;
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.3)";
      ctx.lineWidth = 2;
      tracePoly(ringPts(R - 5, tm));
      ctx.stroke();
      ctx.strokeStyle = "rgba(60,35,10,.55)";
      ctx.lineWidth = 1.5;
      tracePoly(ringPts(R + 8, tm));
      ctx.stroke();
      ctx.restore();

      /* screw clasp on the outer ring */
      const th0 = -0.8;
      const cx0 = org[0] + Math.cos(th0) * (R + 4);
      const cy0 = org[1] + Math.sin(th0) * (R + 4);
      ctx.save();
      ctx.translate(cx0, cy0);
      ctx.rotate(th0);
      ctx.fillStyle = "#9a7440";
      ctx.strokeStyle = "#5e4020";
      ctx.lineWidth = 2;
      ctx.fillRect(-2, -13, 16, 26);
      ctx.strokeRect(-2, -13, 16, 26);
      ctx.fillStyle = "#b8bcc4";
      ctx.strokeStyle = "#6a7080";
      ctx.beginPath();
      ctx.arc(22, 0, 9, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.translate(22, 0);
      ctx.rotate(R * 0.03);
      ctx.strokeStyle = "#4a5060";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(6, 0);
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      /* a needle orbits the ring and sews it */
      if (R > 70) {
        const th = tm * 6.2;
        const rn = R - 22;
        const cth = Math.cos(th);
        const sth = Math.sin(th);
        const dip = Math.max(0, Math.sin(tm * 34));
        const tip: [number, number] = [
          org[0] + cth * (rn - dip * 14),
          org[1] + sth * (rn - dip * 14),
        ];
        const tdx = -Math.cos(th + 0.55);
        const tdy = -Math.sin(th + 0.55);
        const tail: [number, number] = [
          tip[0] + tdx * 56,
          tip[1] + tdy * 56,
        ];
        const g: NeedleGeom = {
          dip,
          tip,
          tail,
          eye: [tail[0] - tdx * 7, tail[1] - tdy * 7],
          spool: [
            org[0] + Math.cos(th - 1.3) * rn * 0.45,
            org[1] + Math.sin(th - 1.3) * rn * 0.45,
          ],
        };
        E.needle.update(g, dt, tm);
        E.needle.draw(g);
        const dn = dip > 0.9;
        if (dn && !wasDip) E.sfx("tick");
        wasDip = dn;
      }

      if (E.F.fade > 0.5 && Math.abs(vel) > 200 && Math.random() < 0.7) {
        const fa = Math.random() * TAU;
        const sp = 50 + Math.random() * 150;
        E.fx.emit(
          org[0] + Math.cos(fa) * R,
          org[1] + Math.sin(fa) * R,
          Math.cos(fa) * sp,
          Math.sin(fa) * sp,
          0.4 + Math.random() * 0.5,
          4 + Math.random() * 7,
        );
      }
    },
    build(tl: gsap.core.Timeline, Dm: number) {
      tl.to(S, { R: Rmax, duration: Dm, ease: "power2.inOut" }, 0);
    },
  };
}

export function createStitchMode(
  mode: StitchMode,
  E: EngineEnv,
): StitchModeInstance {
  switch (mode) {
    case "patchwork":
      return modePatch(E);
    case "zipper":
      return modeZipper(E);
    case "hoop":
      return modeHoop(E);
    case "seams":
    default:
      return modeSeams(E);
  }
}

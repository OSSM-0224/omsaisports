Topstitch

Cloth · **0** stitches sewn

Theme transition · built on GSAP core

# Sew the next theme on.

Switching cloth works like tailoring. Pick a technique, and the new theme is sewn, patched, zipped or hooped over the old one.

T switch 1–5 technique R showreel M sound Double-click the cloth to start from that spot

Stitch sampler · used by every technique

Workbench

## Pick a technique, a thread and a pace

Every setting shapes the next switch. The showreel runs all four techniques back to back.

Direction · not used

Edge cut · not used

Total time

2.6 s

Thread

Under the needle

## Four techniques, one timeline each

1. Seams

   ### Sew and pull

   A needle lays stitches every 22 px. Each panel is eased in with **power3.out** while the needle sews the next seam, so it never stops.

   `needle · spring edge`
2. Patchwork

   ### Pop and stitch

   Every patch is its own tween, staggered by distance from where you clicked, with a **back.out** pop and a stitched border.

   `clip-path: path() union`
3. Zipper

   ### Tug and open

   A slider rides a jittery tug ease. A triangular clip opens behind it, lined with interlocking teeth on stitched tape.

   `swinging pull tab`
4. Hoop

   ### Stretch and burst

   The hoop radius tweens out from your click, wobbling with speed. Stitched rays burst from the centre and a needle orbits the ring.

   `wood ring · satin rays`

Drop-in

## Call it from anywhere

The whole effect is one function, **stitchTheme()**, in this page's script. The snippet on the right follows your settings.

- GSAP 3, core only. No plugins.
- Color tokens on **.skin-light** and **.skin-dark**, with --bg, --fg, --thread and --shadow.
- One wrapper element with id **app** around the page.

```

```

Topstitch · four techniques, five thread colors, one function · GSAP 3.12 core, no plugins
# Pinquote's own look: "Editorial"

Chosen by the owner on 2026-12-08. Each product now has its own design. This one replaces the shared "new direction" recipe for Pinquote. The words, names and numbers in the mockups are sample content.

- `pinquote-site-own.html`: the website
- `pinquote-app-own-light.html` and `-dark.html`: the app

Each has a `.png` beside it. Open the `.html` files to see the motion.

## The idea

Evidence, set like a magazine. A deep plum page with a serif voice, so the customers' words read as quotes worth printing.

## Website

- **Ground:** plum black (`#0d0912`), with soft violet and pink glows in the corners.
- **Type:**
  - Instrument Serif for the headline (about 92/88 px), the section titles, the big numbers and the quotes.
  - Inter for everything else.
- **Hero:** left-aligned, with text on the left. On the right:
  - A gradient card (`#4c1d95`, `#6d28d9`, `#4f46e5`, with a pink glow) holding a big serif number ("7 of 12") and a mosaic of small squares whose brightness shimmers slowly.
  - A glass quote card overlapping it, with a large serif quote mark.
- **Buttons:**
  - Primary: a violet-to-indigo gradient pill with a glow.
  - Secondary: a translucent pill.
- **A row of three big serif numbers**, between thin rules.
- **The app** sits in a soft frame with a violet glow beneath it.
- **A quote wall:** two columns of quote cards (serif text, the customer and the plan, a Verified pill), lifting on hover.
- **The last call:** a big serif line.

## App

- **Canvas:** lavender white (`#f7f4fc`). In dark, plum black. Violet and pink glows sit in opposite corners.
- **Sidebar:** frosted glass, 24 px radius.
- **Serif:** the page title and the big numbers are in Instrument Serif.
- **Cards:** 24 px radius, with violet-tinted shadows. They lift on hover.
- **Hero card:** the violet-to-indigo gradient with a pink glow, and a small checker mosaic in one corner.
- **Shape:** buttons, the search field and pills are rounded.

## Rules that do not change

- **Contrast:** text meets WCAG AA. White on the gradient is measured at its lightest point.
- **Motion:** all motion (the mosaic shimmer, the floating cards, the load sequence) stops under `prefers-reduced-motion`.
- **Numbers:** every number comes from code. The bars show the score that ranks them (PQ-07).
- **Fonts:** load them through `next/font/google`, so they are served from our own domain.

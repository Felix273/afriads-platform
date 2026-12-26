# AfriAds design

The idea is **follow the money**. One drawing carries it: bands as wide as the money on the left, and as wide as the sales on the right. It opens the homepage and it is a real part of the overview. Everything around it stays quiet.

## From the brand guide
- Colours. Use the role names in `src/app/globals.css`. About 60% white and Cloud Grey, 25% navy, 10% teal, 5% lime. Flat, no gradients.
- Teal with navy text for the main button. Lime once in each view: the cheapest sale.
- 8px corners on buttons, 12px on cards, square photos. Photo edges are cut at 58 degrees, the angle of the logo.
- Photos show real people at work. Use them unfiltered, and never suggest the people in them endorse AfriAds.
- The logo files, Figtree, sentence case, plain words.
- Chart order: Teal Deep, Navy, Lime Deep, then Steel. In dark mode: Teal, White, Lime, Steel.

Two things differ from the guide, version 1.1. Headlines are Medium, not SemiBold, and larger with tighter spacing. Controls are 44 to 52px high, so they are easy to tap.

## Rules
- Large type and empty space do the work. Separate things with a thin line before reaching for a box.
- The public site is always light. The app has light and dark.
- One moving thing on the homepage: the bands pour in once. Nothing moves if the person asked for less motion.

## Create an ad
- One question on each step. The preview beside it changes as people type.
- Previews are neutral drawings, without platform logos, until each connection is live and we have permission.
- The total cost is always in view before anyone can go on, split by platform.

## Charts
- `money-flow.tsx` is our own drawing, because the width changes meaning on the way. Teal is always the cheapest campaign. Unknown sales end in a dotted line, never in zero. Its words are real text.
- The other charts are drawn with [bklit](https://bklit.com) (`@bklit/ui`, a beta, so the version is pinned). They are hidden from screen readers and have no keyboard control, so each one must have its values as real text or a table beside it.

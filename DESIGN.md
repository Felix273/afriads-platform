# AfriAds design

The structure is inspired by the Wise template on [getdesign.md](https://getdesign.md). The colours, logo, typeface and wording come from the AfriAds brand guide and always win.

## From the brand guide, unchanged
- Colours. Use the role names in `src/app/globals.css`. About 60% white and Cloud Grey, 25% navy, 10% teal, 5% lime. Flat, no gradients.
- Teal with navy text for the main button. Lime once in each view, as the highlight.
- The logo files, the 30 degree slants, Figtree, sentence case, plain words.
- Chart order: Teal Deep, Navy, Lime Deep, then Steel. In dark mode: Teal, White, Lime, Steel.

## From the template
| | Value |
|---|---|
| Headlines | Figtree 900, line height 0.88 to 1, tight spacing |
| Main figures | Figtree 800 to 900 |
| Buttons | Full pills, at least 44px high |
| Cards | 24px corners (32px for large panels), no border, no shadow |
| Fields | 48px high, 12px corners |
| Depth | White cards on Cloud Grey. The change of surface does the work. |
| Hero | Headline beside one card people can use: the cost calculator |

These four differ from the brand guide, version 1.1: headline weight (SemiBold there), button shape (8px corners), card corners (12px) and control height (40px).

## Charts
Drawn with [bklit](https://bklit.com) (`@bklit/ui`, a beta, so the version is pinned). Colours reach it through the CSS variables in `globals.css`. bklit charts are hidden from screen readers and have no keyboard control, so every chart must have its values as real text or a table beside it.

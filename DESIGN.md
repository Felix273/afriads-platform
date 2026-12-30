# AfriAds design

The website and the app have one job each. **The website** shows people, the product and clear promises. It has no figures, not even sample ones, because a new company has none of its own yet. **The app** shows results on a billboard over Nairobi, where the ad itself is the chart.

## Website
- The homepage opens on Nairobi, with the words "Get seen." standing behind the nearer towers. `nairobi-front.webp` is the same photo with everything behind the words cut away, so replace both together. Three dots open short notes that float beside them, and an open note never covers another dot. Further down, photos are cut at 58 degrees, the angle of the logo.
- Headlines say what the customer gets, in a few words. Every claim must be true. Posting is not open yet, and the page says so.
- Platform names are text, never logos, until we have permission.
- No client logos, numbers or quotes until they are real.

## Pricing
- Three plans at most, with the full price in shillings. The suggested plan is navy. Never write "most popular" until it is true.
- Prices are the one kind of figure the website shows, because they are ours. They live in `src/lib/plans.ts`.
- Ad money and our price are always shown apart. Both use strips of the same value, and lime is only our price.
- What is still being built says "Soon".

## From the brand guide
- Colours. Use the role names in `src/app/globals.css`. About 60% white and Cloud Grey, 25% navy, 10% teal, 5% lime. Flat, no gradients, except the teal glow in the website footer and the shading that keeps text readable on photos. That glow ripples slowly. It is the only thing that keeps moving, the bright part stays below the text, and it stops for people who ask for less motion.
- Teal with navy text for the main button. Lime once in each view: the cheapest sale.
- 8px corners on buttons, 12px on cards, square photos. Photo edges are cut at 58 degrees, the angle of the logo.
- Photos show real people at work. Use them unfiltered, and never suggest the people in them endorse AfriAds.
- The logo files, Figtree, sentence case, plain words.
- Chart order: Teal Deep, Navy, Lime Deep, then Steel. In dark mode: Teal, White, Lime, Steel.

Two things differ from the guide, version 1.1. Headlines are Medium, not SemiBold, and larger with tighter spacing. Controls are 44 to 52px high, so they are easy to tap.

## Rules
- Large type and empty space do the work. Separate things with a thin line before reaching for a box.
- The public site is always light. The app has light and dark.
- At the top of the homepage the words rise once and the dots pulse three times. Nothing moves if the person asked for less motion.

## Overview
- The ad's picture is cut into strips, one for each day, and each strip is lit as high as that day's result. Long periods use weeks, then four weeks. The strips turn when another ad is chosen, and stay still for people who ask for less motion.
- An ad without a picture gets a poster with its name, in a light brand colour so the lit part stands out. People can add a picture. It stays in their browser.
- A strip nobody has sales for is dark and reads "Not available", never zero. A file without daily rows lights the whole picture and says how to get days.
- The road to a sale goes from money to clicks to sales. What we do not know stays dotted.
- The billboard is a way to show results. Never suggest that AfriAds sells billboards.
- The pictures in `public/ads` belong to the made-up results only.

## Reports
- A report compares the ads. Each ad has a billboard, lit by what the same amount of money brought in. The cheapest is fully lit and the others are measured against it.
- An ad without recorded sales has a dashed, empty board and a link to add them, never a zero.
- With more than four ads, the billboards show the four cheapest and the table has them all.
- A best day of the week is only named from two weeks up, and never from sales people typed in.
- The PDF looks like the screen. `street-image.ts` draws its picture, so change it together with `street.tsx`.

## Campaigns
- The top names the one thing worth doing now: add missing sales, or do more of the cheapest ad.
- Each ad is a small billboard, lit by its own sales over time. Ads are compared by the figures below, not by the light.
- An ad without recorded sales stays dark, says "Unknown", and has the button to add them on its face.
- Sales typed in are one total, so they light the whole picture and never show a best day.

## Add results
- The empty billboard is where the file goes. The whole page takes a dropped file.
- After choosing a file, people see their own ads and total first. Matching columns stays closed unless the file cannot be used.
- Always say what adding a file replaces, and what stays.

## Create an ad
- One question on each step. The preview beside it changes as people type.
- Previews are neutral drawings, without platform logos, until each connection is live and we have permission.
- People type one total. It is shared evenly until they change a platform, and the others always adjust to fit it.
- Each platform says "Opens soon" until its connection is live. Then that becomes its real state, such as "Connect" or "Connected".
- When an ad shows is a short choice, never a grid of hours.

## Charts
- `billboard.tsx` and `sale-road.tsx` are our own drawings. The billboard works with a pointer, a finger and the arrow keys, and its values are also in a table.
- Every chart has its values as real text or a table beside it.

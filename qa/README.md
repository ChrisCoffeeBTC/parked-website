# Website checks

The site serves static files from the repository root. There is no frontend build step. The Cloudflare configuration excludes this folder from the site. Run the commands from the website root.

## Local review

1. Start the site with `npx wrangler@4 dev --local`. Check the homepage and `/simulator` on the displayed local URL.
2. For the optional browser checks, install Playwright in a Python environment with `python -m pip install playwright`, followed by `python -m playwright install chromium`. Run `python qa/check.py` in a second terminal. Set `PARKED_TEST_URL` for a port other than 8787 or `CHROMIUM_PATH` for a system Chromium. Tests run locally with simulated product links.
3. Check the native iPhone video controls in Safari, the App Store destination, keyboard navigation and scorecard readability. The 28-second trailer uses the viewport orientation at launch. The 10-second Go Live film is vertical. Neither movie should load before the viewer requests it.
4. Check the current public iOS release before changing any preview wording. Screens and films use sample players and scores. Go Live lets friends follow score updates and discuss individual holes. The feature does not broadcast video or GPS coordinates.
5. Run `npx wrangler@4 deploy --dry-run`. Keep the existing production deployment process. Check both routes, the App Store link and both films on the final domain after deployment.

## Gear and fulfillment

The five designs are concepts. The site does not collect payment details, shipping addresses or orders. Keep all product URLs empty until the corresponding item is approved.

| Key in `assets/gear.js` | Design | Sample check |
|---|---|---|
| `summit` | Electric lime disc, alpine stamp | Dark ink contrast and mountain detail |
| `pines` | Forest green disc, basket stamp | Confirm real metallic foil or revise the preview |
| `eagle` | Blaze orange disc, eagle stamp | Wing detail and rim clearance |
| `jersey` | Fairway jersey | Trim, fabric, print placement and size range |
| `tee` | Natural basket tee | Left chest position and print after washing |

1. Choose hosted checkout and direct fulfillment for each product. Confirm the apparel catalog with the clothing provider. Check disc suppliers separately for one-unit production, automated order routing and tracked direct shipping. Confirm the mold, weight range, plastic, print process, stock substitutions and whether the color can be guaranteed.
2. Obtain the supplier templates and prepare production artwork. The website mockups are visual references. Review samples, price including shipping, lead times, refunds, misprints and returns. Test a whole order from checkout to delivery without manual forwarding. Replace the mockups and descriptions with approved product images and specifications before sale.
3. Keep checkout and order management at the provider. Add only the exact verified checkout hostname to `hosts` if using a different domain. Set the matching HTTPS product page in `productURLs`. Each disc can have its own product link. A blank link keeps that design unavailable. A verified product path is required, and the homepage switches out of preview mode when the first valid link is present.
4. Before opening the store, test each variation on a phone and desktop. Verify the selected design, size, price and shipping details at checkout. Update the browser checks for the expected live inventory. Clear the URLs to restore preview mode.

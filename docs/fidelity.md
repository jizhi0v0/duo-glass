# P11 · Settings motion and materials

Use the [General reference](updater.md#p3--window-reference) and the
signed DuoUpdater 0.5.50 (182) recording on macOS 27.2. Use English,
a 680 × 492 window, blue accent, 2× scale, 100% zoom and the same grid
behind the surface. Compare both appearances. Align the first visible
change before comparing motion. The capture intervals vary, so the
times below describe a fit to samples, not display-frame precision.

## Check for updates

1. Open the six-row menu with **Every 6 hours** checked. Each row is
   24 points tall. Move to **Every 30 minutes** and verify that the check
   stays on the fifth row while the blue highlight moves.
2. Return to the checked row and choose it. The native capture shows
   the highlight disappearing for one sample, returning at the next
   sample about 40 ms later, then fading with the glass. In 0.3.0 the
   highlight disappeared immediately for the entire fade.
3. The candidate restores the highlight after 40 ms and starts the
   180 ms fade at 90 ms. The list is already inert and hidden from
   accessibility APIs. The trigger keeps focus. Reselecting the value
   never calls `onChange`. A different choice or Escape takes the direct
   dismissal path. Reopen during confirmation and check the new selection.

Sample the second row away from the highlight. In the reference, the
darkest light-mode text pixels and brightest dark-mode text pixels
were approximately RGB (39, 38, 38) and (227, 226, 226). The candidate
uses those colors with a lighter white tint and a darker neutral tint
in the corresponding appearances. The change is confined to listboxes
at standard contrast. Compare the edge and shadow against the same
backdrop. Browser blur and glyph rasterization still vary.

## Setapp help

Scroll to the last group and open the information button for background
updates. The English help body measures 348 × 118 points, plus the
pointer. Its tip stays anchored to the button while the text expands.
Check the width relative to its final width at these approximate times.

| Time into expansion | Reference width |
| --- | --- |
| 55 ms | 50% |
| 150 ms | 92% |
| 240 ms | 101–102% |
| 335 ms | About 101% |
| 470 ms | Settled |

The 0.3.0 transition was already complete at 240 ms. The revised curve
applies to help only. Interactive popovers keep their shorter transition.
Close the help halfway, reopen it, then press Escape. Check that the
checkbox, form height, scroll position and keyboard focus stay put.

## Regression checks

Run `npm run test:browser` with `BROWSER=chrome`, `webkit` and `firefox`.
The tests seek the browser's actual animations to sample intermediate
colors, opacity and bounds. Check a real pointer and keyboard in Safari
as well. With reduced motion, dismissal is immediate. With reduced
transparency or increased contrast, verify the solid surface. Use a
visible browser for glass comparisons when headless captures omit blur.
Keep native recordings and local browser evidence out of the package.

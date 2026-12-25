# Responsive checklist

## Checked automatically

`npm run test:browser -- responsive admin` opens the built site in Chrome or Edge.

| Range | Window sizes of the public site |
| --- | --- |
| 320 to 374 | 320 × 568, 360 × 740 |
| 375 to 430 | 390 × 844, 430 × 932 |
| 431 to 599 | 480 × 854, 599 × 900 |
| 600 to 767 | 667 × 375 (landscape phone), 700 × 900 |
| 768 to 1023 | 768 × 1024, 844 × 390 (landscape phone), 900 × 700, 999 × 700 |
| 1024 to 1279 | 1024 × 768, 1180 × 820 |
| 1280 to 1535 | 1280 × 720, 1440 × 900 |
| 1536 to 1919 | 1536 × 864 |
| 1920 and wider | 1920 × 1080, 2560 × 1440 |

Each size is checked with ordinary, very long and nearly empty content, and with
the menu at the top, bottom, left and right. A check fails when the page scrolls
sideways, something sticks out or is cut off, a control is too small to tap, or
the menu leaves the screen.

The admin panel is opened at 320, 390, 768, 1024 and 1440 px on every screen.
On a touch screen its controls have to be at least 44 px, and sorting has to work
with a finger.

## Check by hand on real devices

Browser windows on a computer cannot show these. Tick them on at least one
iPhone (Safari) and one Android phone (Chrome).

- [ ] The menu stays clear of the notch, the home bar and the browser's own bar
- [ ] Turning the phone keeps the place on the page and nothing overlaps
- [ ] The keyboard does not cover the field being typed in: contact form, admin forms
- [ ] Glass effects scroll smoothly
- [ ] Before and after sliders and the image viewer follow the finger
- [ ] Pinned sections (statement, project windows, testimonials) release at their end
- [ ] Text at 200 % size stays readable and nothing is lost
- [ ] "Reduce motion" in the system settings stops the moving parts
- [ ] Admin: upload a photo from the camera, sort sections, preview and publish

# SpreeDrive 4.1 · The fictional fleet

**Game by Konlavach Mengsuwan** · [Player guide](GUIDE.md) · [Project overview](README.md)

Open **Interior** in the showroom to try each driver's seat. Hold the left and right arrow keys or drag the view to check how the mirrors and windscreen pillars frame the street. Try the same corner in the Lumori Fenn, then in the taller Ostmere Takt.

All eight makes, 32 models and 96 trims belong to the game. The budget, vehicle dimensions, handling and equipment are fictional. The vehicles share SpreeDrive’s folded S emblem.

## Look for the family resemblance

Each row lists the four cars in one family. Try the first one to see the dashboard detail in the final column.

| Make | Models | Headlights | First car’s cabin |
| --- | --- | --- | --- |
| Lumori | Fenn, Leucht, Nivaal, Wellin | White ring and tangent strip | Two digital dials in a wide housing with aqua accents |
| Brannic | Kabel, Hochgrat, Deck, Lotse | Raised bar over three small lamps | Warm amber dials and an inset display |
| Ostmere | Takt, Fracht, Linde, Nettoir | Upright paired lenses | Large digital speed readout and a load bar |
| Talveri | Kip, Mondu, Fabel, Divoir | Folded triangular beam | Twin analogue dials in a painted surround |
| Kielwen | Wolke, Bogen, Glint, Elwing | Swept points and two projectors | Panoramic instruments and a wide centre display |
| Polvane | Kamm, Varrow, Stock, Steg | Three separate tiles per side | Lime dial markings and vertical vents |
| Jorven | Arie, Eiland, Kuppel, Nadel | Three overlapping light strips | Tall centre screen and a round horn pad |
| Notenau | Fluss, Klinge, Scholle, Feder | Two diagonal strokes | High instruments, angled bars and a compact wheel |

## Change the trim

**Kiez** uses each model's signature colour and surface. **Spree** uses light materials and blue accents. **Nacht** uses a carbon pattern, coral accents and a thicker wheel rim. Trim choice can also change the drivetrain. Try the Ostmere Takt to compare petrol, diesel and electric variants in the same body.

The instrument display reacts to the selected gear, speed, braking and turn signals. The centre screen has navigation, handling and vehicle pages. The seat position, dashboard height and mirror views are game approximations. Some switches are decorative.

## How to change the designs

- [Chassis and powertrains](tools/simulate.cjs) contains the hand-set game dimensions, prices and trim rules. Run `node tools/simulate.cjs` to recreate the catalogue.
- [Bodywork](src/cars.js) builds the roof, wheel arches, lights and rims. [Signal positions](src/signals.js) place indicators and reversing lights against each curved bumper.
- [Cabin profiles](src/interiors.js) selects a layout, instruments, centre display, air vents, material and accent for every model. The [wheel](src/wheel.js), [displays](src/displays.js) and [cabin](src/cabin.js) use those choices for the driver's view.
- After editing the exterior, regenerate showroom previews with `node tools/thumbs.cjs`. Then run `node build.cjs` to embed the assets in the offline game.

With Playwright installed, run `node qa/fleet.cjs` to check the cabins, exterior lights, opening panels and the recommended weekend load. The test reads the local files and runs without network access.

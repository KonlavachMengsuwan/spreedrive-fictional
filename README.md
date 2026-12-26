<picture>
  <source media="(max-width: 600px)" srcset="images/cover-phone.jpg">
  <img src="images/cover-wide.jpg" width="100%" alt="SpreeDrive 4.1 · Berlin Stories. A yellow Lumori Fenn, a tram and the Fernsehturm at sunset. Game by Konlavach Mengsuwan.">
</picture>

# SpreeDrive 4.1 · Berlin Stories

**A 3D driving game by [Konlavach Mengsuwan](https://github.com/KonlavachMengsuwan)**

<h2 align="center"><a href="https://konlavachmengsuwan.github.io/spreedrive-fictional/">▶ Play SpreeDrive in your browser</a></h2>
<p align="center">
  <a href="https://konlavachmengsuwan.github.io/spreedrive-fictional/"><img src="images/play-qr.png" width="180" height="180" alt="Scan or tap to play SpreeDrive 4.1 on GitHub Pages"></a><br>
  <strong>Scan with your phone or tap the code.</strong><br>
  Play on a phone or laptop without installing an app or signing in.
</p>

It’s 08:30 at Alexanderplatz. Mika has a timed ticket for the museum. A yellow tram rolls past your window, a pedestrian steps off the kerb and a cyclist pulls out from behind a bus. Can you get Mika to Museumsinsel without a hard stop?

[Player guide](GUIDE.md) &nbsp; · &nbsp; [Meet the fleet](INTERIORS.md) &nbsp; · &nbsp; [Offline ZIP · 2.1 MB](downloads/SpreeDrive-4.1.zip?raw=true) &nbsp; · &nbsp; [Build and test](GUIDE.md#build-and-test)

## Your first fare

1. **[Open the showroom](https://konlavachmengsuwan.github.io/spreedrive-fictional/)** in a browser with WebGL enabled. On a phone, turn sideways for a wider view and use the touch controls. On a laptop, use **WASD** to drive and the **arrow keys** to look around.
2. **Choose Taxi shift → Morning at the museum.** Keep steering assist on, accept the ride and select **Pick up**. Press **C** for the driver’s seat and turn on the speaker to hear the tram bells.
3. **Follow the route to the gold zone.** Stop inside it and hold **S** or **Brake** for one second. Select **View fare** to see how your passenger rated the ride.

<picture>
  <source media="(max-width: 600px)" srcset="images/taxi-phone.jpg">
  <img src="images/taxi-wide.jpg" width="100%" alt="A taxi at Alexanderplatz with two trams to its left, a cycle lane to its right and a route to Museumsinsel on the minimap.">
</picture>

*Six passengers, six trips.* The fare depends on the planned distance. A smooth ride can earn you a €2 tip. [See the routes and how fares work](GUIDE.md#taxi-shift).

## Where to go next

| From the showroom | Try this |
| --- | --- |
| [Driving school](GUIDE.md#driving-school) | Pause a parking demonstration at the moment the wheels turn. Then take the controls in the same car. |
| [Career](GUIDE.md#career) | Earn up to 33 stars across 11 missions. Spend your credits on new paint colours and unlock the manual final drive. |
| [Berlin streets](GUIDE.md#compare-the-same-trip) | Drive through a storm, then replay the route in a different car with the same weather and time of day. |
| [Street school](GUIDE.md#try-a-lesson) | Watch a bus approach a stop. Decide when to wait, then replay the scene from above. |

<picture>
  <source media="(max-width: 600px)" srcset="images/home-phone.jpg">
  <img src="images/home-wide.jpg" width="100%" alt="The Lumori Fenn in the showroom with Career, Taxi shift and Driving school above the car.">
</picture>

## One junction, two shifts

<a href="images/berlin-day.jpg"><img width="49%" src="images/berlin-day.jpg" alt="Tram and lane markings on a Berlin street in daylight."></a>
<a href="images/berlin-night.jpg"><img width="49%" src="images/berlin-night.jpg" alt="The same junction after dark, with headlights, signals and illuminated windows."></a>

Look for the amber tram corridors on the route map. As you approach a turn, the minimap zooms in and shows lane arrows where the map has them. Try **Driving school → Tram district** for the run from Museumsinsel to Alexanderplatz.

[View the route map](images/berlin-network.svg) · [See the dashboard on a phone](images/tram-school-phone.jpg) · [Read a journey report](GUIDE.md#read-your-journey-report)

## The Berlin Weekend Challenge

Four friends, three suitcases and a €35,000 game budget. Which car would you take?

| Kiez trim | Game price | Boot | Length |
| --- | ---: | ---: | ---: |
| Talveri Kip | €12,300 | 210 L | 3.54 m |
| Lumori Fenn | €19,500 | 325 L | 3.94 m |
| Ostmere Takt | €20,900 | 710 L | 4.65 m |

Start with the **Ostmere Takt**. Keep the rear seats up, fit two large suitcases and a cabin case, then drive from Zoologischer Garten to Tiergarten. The last test is a reverse park in a 5.30 × 2.60 m bay.

<picture>
  <source media="(max-width: 600px)" srcset="images/weekend-bags-phone.jpg">
  <img src="images/weekend-bags-wide.jpg" width="100%" alt="Three cases packed in the Takt with the rear seats upright and the load ready to confirm.">
</picture>

[See all three stages](GUIDE.md#berlin-weekend-challenge) · [Practise parking](GUIDE.md#find-a-space)

<details>
<summary><strong>Explore all 32 models and their dashboards</strong></summary>

The eight fictional makes each have four models. Every model comes in Kiez, Spree and Nacht trims, for 96 versions in all. Compare up to four at once. Open the doors, bonnet and boot in **Inspect car** or select **Interior** to try the view from the driver’s seat.

[![The eight vehicle families with their models and starting game prices.](images/fleet-4.1.jpg)](images/fleet-4.1.jpg)

[All 32 dashboards](images/cockpits-4.1.jpg) · [Cabin design notes](INTERIORS.md) · [Vehicle generator](tools/simulate.cjs)

</details>

## Controls

| Action | Keyboard | Phone |
| --- | --- | --- |
| Accelerate / brake | **W** / **S** | Drive / Brake |
| Steer or request a turn | **A** / **D** | Steering arrows |
| Look around | Arrow keys | Drag the view |
| Indicate | **Q** / **E** | Indicator arrows |
| Check a shoulder | **Z** / **X** | Hold an eye button |
| Change view | **C** | Camera |
| Change gear when stopped | **R** | D or R |

[All controls](GUIDE.md#controls) · [Parking demonstration](images/studio1-wide.jpg) · [Phone layout](images/studio1-phone.jpg)

**Playing offline?** Extract the [offline ZIP](downloads/SpreeDrive-4.1.zip?raw=true) and open `SpreeDrive-4.1.html`. If you already have the source folder, open `index.html`. Progress stays in your browser when local storage is available. The website and the offline file have separate saves.

## Inside the project

| Folder | Contents |
| --- | --- |
| [src](src/) | 3D vehicles, road network, weather, traffic, taxi dispatch, lessons and scoring |
| [data](data/) | Fictional fleet, car previews and the Berlin map layers |
| [audio](audio/) | Two engine loops blended with live Web Audio effects |
| [tools](tools/) | Catalogue generator, map importers and offline packaging |
| [qa](qa/) | Browser tests, parking geometry checks, route simulations and audio tests |

Run `node build.cjs` to rebuild the single HTML file and `python3 tools/offline.py` to package it. [Full build and test instructions](GUIDE.md#build-and-test)

## Credits and scope

**Game maker** · [Konlavach Mengsuwan](https://github.com/KonlavachMengsuwan)<br>
**Graphics and type** · [Three.js](vendor/THREE-LICENSE.txt) and [Manrope](vendor/FONT-LICENSE.txt)<br>
**Audio** · Original generated engine recording edited into two loops, with real-time motor, tyre, wind and tram sounds.

**Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)** via [Geofabrik](https://download.geofabrik.de/europe/germany/berlin/). The [road network](data/berlin.json), [buildings and lane marks](data/blocks.json) and [tram geometry](data/tracks.json) use [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Use **Save map data** in the game’s information panel to export the database.

SpreeDrive is an independent, non-commercial game. All vehicle brands, names, emblems, prices and specifications in this edition are fictional. Routes, traffic, schedules and handling are simplified for play. Use professional instruction for real driving and verified vehicle information for buying decisions.

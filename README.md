# Flield

[![checks](https://img.shields.io/github/actions/workflow/status/simien/Flield/checks.yml?branch=main&label=checks)](https://github.com/simien/Flield/actions/workflows/checks.yml)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE.md)

A browser-based generator for seamless looping backgrounds. It builds
three-color pixel art, a background plus two artwork layers, from seeded flow
fields and symmetry. Then it sets that moving in a cycle that runs back into
its first frame with no cut. The name is a contraction of "flow field," the
mechanic it runs on.

<!-- The hero and the section banners below are brand images kept in
     .github/readme/, which .assetsignore leaves out of the site. Each
     shows the app; nothing a reader needs is said only in an image. -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme/hero-dark.png">
  <img src=".github/readme/hero-light.png" width="100%" alt="The Flield interface: a settings sidebar on the left and, on the canvas, lime streamlines over a green nebula on a near-black ground">
</picture>

## Live demo

[https://flield.com/](https://flield.com/)

## Examples

Six exported GIFs, one per motion, each recorded by the app's own GIF export.
Each is a single 4-second cycle on a 480px square. Every setting and both
seeds hold, and only the phase moves. The last frame runs back into the first
with no cut. A clip links to its composition, so it opens in the editor as it
plays&nbsp;here.

<!-- HTML rather than a markdown table so the columns can be given equal
     widths; a markdown table sizes them by caption length, and the GIFs
     scale to whatever each column ends up with. Three square clips to a
     row, each in one family of hues, walking green to orange across the
     six so no two neighbours fight. -->
<table>
  <tr>
    <th width="33%">Loop</th>
    <th width="33%">Drift</th>
    <th width="33%">Wind</th>
  </tr>
  <tr>
    <td width="33%"><a href="https://flield.com/?c=EKDw0AHgAB4AgAgAAAACNDC9Muz5LTgC0N6q2CgAMpY1BaUQBXBsdW1lH6l6cAWhvVWwTwBlQH4lhUoSGEAAAA"><img src=".github/readme/loop.gif" width="100%" alt="Loop"></a></td>
    <td width="33%"><a href="https://flield.com/?c=EGGRsAHgAB4AgBAAAAACOTKysjf4bDgC0N6q2CeAMqAGg9QABHRhcm4RkYxwBaG9VbBPAGVAkigFSBIYQAAA"><img src=".github/readme/drift.gif" width="100%" alt="Drift"></a></td>
    <td width="33%"><a href="https://flield.com/?c=EIEjAAHgAB4AgBgAAAACM7C2MrFk-7gC0N6q2CeAMow_DwUQBXNsYXRlLFzJcAWhvVWwUYBlQGAHiioiGEAAAA"><img src=".github/readme/wind.gif" width="100%" alt="Wind"></a></td>
  </tr>
  <tr>
    <td width="33%">Lime streamlines over a green nebula. Each layer's flow field breathes around a small closed path, the two turning opposite&nbsp;ways.</td>
    <td width="33%">Fine mint streaks slide one way and a teal nebula the other, each along its own flow direction, and both wrap into&nbsp;themselves.</td>
    <td width="33%">Blue streamlines hold their ground while a much broader gust bends them, rising and settling once across the&nbsp;cycle.</td>
  </tr>
  <tr>
    <th width="33%">Pulse</th>
    <th width="33%">Ripple</th>
    <th width="33%">Tide</th>
  </tr>
  <tr>
    <td width="33%"><a href="https://flield.com/?c=EUDiwAHgAB4AgCAAAAACNLk0udnOf6gC0N6q2CeAMqBJAAUABGR1c2taP9RQBaG9VbBPAGVAOAtUKYIYQAAA"><img src=".github/readme/pulse.gif" width="100%" alt="Pulse"></a></td>
    <td width="33%"><a href="https://flield.com/?c=EjCiEAHgAB4AgCgAAAACuDK6MLZ_ulw4AtDeqtgngDKMOgeFEARwbHVtmj3CcAWhvVWwTwBlQIgjBUqSGEAAAA"><img src=".github/readme/ripple.gif" width="100%" alt="Ripple"></a></td>
    <td width="33%"><a href="https://flield.com/?c=EmDgcAHgAB4AgDAAAAACsraxMrl_2yq4AtDeqtgngDKgNQKFFARraWxu4lUvcAWhvVWwTwBlQBoc4yUCGEAAAA"><img src=".github/readme/tide.gif" width="100%" alt="Tide"></a></td>
  </tr>
  <tr>
    <td width="33%">A violet kaleidoscope of contour lines swells and thins on one sine wave, the streaks behind it breathing, without&nbsp;moving.</td>
    <td width="33%">Rain on a pink weave over a purple nebula. Rings spread from seeded drops and pull the picture as they&nbsp;pass.</td>
    <td width="33%">Amber marble and coral streaks push on each other, each layer bending away from the other's&nbsp;ridges.</td>
  </tr>
</table>

## Purpose

Built to produce backgrounds and placeholder graphics without reaching for
stock footage, an animator, or a design tool every time. Swap in a brand
color palette, set a motion, and export a loop for a hero section or a hover
state. Stills work the same way without the motion: seed a batch of
variations and export the one that fits.

`generator.js` is independent of the UI, so the noise field, symmetry, and
grid logic can be reused elsewhere.

The [guide](https://flield.com/guide/) walks through every control with the
icon it carries in the app, and plays an example of each motion. The same
walkthrough is built into the app, behind the **?** button.

## Features

### Generating

![Generating: two layers, six textures, eight symmetry modes, and a new composition on every load. Six panels show Streaks, Nebula, Marble, Contours, Streamlines and Weave](.github/readme/generating.png)

- A freshly randomized composition on every page load
- Two independent layers, each with its own seed, color, density, and directional flow field
- Six textures per layer, all read from one field: Streaks, Nebula, Marble, Contours, Streamlines, and Weave
- Eight symmetry modes, from 4-way mirror to 8-way kaleidoscope
- Shape masks (circle, diamond, vignette and its inverse, corner or side vignette, stripes), dithered along the edge rather than cut off
- Readable color by construction: layers held 35 degrees of hue apart, and 20 lightness points off the background
- A Tile preset for a square canvas that repeats with no visible seam

### Steering a result

![Steering: lock what you like and reroll the rest. The Fill controls beside four rerolls of one composition](.github/readme/steering.png)

- Per-field locks hold what you like steady while the rest rerolls
- Palette and density ranges bound how far a reroll can wander
- Auto-randomize on an interval, from one second to sixteen
- Undo walks back through recent passes, and never evicts the composition you started from
- The five actions that can't be walked back arm on a one-second hold, not a press

### Motion

![Motion: six motions that cycle back with no cut. The Animation controls beside four frames of one cycle](.github/readme/motion.png)

- Loop, Drift, Wind, Pulse, Ripple, or Tide move a composition instead of replacing it, cycling back with no cut
- Plays on the canvas the moment you pick one, which is exactly what a GIF records
- Separate sliders for how fast it moves and how often it rerolls, both from one second to sixteen
- Depth scales how far a motion goes, and Direction runs it backwards, so Drift and Wind can travel against the flow
- Collide makes the layers push on each other under any motion, and each layer can run a motion of its own

### Exporting and sharing

![Exporting: PNG, SVG or animated GIF, and Copy Link, which packs the whole composition into one URL. The export buttons, the saved states and a composition with its link](.github/readme/exporting.png)

- PNG, SVG, or animated GIF of up to 240 frames, fewer on a larger canvas, so a long export trades smoothness rather than size
- An SVG carries a link back to its own composition, so a file found later reopens in the editor
- Copy Link packs the whole composition, locks and motion included, into a URL of about a hundred characters, longer when a seed is typed in by hand
- Three browser save slots, each showing its three colors and when it was saved

### Interface

![Interface: a sidebar on a desk, a thumb bar on a phone, and keys for the whole exploration loop](.github/readme/interface.png)

- On a phone, a bar within thumb reach and a sheet that stops short of the artwork, so a value can be judged against the result
- A thirteen-step tutorial with a live example at every step
- Keyboard shortcuts for the exploration loop: `R`, `Space`, `Cmd/Ctrl+Z`, `S` to hide the settings so the canvas fills the window, and `F` for full screen
- Dark by default, light on a toggle, remembered across visits
- A favicon that draws the Flield mark in the composition's three colors, redrawn whenever a color changes
- No dependencies: no library, no build step, and it keeps working offline. The one outside request is Cloudflare's analytics beacon, which nothing in the app waits on

## Further reading

Three explainers on how this works, each running the real generator live
rather than showing a screenshot of it:

- [What is a flow field?](https://flield.com/flow-fields/), on steering noise
  into directional streaks instead of static, and why the field biases
  density rather than gating it.
- [How to make a seamless tiling background](https://flield.com/seamless-backgrounds/),
  on why a 4-way mirror guarantees a tile repeats with no seam, and what
  breaks it.
- [How to make a looping animated background](https://flield.com/animated-backgrounds/),
  on the six motions, why they return to their first frame exactly, and
  which file format a hero background actually wants.

## Running locally

Flield is plain HTML, CSS, and JavaScript. No build step, no package manager.

1. Clone the repository
2. Serve the folder with any static file server, for example: `python3 -m http.server 8080`
3. Open `http://localhost:8080` in a browser

The guide is served alongside it at `http://localhost:8080/guide/`.

## How it works

Each layer's shape comes from a seeded gradient noise field, a small
Perlin implementation in `generator.js`, rotated and stretched into a
directional flow rather than isolated static.

That field biases each cell's fill probability instead of switching cells on
or off. The result is smooth density gradients across the canvas rather than
a hard scatter.

Symmetry applies last, as a mirror, rotation, or translation pass over the
finished grid. A shape mask, when set, constrains or fades the result with a
seeded dither along the transition. The edge then reads as part of the
texture instead of a clipped shape.

Grids are flat typed arrays, the field is cached between renders that don't
change it, and the canvas is painted once at cell resolution and scaled up.
Everything runs on the page's main thread. Measured in Node on two machines,
the generator alone takes 12 to 30 ms for a still at the default 1200 by 630
and 45 to 90 ms for a frame of Wind, the costliest motion. At 1920 by 1080 a
Wind frame takes 120 to 220 ms, so a large moving canvas previews at a few
frames a second and the controls wait on each one.

## Credits

Flield has no dependencies. The GIF export is its own encoder, `gif-writer.js`, written for a canvas of three flat colors. Until November 2026 it was [gif.js](https://github.com/jnordberg/gif.js) by Johan Nordberg, which carried the export for the project's first year.

No code is borrowed, but two public-domain algorithms in `generator.js` are built on published work rather than invented here:

- The flow field's noise (`makePerlin`) is [Ken Perlin](https://en.wikipedia.org/wiki/Ken_Perlin)'s gradient noise, using the fade curve from his 2002 SIGGRAPH paper, "Improved Noise reference implementation."
- The seeded PRNG (`mulberry32`) is [Tommy Ettinger](https://github.com/tommyettinger)'s public-domain generator of the same name.

## Contributing

![Contributing: bug reports, feature suggestions and small fixes are welcome. Layer A plus layer B makes the composition](.github/readme/contributing.png)

Bug reports, feature suggestions, and small fixes are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to get started, and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for community expectations.

## License

**The code** is under the [MIT License](LICENSE.md): use it, change it, and
build it into anything, paid products included, as long as the copyright notice
and the license go with it. Until 17 December 2026 it was under the PolyForm
Noncommercial License 1.0.0.

**The name and logo are not covered by the MIT License.** "Flield" and the Flield
mark identify this project, so a fork or a product built on the code should go
by a name and a logo of its own.

**The images you make with it are yours.** Use them anywhere, commercially
included, with no attribution required. The license covers this repository's
source code, not the artwork the tool produces.

**The fonts** in `fonts/` are [Silkscreen](https://github.com/googlefonts/silkscreen), by The
Silkscreen Project Authors, and [Geist Mono](https://github.com/vercel/geist-font), by The Geist
Project Authors, each under the SIL Open Font License 1.1. Each license sits beside its font as
`OFL-silkscreen.txt` and `OFL-geist-mono.txt`.

**The icons** are path data from [Phosphor Icons](https://github.com/phosphor-icons/core),
inlined in the pages' scripts, under Phosphor's MIT license:

```text
MIT License

Copyright (c) 2023 Phosphor Icons

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```


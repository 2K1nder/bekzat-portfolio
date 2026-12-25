# Bekzat Kairbulatov, interactive résumé

Automation & Control student at KBTU, Almaty. PLC, SCADA and industrial networks.

There are two ways to look around:

- `index.html` is a 3D automation plant with three zones (Experience, Projects, Education) and nine stops.
- `resume.html` is the full résumé with project details, charts, a viewer for the GPA-16 model and a print version.

## Run

Open `index.html` in a browser. There is nothing to install and nothing to build.

The page also works without WebGL (pictures replace the 3D view), without JavaScript (text and links stay) and with reduced motion switched on.

## Edit

All text and links are in `site-data.js`. To hide a link, a project or a certificate, set `enabled: false`. Reload the page to see the change.

Before publishing, run `node tools/build.mjs` (needs Node.js 18 or newer). It writes the same text into the HTML files for search engines and link previews, and it reports broken links between the plant and the résumé.

## Files

| Path | Contents |
| --- | --- |
| `site-data.js` | text, links, projects, certificates |
| `index.html`, `resume.html`, `404.html` | pages |
| `assets/css`, `assets/js` | styles and code |
| `assets/data` | prepared 3D geometry and chart data |
| `assets/img` | pictures for loading, printing and link previews |
| `assets/vendor` | three.js r160 |
| `tools/build.mjs` | optional pre-rendering |
| `tools/scene` | source of the 3D plant: shapes, layout, daylight calculation |

## Where the figures come from

- PID chart: computed in the browser from the plant model published in [s7-1200-pumping-station](https://github.com/2K1nder/s7-1200-pumping-station).
- M241 chart: 160 samples recorded over OPC UA in [m241-modbus-pump-control](https://github.com/2K1nder/m241-modbus-pump-control). The pump was simulated.
- Flow Watch chart: test results from [ml-ids](https://github.com/2K1nder/ml-ids) on the CIC-IDS2017 dataset.
- GPA-16: a concept model drawn in SOLIDWORKS. Dimensions are approximate. It is not a copy of the equipment from the internship.

The plant on the first page is an illustration.

## Rebuild the 3D plant

Only needed after changing `tools/scene/plant.mjs` or `parts.mjs`. The daylight calculation takes about a minute.

```
node --max-old-space-size=1700 tools/scene/bake.mjs work
node tools/scene/pack.mjs work
```

The `work` folder is temporary and can be deleted afterwards.

## Third-party code

[three.js](https://threejs.org) r160, MIT licence, see `assets/vendor/three-LICENSE.txt`. Brand icons belong to their owners.

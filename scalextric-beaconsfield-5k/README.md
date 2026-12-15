# Beaconsfield 5K – slot-car box-cover map

Open `index.html`: the box lid shows first; click it to open the full-screen track map (`#map` skips the lid).
Regenerate: `python3 build.py && python3 build.py wide && python3 render.py && python3 render_cover.py && python3 combine.py`.

- Route: Wattleton Road → Aylesbury End → London End (A40) → Park Lane → Candlemas Lane → Station Road,
  with a Maxwell Road out-and-back sized so the lap is exactly 5,000 m.
- Street geometry: OpenStreetMap contributors (ODbL), in `data/`.
- Caveats: OSM has no "2a" house point, so the start is approximate (on Wattleton Road by the schools).
  Flatness was not checked against elevation data. Some side roads were missing from the data, so the route
  is a sensible approximation, not a surveyed course.

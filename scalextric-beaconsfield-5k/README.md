# Beaconsfield Speedway – slot-car box-cover map

Open `index.html`: the box lid shows first; click it to open the full-screen track map (`#map` skips the lid).
Regenerate: `python3 build.py && python3 build.py wide && python3 render.py && python3 render_cover.py && python3 combine.py`.

- Route (4.95 km, flat plateau ~98-113 m, about 0.45 km on the A40 / Wycombe End): start at the Wattleton Rd / Walkwood Rise junction -> up Walkwood Rise -> roundabout (straight on) -> Walkwood End -> Burkes Rd -> Westfield Rd -> Burgess Wood Rd -> Chestnut Rd -> Cherry Tree Rd -> Holtspur Top Lane -> Mayflower Way -> A40 -> North Drive -> Wycombe End -> Burgess Wood Rd S -> Penington Rd (eastbound) -> Burkes Rd -> Wycombe End -> home. Wattleton Road itself is not used.
- Street geometry: OpenStreetMap contributors (ODbL), in `data/`.
- Caveats: the start/finish sits on the Wattleton Rd / Walkwood Rise junction, a short way from HP9 1TS (the 2a house marker is drawn beside it). Heights from EU-DEM 25 m (opentopodata) -- roughly 29 m total climb. The Wattleton Rd / A40 junction is joined across a ~108 m gap in the OSM extract. Some side roads were missing from the data, so the route
  is a sensible approximation, not a surveyed course.

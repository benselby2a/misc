# Beaconsfield 5K – slot-car box-cover map

Open `index.html`: the box lid shows first; click it to open the full-screen track map (`#map` skips the lid).
Regenerate: `python3 build.py && python3 build.py wide && python3 render.py && python3 render_cover.py && python3 combine.py`.

- Route (5.0 km, flat plateau, 97-107 m): HP9 1TS -> Wattleton Rd -> Walkwood Rise roundabout and back -> A40 west -> Burkes Rd -> left Ellwood Rd -> Burgess Wood Rd S -> North Drive -> Cherry Tree Rd -> Holtspur Top Lane -> A40 east -> home. Stored in `data/route.json`.
- Street geometry: OpenStreetMap contributors (ODbL), in `data/`.
- Caveats: start is snapped to the nearest Wattleton Road point to the HP9 1TS postcode centre. Heights from EU-DEM 25 m (opentopodata) -- roughly 29 m total climb. The Wattleton Rd / A40 junction is joined across a ~108 m gap in the OSM extract. Some side roads were missing from the data, so the route
  is a sensible approximation, not a surveyed course.

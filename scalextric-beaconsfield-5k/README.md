# Beaconsfield Speedway – slot-car box-cover map

Open `index.html`: the box lid shows first; click it to open the full-screen track map (`#map` skips the lid).
Regenerate: `python3 build.py && python3 build.py wide && python3 render.py && python3 render_cover.py && python3 combine.py`.

- Route (5.04 km, flat plateau, 97-107 m, about 0.5 km on the A40): HP9 1TS -> Wattleton Rd west -> Walkwood Rise roundabout and back -> A40/South Drive -> Burgess Wood Rd S -> North Drive -> Cherry Tree Rd -> Chestnut Rd -> Penington Rd -> Burkes Rd -> Ellwood Rd -> Westfield Rd -> Walkwood End -> Walkwood Rise -> home. Stored in `data/route.json`. Exactly one crossover tile (Walkwood Rise roundabout) is unavoidable because the road is used three times.
- Street geometry: OpenStreetMap contributors (ODbL), in `data/`.
- Caveats: start is snapped to the nearest Wattleton Road point to the HP9 1TS postcode centre. Heights from EU-DEM 25 m (opentopodata) -- roughly 29 m total climb. The Wattleton Rd / A40 junction is joined across a ~108 m gap in the OSM extract. Some side roads were missing from the data, so the route
  is a sensible approximation, not a surveyed course.

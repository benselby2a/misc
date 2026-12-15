# Beaconsfield Speedway – slot-car box-cover map

Open `index.html`: the box lid shows first; click it to open the full-screen track map (`#map` skips the lid).
Regenerate: `python3 build.py && python3 build.py wide && python3 render.py && python3 render_cover.py && python3 combine.py`.

- Route (4.97 km, flat plateau ~98-113 m, about 0.6 km on the A40): HP9 1TS -> Wattleton Rd west -> Walkwood Rise roundabout and back -> A40 west -> North Drive / Holtspur Top Lane -> Mayflower Way -> Cherry Tree Rd -> Chestnut Rd -> Burgess Wood Rd -> Westfield Rd -> Burkes Rd -> Walkwood End -> Walkwood Rise -> home. Stored in `data/route.json`; the single crossover tile is at the bottom of Walkwood Rise (the Rise is used three times).
- Street geometry: OpenStreetMap contributors (ODbL), in `data/`.
- Caveats: start is snapped to the nearest Wattleton Road point to the HP9 1TS postcode centre. Heights from EU-DEM 25 m (opentopodata) -- roughly 29 m total climb. The Wattleton Rd / A40 junction is joined across a ~108 m gap in the OSM extract. Some side roads were missing from the data, so the route
  is a sensible approximation, not a surveyed course.

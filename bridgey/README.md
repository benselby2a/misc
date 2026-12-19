# Lord Bridgey stories

Illustrated, animated picture-book comics about Lord Bridgey of Old Sarum, for children aged about 4 to 8. Open any file in a web browser. Tap the characters to hear them talk.

- `bridgey-comic.html`: Lord Bridgey and the Cursed Prawn Sandwich (about 15–18 minutes)
- `bridgey-fireworks.html`: the sequel, Lord Bridgey and the Fifth of November (about 13 minutes)
- `bridgey-christmas.html`: Lord Bridgey and the Christmas Clock (about 14 minutes)
- `bridgey-christmas-3d.html`: the whole Christmas Clock story (all 26 pages) as a 3D adventure: drag to look around, tap characters to hear them, "Just read" for the flat book
- `bridgey-quiz.html`: a three-question picture quiz on the first story

## Website

Open `index.html` (or the GitHub Pages site) for a launcher page that links to each story.

## Plans

- `PLAN-3D.md`: plan for the 3D Christmas story (built; see the status line in the file).
- `poster.html` / `poster.png`: a promotional poster for the Christmas Clock story, drawn with the book's own SVG characters (print it from the page, or use the PNG).

## Layout of the 3D story (for editing)

`bridgey-christmas-3d.html` is now just the page shell. The code lives next to it:

| file | what's in it |
|---|---|
| `css/christmas3d.css` | all styles |
| `js/art.js` | the 2D SVG scenes (fallback picture book) |
| `js/story.js` | the page list and story text (`P`) — edit words here |
| `js/reader.js` | page rendering, text auto-fit, navigation |
| `js/scene3d.js` | the three.js world, characters and per-page animation (`PG`) |
| `js/book.js` | page-turn / cover fade, credits button, restart |

After changing anything in `css/` or `js/`, run `tests/stamp.sh` (cache-busting hash), then `cd tests && npm i && npm run test:fast` (about 8 s, text and layout at six window sizes) or `npm test` (adds a 3D smoke run of all 26 pages, about 25 s).

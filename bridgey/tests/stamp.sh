#!/bin/sh
# Cache-bust: set ?v=<content hash> on the css/js links in the 3D page (run before committing changes to css/ or js/).
cd "$(dirname "$0")/.." || exit 1
for f in css/christmas3d.css js/art.js js/story.js js/reader.js js/scene3d.js js/book.js; do
  h=$(md5sum "$f" | cut -c1-8)
  sed -i "s#\(href\|src\)=\"$f?v=[^\"]*\"#\1=\"$f?v=$h\"#" bridgey-christmas-3d.html
done
# commit timestamp shown at the bottom left of the book cover
ts=$(date -u '+%-d %b %Y %H:%M UTC')
sed -i "s#window.BUILD_STAMP=\"[^\"]*\"#window.BUILD_STAMP=\"$ts\"#" bridgey-christmas-3d.html

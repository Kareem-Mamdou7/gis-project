# My Map Points

A small, static GIS practice project. Click the map to choose a location, enter
a name, and save it. Saved places stay in this browser's local storage; use
**Show** to find one later or **Delete** to remove it.

## Run it

Serve this folder with a local web server, then open its address in a browser.
For example, run `python -m http.server 8000` in this folder and visit
`http://localhost:8000`. The map uses Leaflet and Wikimedia map tiles based on
OpenStreetMap data; no map API key is required, but an internet connection is
needed to load the map.

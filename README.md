# Food Map

Jasper and Lian's shared food map is a static Leaflet site hosted on GitHub Pages.
See [AGENTS.md](AGENTS.md) for the collaboration workflow and editing conventions.

Serve this folder over HTTP for local preview:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. The map uses `config.local.json` on localhost and
`config.json` on the hosted site. Both use a `maptilerKey` field. Git ignores
`config.local.json`.

To share a category, select its tab and copy the URL. For example,
`?category=croissants` opens Croissants directly.

At narrow widths, the map and book buttons open the two corner panels. Use
`?panels=scroll` to preview the alternate scrollable layout.

## Updating the map

- **`places.json`** stores one record per pin. Give each place a stable, unique
  `id`. Append dated entries to `visits`; the popup counts them unless
  `visitCountLabel` supplies a display label. Use `ourSpot` for Favorites and
  `hidden` to keep a place off the map. Use `food: "Croissant"` on a visit to
  include its place in Croissants.
- **`popupByFilter`** overrides a place's default photo, framing, or review.
  The filter keys are `all`, `spots` (Favorites), `croissants`, and `chinese`.
- **`tastings.json`** stores each article's date, intro, group photo, and ranked
  `entries`. Each entry has a `placeId` (which links the pin to the article) and
  its own `review`. Editing a pin's review in `places.json` leaves the article
  review intact.
- **`photos/`** holds the map images, including backups referenced in the data.
  **`photos/originals/`** holds retained camera originals that the site does not use.

## Code

- `index.html` defines the page and dialogs. `style.css` controls the layout,
  including the narrow-screen panel behavior.
- `map.js` initializes Leaflet, loads tiles, sets category descriptions and filters,
  and handles regional navigation and lists. `pin-icons.js` defines the marker icons.
- `place-popup.js` handles category-specific place presentation and builds pin cards.
  `photo-dialog.js` opens enlarged photos, and `tasting-article.js` renders tasting articles.
- `popup-layout.js` keeps map popups clear of overlays. `dom.js` and
  `scroll-indicator.js` provide shared rendering and scrolling behavior.

### Trips

Add a trip to `trips.json` with a `name` and an ordered `route` array. Use IDs from `places.json` for food stops and `[latitude, longitude]` pairs for route waypoints. A food stop gets its existing map pin and popup. A waypoint shapes the line without adding a pin. The map draws straight segments between consecutive points, so include intermediate coordinates to trace a road or trail. Set `hidden` to `true` to show the trip only on the unlocked map.

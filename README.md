# Food Map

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
- **`photos/`** holds the images referenced by the data files.

## Code

`map.js` initializes Leaflet, loads map tiles, and handles filters and the corner
panel. `place-popup.js` and `tasting-article.js` render their respective views.
`popup-layout.js` keeps map popups clear of overlays. `scroll-indicator.js`
provides the scroll indicator shared by the two views.

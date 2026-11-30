# Food Map working practices

## GitHub

- Lian and Jasper share `liankwang/food-map`. At the start of each editing task, run `git fetch origin`, check `git status --short --branch`, and compare `HEAD` with `origin/main`. Check relevant open pull requests or remote branches when their scope could overlap. Fetch again before pushing.
- Preserve uncommitted changes and local commits. Fast-forward a clean, behind-only `main`. When work has diverged or a pull request overlaps, inspect both versions and reconcile them before editing or publishing. Avoid force-pushes and destructive resets.
- For Jasper's contributions, start a focused branch from up-to-date `main`, preview locally, then push the branch and open a pull request for Lian. Lian coordinates merges and publication. For local editing requests, report what is local and publish when asked.
- Use specific commit messages and review the diff before sharing. Keep `config.local.json` and macOS metadata out of commits. Leave hosted MapTiler configuration alone during content edits.

## Map content and checks

- Use one stable `places.json` record per location. Add visits in `YYYY-MM-DD` format, preserve existing food tags, and check for an existing visit on that date. Add dates to the underlying records even when a place uses a custom count label, unless asked to hold off. Mighty Bread displays “too many” until Lian asks to change it.
- Put pin and regional-list review text in `places.json`, using `popupByFilter` for category-specific copy or images. Keep tasting article reviews in `tastings.json`. Use `hidden` to preserve a place record off the map.
- Give new site photos descriptive names in `photos/` and supply alt text. Keep retained camera originals in `photos/originals/`.
- For data edits, parse the JSON and check the changed records, references and counts. For UI edits, preview with the local HTTP server and check the affected interactions at the relevant screen widths. Run `git diff --check` before handing off.

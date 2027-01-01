# Palau field guides

Interactive checklists for Palau reef life and Palau birds. This is a static HTML, CSS and JavaScript site: no build step, and it is meant to be hosted on GitHub Pages from this repository.

Live URL:

https://aisachiu.github.io/html-palau-reef-guide/

Use the **Reef life** and **Birds** switch in the header. The choice is remembered in the browser and can be linked with `?guide=reef` or `?guide=birds`. `#birds` also opens the bird guide.

## What it does

- Loads the reef catalogue from [`palau.json`](palau.json) and the bird catalogue from [`birds.json`](birds.json) at runtime. Species are not hard-coded in the app.
- Lets you tick what you have seen. Reef ticks and bird ticks are stored separately in `localStorage`, including the date first marked seen. Existing reef checklist data stays under `palau-reef-guide:checklist:v1`.
- Shows a running total overall and per category.
- Offers three views: a full list, a photo list of three cards at a time, and a one-at-a-time detail view.
- Sorts A–Z by default, with Z–A and catalogue order also available.
- Filters by All / Seen / Not seen, plus category and a text search. The bird guide also has an **Endemics only** chip.
- Exports the current guide as JSON or CSV, and imports either format with a choice to merge or replace.
- Reef ticks use a snorkel-mask control. Bird ticks use binoculars. Unseen is an outline; seen is filled and highlighted.
- Bird detail cards show the Palauan name when recorded, a status badge, where to see the bird, and any note. The Palau fruit dove is marked as the national bird.
- If a bird has no photo yet, the site shows a “No photo yet” placeholder.

## Run locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/. The same files work under a project path such as `/html-palau-reef-guide/` because every URL is relative.

## Add a new entry

1. Open `palau.json` or `birds.json` and add an object to the `items` array. Use a unique kebab-case `id`. Include `commonName`, `scientificName`, `category` (one of the ids in `categories`), `categoryLabel`, `idHint`, `image`, and `credit` (`artist`, `license`, `source`, `sourceUrl`).
2. Reef photos go in `images/palau/<id>.jpg`. Bird photos go in `images/birds/<id>.jpg`.
3. Optional: add a smaller thumbnail at `images/palau/thumbs/<id>.jpg` or `images/birds/thumbs/<id>.jpg`. If that file is missing, the list view falls back to the full photo.
4. Bird entries may also include `palauanName`, `status` (`endemic`, `native resident`, `migrant`, or `introduced`), `whereToSee`, `note`, and `nationalBird`. Leave `image` empty if there is no photo yet.
5. Commit and push. GitHub Pages will pick up the new files.

Malformed items (missing `id` or `commonName`, or a duplicate `id`) are skipped and flagged on the page rather than crashing the site.

To regenerate thumbnails after adding photos (optional, needs ffmpeg):

```bash
mkdir -p images/palau/thumbs images/birds/thumbs
for f in images/palau/*.jpg images/birds/*.jpg; do
  dir=$(dirname "$f")
  ffmpeg -y -i "$f" -vf scale=240:-2 -q:v 5 "$dir/thumbs/$(basename "$f")"
done
```

## Checklist files

Export writes every catalogue entry with `guide`, `id`, `commonName`, `scientificName`, `category`, `seen` and `seenDate`. JSON exports also name the guide.

Import accepts:

- JSON in the export shape (`{ "guide": "birds", "items": [ ... ] }`), a bare array of those rows, or a `{ "seen": { "<id>": true } }` map
- CSV with a header row that includes at least `id` (and usually `seen` and `seenDate`)

If a file identifies itself as the other guide, the site switches to that guide and imports there. Older reef files with no guide field import into the guide currently on screen. Unknown ids are ignored. After you pick a file, the site asks whether to merge with ticks already on the device or replace them, then reports how many known entries were imported.

## GitHub Pages

This repository includes `.nojekyll` so Pages serves the files as-is, and a workflow at [`.github/workflows/pages.yml`](.github/workflows/pages.yml) that publishes the site root, including `birds.json` and `images/birds/`.

The deploy workflow asks `actions/configure-pages` to enable Pages with GitHub Actions as the source. If that enablement is refused, the owner can turn Pages on once:

1. Open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.

After Pages is enabled, a push to `main` deploys the site. If you prefer branch publishing instead, set Source to **Deploy from a branch**, branch `main`, folder `/ (root)`. The `.nojekyll` file is enough for that path; the workflow is unused in that mode.

## Photos and credits

Reef photos live at `images/palau/<id>.jpg`. Bird photos live at `images/birds/<id>.jpg`. Credits are stored on each catalogue item and shown on the detail view and the About page. The full credit lists are in [`IMAGE-CREDITS.txt`](IMAGE-CREDITS.txt) for reef life and [`IMAGE-CREDITS-birds.txt`](IMAGE-CREDITS-birds.txt) for birds. Photographs are from Wikimedia Commons or iNaturalist under CC BY, CC BY-SA, CC0 or public domain. CC BY and CC BY-SA require attribution.

A printable four-page reef checklist is included as [`palau-reef-life-checklist.pdf`](palau-reef-life-checklist.pdf).

## Licence

Site code is under the GNU General Public License v3.0; see [`LICENSE`](LICENSE). Photo licences remain those of the original files.

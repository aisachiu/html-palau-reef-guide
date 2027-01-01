# Palau reef life checklist

An interactive snorkelling checklist for Palau reef life. It is a static HTML, CSS and JavaScript site: no build step, and it is meant to be hosted on GitHub Pages from this repository.

Live URL once Pages is enabled:

https://aisachiu.github.io/html-palau-reef-guide/

## What it does

- Loads the species catalogue from [`palau.json`](palau.json) at runtime. Species are not hard-coded in the app.
- Lets you tick what you have seen. Ticks, including the date first marked seen, are stored in the browser’s `localStorage`.
- Shows a running total overall and per category.
- Offers three views: a full list, a photo list of three cards at a time, and a one-at-a-time detail view.
- Sorts A–Z by default, with Z–A and catalogue order also available.
- Filters by All / Seen / Not seen, plus category and a text search.
- Exports the checklist as JSON or CSV, and imports either format with a choice to merge or replace.
- Uses a snorkel-mask control for each tick. Unseen is an outline mask; seen is a filled, highlighted mask.

## Run locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/. The same files work under a project path such as `/html-palau-reef-guide/` because every URL is relative.

## Add a new entry

1. Open `palau.json` and add an object to the `items` array. Use a unique kebab-case `id`. Include `commonName`, `scientificName`, `category` (one of the ids in `categories`), `categoryLabel`, `idHint`, `image` (`images/palau/<id>.jpg`), and `credit` (`artist`, `license`, `source`, `sourceUrl`).
2. Put the photo at `images/palau/<id>.jpg`.
3. Optional: add a smaller thumbnail at `images/palau/thumbs/<id>.jpg`. If that file is missing, the list view falls back to the full photo, so a new entry works with only the one image.
4. Commit and push. GitHub Pages will pick up the new files.

Malformed items (missing `id` or `commonName`, or a duplicate `id`) are skipped and flagged on the page rather than crashing the site.

To regenerate thumbnails after adding photos (optional, needs ffmpeg):

```bash
mkdir -p images/palau/thumbs
for f in images/palau/*.jpg; do
  ffmpeg -y -i "$f" -vf scale=240:-2 -q:v 5 "images/palau/thumbs/$(basename "$f")"
done
```

## Checklist files

Export writes every catalogue entry with `id`, `commonName`, `scientificName`, `category`, `seen` and `seenDate`.

Import accepts:

- JSON in the export shape (`{ "items": [ ... ] }`), a bare array of those rows, or a `{ "seen": { "<id>": true } }` map
- CSV with a header row that includes at least `id` (and usually `seen` and `seenDate`)

Unknown ids are ignored. After you pick a file, the site asks whether to merge with ticks already on the device or replace them, then reports how many known entries were imported.

## GitHub Pages

This repository includes `.nojekyll` so Pages serves the files as-is, and a workflow at [`.github/workflows/pages.yml`](.github/workflows/pages.yml) that publishes the site root.

The deploy workflow asks `actions/configure-pages` to enable Pages with GitHub Actions as the source. If that enablement is refused, the owner can turn Pages on once:

1. Open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.

After Pages is enabled, a push to `main` deploys the site. If you prefer branch publishing instead, set Source to **Deploy from a branch**, branch `main`, folder `/ (root)`. The `.nojekyll` file is enough for that path; the workflow is unused in that mode.

## Photos and credits

Each photo lives at `images/palau/<id>.jpg`. Credits are stored on each catalogue item and shown on the detail view and the About page. The full credit list is also in [`IMAGE-CREDITS.txt`](IMAGE-CREDITS.txt). Photographs are from Wikimedia Commons under CC BY, CC BY-SA, CC0 or public domain. CC BY and CC BY-SA require attribution.

A printable four-page checklist is included as [`palau-reef-life-checklist.pdf`](palau-reef-life-checklist.pdf).

## Licence

Site code is under the GNU General Public License v3.0; see [`LICENSE`](LICENSE). Photo licences remain those of the original Wikimedia Commons files.

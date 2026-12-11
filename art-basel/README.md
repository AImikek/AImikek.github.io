# My Vision of Art Basel 2026

Static gallery for the existing mikek.ai website. The current collection contains 81 generated reinterpretations. Nineteen image-tool rejections are documented in the private source collection, outside this checkout. Original photographs and earlier image versions are preserved there as well.

The homepage card is retained when the managed homepage links refresh. The gallery uses the Pups N Chill image loader and keyboard-navigation helper, with a purpose-built viewer and filters.

## Preview

From the repository root, run `python3 -m http.server 8765 --bind 127.0.0.1`, then visit `http://127.0.0.1:8765/art-basel/`.

## Rebuild

Install Pillow in a local Python environment and run:

```sh
python tools/build-art-basel.py --source /path/to/private/art-basel-studies --allow-unavailable
```

The source directory contains `collection-plan.json` and completed PNGs in `final/`. The build produces three WebP sizes, static HTML cards, descriptive alt text, and viewer data. It refuses unresolved missing images; `--allow-unavailable` skips only documented tool failures. `--partial` is for work-in-progress previews.

The public release permits indexing and includes the canonical `/art-basel/` URL in the existing sitemap. Publish through the existing repository’s main-branch deployment. Original photos and private generation logs are not part of the website.

## Selected revisions

`selected-revisions.json` records the five approved variants. Rebuilds use their preserved source PNGs under `revisions-20261211/` in the private source directory, create versioned preview assets, and use the existing lossless full-size files from `revision-options/images/` in the viewer. Original source PNGs, old web assets, study IDs, and share URLs are preserved.

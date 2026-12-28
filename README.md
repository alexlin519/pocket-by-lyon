# Pocket Editions

[**Open Pocket**](https://alexlin519.github.io/pocket-by-lyon/) · Four small browser apps by lyon. No accounts, ads, runtime packages, or build step.

[![Pocket Editions, two games and two tools](assets/editions.png)](https://alexlin519.github.io/pocket-by-lyon/)

## Play

- **[Postpile](https://alexlin519.github.io/pocket-by-lyon/postpile/)** — clear a desk of illustrated stamps. A narrow color strip shows what’s hiding underneath. Every deal is constructed in reverse from pairs. A bad route can force a redeal, but it never blocks the game.
- **[Moonbuoy](https://alexlin519.github.io/pocket-by-lyon/moonbuoy/)** — place beacons with row, column and four-neighbor constraints. Three board sizes, 180 boards and one solution per board. The hint system identifies an incorrect mark or explains a forced move.

Daily games use the UTC date. Moonbuoy rotates through a 60-board daily pool. Practice games use puzzle numbers. Local storage keeps progress and personal bests for each puzzle. Scores count moves plus three points per hint. Lower is better.

## Make

- **[ExactFrame](https://alexlin519.github.io/pocket-by-lyon/exactframe/)** — move, zoom and rotate a photo within a frame. The JPEG encoder searches quality settings for a file below your KB limit at the exact pixel dimensions.
- **[PageParcel](https://alexlin519.github.io/pocket-by-lyon/pageparcel/)** — order and rotate up to 24 images. Star the pages with fine print to compress other pages first. A small PDF writer embeds JPEG streams and checks the final file size, retrying with smaller settings when needed. Pick natural proportions, A4 or US Letter.

The tools accept JPEG, PNG and WebP. Files are processed in browser memory. They are not sent to a file service. The app includes no analytics. The hosting provider receives ordinary page requests. To work disconnected, download the repository, unzip it and open `index.html` locally.

File limits use decimal bytes. Processing may reduce detail and metadata. Check the preview and your downloaded result, especially fine print. PageParcel produces image-only PDFs and cannot read an existing PDF. Neither tool certifies compliance with any submission rules.

## Check the games

Run `node --test tests/*.cjs` with a recent Node.js release. The tests enumerate legal beacon placements independently and simulate 3,000 stamp deals.

## Credits

Design, code and illustrations by lyon with AI assistance. DM Sans, Fraunces and IBM Plex Mono are bundled locally with their individual font licenses in [assets](assets/).

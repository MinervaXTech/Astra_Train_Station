# Train website

The [public homepage](https://train.sinkalan.com/) opens M10 with ten selectable milestones. [M09 Scene realism](https://train.sinkalan.com/?m=9) remains selectable. [M08 Station materials](https://train.sinkalan.com/?m=8), [M07 Astra Bay Station](https://train.sinkalan.com/?m=7), [M06 Cinematic Coastline](https://train.sinkalan.com/?m=6) and [M05 Scenic train journey](https://train.sinkalan.com/?m=5) retain their games. The first four milestones retain their timeline URLs.

| Resource | Train site |
| --- | --- |
| AWS region | Singapore · `ap-southeast-1` |
| CloudFormation stack | `sinkalan-train-site` |
| Private, versioned S3 bucket | `sinkalan-com-train-site` |
| CloudFront distribution | `E2440ILG3PYFT1` |
| CloudFront preview | [d2vr16yu6ikrjw.cloudfront.net](https://d2vr16yu6ikrjw.cloudfront.net/) |
| Live hostname | `train.sinkalan.com` |
| DNS provider | Cloudflare |
| Certificate | AWS Certificate Manager in `us-east-1`, requested separately |

The [stack template](train-site.yaml) uses CloudFront origin access control. S3 blocks direct public access. The template does not change the main site or DNS. Leave the existing distribution for `sinkalan.com` alone.

## M10 · Cinematic journey · 19 December 2026 MYT

[Open M10](https://train.sinkalan.com/assets/ep01-m10/game.html#bay) · [Window seat](https://train.sinkalan.com/assets/ep01-m10/game.html#window) · [Usage](https://train.sinkalan.com/#usage)

V2 game tag `ep01-m10` points to `9bd51d278a12c52917b10a11928eedfaf4c69b41`. Record tag `ep01-m10-record` points to `48459abce2d9319dc4ecdbc1b8fa692fa1a6ab98`. The website includes five timeline pages, two matching M09 and M10 aisle images, the game HTML and one JavaScript file. The [milestone record](../series/ep01-m10/index.html), source archives and [video](../series/m10-astra-bay.mp4) are in the GitHub repository.

To reproduce from the repository root, run `npm ci` and `npm run build` with the M10 game source. Supply the five prior M09 pages to [the staging script](m10-release.py).

```bash
python3 hosting/m10-release.py . series/m10-preview /tmp/m10-site/prior /tmp/m10-site/site
```

The deployed index.html has SHA-256 `45579a52426eaf1bbfe87c51d7f1691ac8cb6ca89cc73e2054753423d5259716` and S3 version `qWExMHorBk.bBxKJ1kShzZA19zKfG_y4`. CloudFront invalidation `I9AA31EIWF5957VM4Q6GMXZ47W` completed. The nine files and root matched staging. Chrome opened the M10 homepage, M09 comparison, usage details, M01, M08 and M09, reloaded M09 and started a seated ride with V, E and T on M10.

For a rollback, restore these pre-release versions, index last, then invalidate the five pages and root. Existing standalone games stay in place.

| Prior M09 key | S3 version |
|---|---|
| m01.html | `wfjvaLQ8..LPL5J1mdwrwO8w_UFCGldL` |
| m02.html | `cAosTtyRFe8H1iuu8MEMGQCV3453CCdX` |
| m03.html | `vbf8ShnVs614YkRYdw4s5UThS2OhkFPI` |
| m04.html | `B.syR888plm6ECROeno7uKYYz.hcXBvC` |
| index.html | `VhIYJxlMq.XxTSRBBNc5YlO2EYtluS5V` |

## M09 · Scene realism · 18 December 2026 MYT

The [standalone game](https://train.sinkalan.com/assets/ep01-m09/game.html#bay-arrival) uses V2 tag `ep01-m09-release` at `f12f94e08e79a798b1c29a78c3806007698b418c`. That is the recorded game `ep01-m09` (`59c5c96c1c1493530f6b10f06dd736efc8711bc7`) plus one prompt change that shows the T key while the doors are open. The local record tag is `ep01-m09-record`. The usage table counts 24,401,852 development tokens over 1h 56m 51s and excludes the prompt change.

Build `ep01-m09-release` with `npm run build` in V2. Supply the five live M08 HTML pages as the prior directory and an empty output directory for [the staging script](m09-release.py).

```bash
python3 hosting/m09-release.py "../Astra Train Station V2" series/m09-preview /tmp/astra-release-m08/site /tmp/astra-release-m09/site
```

The index.html SHA-256 is `86268bc2337e659302ce7201ca4f2fb539b5316988894e8a351eb6483c68f6ee`, S3 version `VhIYJxlMq.XxTSRBBNc5YlO2EYtluS5V`. To roll back to M08, restore index.html version `pfCK1di3I.O_KreB9WRtmMUTleMxskBQ` and the matching earlier versions of m01.html through m04.html, then refresh those paths.

## M08 · Station materials · 16 December 2026 MYT

The [standalone game](https://train.sinkalan.com/assets/ep01-m08/game.html#bay) uses the bundle from V2 tag `ep01-m08` at `886ce60b78629c28c865185d111c4f396d0ef585`. Its local comparison tag is `ep01-m08-record`. The [usage table](https://train.sinkalan.com/#usage) counts 3,193,392 development tokens over 9m 56s. Compare uses the matched entrance images from the M08 preview.

Build the tagged game with `npm run build` in V2. Use the M07 token update below as the input directory. Supply an empty output directory for [the staging script](m08-release.py).

```bash
python3 hosting/m08-release.py "../Astra Train Station V2" /tmp/astra-usage-full/site /tmp/astra-release-m08/site
```

The public release includes five timeline pages, two comparison images, the game shell and one JS bundle. The index.html SHA-256 is `dedf55cbae91fa5a85deb5d24ddd1368c604417bf72dbbc6edd671f975ac21cf`. Videos, archives, records and source files remain local.

## Timeline update · 16 December 2026 MYT

The [homepage patch](astra-bay-timeline.patch) applies to the five public HTML pages of the prior M05 timeline, with index.html SHA-256 `a696e68e03a2b62e9d0d99ed34c9916dd0a46a05755d1547f3a0f799f384787f`. Run `git apply /path/to/astra-bay-timeline.patch` in that staging folder. It adds two thumbnails under assets and updates index.html and m01.html through m04.html. The new index.html SHA-256 is `9fdc18b8c80d02351d697eabacad44ebb8622c739951d678b0d4fbf33a0c8ddf`. The standalone games at assets/ep01-m06/game.html and assets/ep01-m07/game.html must already be present.

The selector uses #window for M06 and #bay for M07. Compare pairs each with its predecessor. For each future release, test the homepage, Open game link, selector, reload, comparison and usage table as well as the standalone game.

## Token usage update · 16 December 2026 MYT

The [M06](https://train.sinkalan.com/?m=6#usage) and [M07](https://train.sinkalan.com/#usage) summaries extend the existing table. M06 includes 6,567,356 development tokens. M07 includes 9,856,025 recorded development tokens. The original tagged export covers three completed turns with 7,780,174 tokens. A separate [prototype counter summary](../series/m07-prototype.csv) adds 2,075,851 tokens from the interrupted first turn. All 32 unique response counts were checked against the running input, cached input, output and total counters. Duration uses the start and interruption events. Elapsed time runs from 15:20:39.863 through 16:09:33.044 MYT. Cached input counts once. Follow-up checks appear separately.

Run the following from this repository after applying the homepage patch above. Use the staged five HTML pages as input. The script reads the V2 local record tags and writes the five updated pages into a separate directory. Only the HTML pages go to the website. Keep raw logs, CSV files and milestone archives local.

```bash
python3 hosting/add-station-usage.py "../Astra Train Station V2" /tmp/astra-home-usage/prior /tmp/astra-usage-full/site
```

The updated index.html SHA-256 is `5d22a0cf246462a139aa1edcd13b50e044bce527ab8ba3ec8c6bf01ebf031ad3`.

## Earlier release · 14 December 2026 MYT

The live train alias has an issued certificate. Keep both the DNS-only train CNAME to `d2vr16yu6ikrjw.cloudfront.net` and the separate ACM validation CNAME in Cloudflare. Preserve the current `CertificateArn` parameter when updating the stack.

The release comes from tag `ep01-m01-record`, commit `6540bd23f623a0bc9b8c9b0358bc2b068d212b9d`. S3 version `K24MHvKdc4rBEUOVjHsxLIQC7qXh39FF` serves the comparison page. Both game pages, both source archives, usage CSV, milestone JSON, draft patch and checksums are public. The [checksum manifest](../series/ep01-m01/SHA256SUMS) covers the release files. The browser also requests an optional favicon, which this milestone does not include.

For future releases, verify the selected milestone against its record tag and checksums. Publish only the intended public files. Confirm the CloudFront policy permits each required filename. Upload the supporting files first, then `index.html`. Keep versioning enabled. Refresh `/` and all changed CloudFront paths and compare the public bytes to the release. Test the switch between both game versions, movement, source downloads and metrics. To roll back, recover the matching supporting files first, then the corresponding HTML version.

## Previous game-only release

The original deployment used game tag `ep01-m01`, commit `962d6f72eebf20cfaeebc56adce1d6b07d0f252d`. The old asset is retained for cached pages and rollback.

| Key | S3 version | SHA-256 |
| --- | --- | --- |
| `assets/index-CaAuqIa9.js` | `.tLnQcEspDz3a9LAZCe4TRItdItGmhU_` | `bccdd2fd42cd48aa4b9f53ed84e1066fc7ec14fa749a8290a3829940ca925759` |
| `index.html` | `CtJAZxlVoeP6ZmUe2EvDc777t7uBniAp` | `80d8a7bea3eb2867e1d4867519fce9720bb40fcae2697412e0546439fab30b71` |

# Train website

The [public homepage](https://train.sinkalan.com/) opens M08 with eight selectable milestones. [M07 Astra Bay Station](https://train.sinkalan.com/?m=7), [M06 Cinematic Coastline](https://train.sinkalan.com/?m=6) and [M05 Scenic train journey](https://train.sinkalan.com/?m=5) retain their games. The first four milestones retain their timeline URLs.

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

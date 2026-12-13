# Train website

The [public homepage](https://train.sinkalan.com/) is the [Episode 1 milestone comparison](../series/ep01-m01/index.html). Publish the contents of the selected milestone folder at the site root. Building the Vite project alone produces the standalone game.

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

## Current release · 14 December 2026 MYT

The live train alias has an issued certificate. Keep both the DNS-only train CNAME to `d2vr16yu6ikrjw.cloudfront.net` and the separate ACM validation CNAME in Cloudflare. Preserve the current `CertificateArn` parameter when updating the stack.

The release comes from tag `ep01-m01-record`, commit `6540bd23f623a0bc9b8c9b0358bc2b068d212b9d`. S3 version `K24MHvKdc4rBEUOVjHsxLIQC7qXh39FF` serves the comparison page. Both game pages, both source archives, usage CSV, milestone JSON, draft patch and checksums are public. The [checksum manifest](../series/ep01-m01/SHA256SUMS) covers the release files. The browser also requests an optional favicon, which this milestone does not include.

For future releases, verify the selected milestone against its record tag and checksums. Publish only the intended public files. Confirm the CloudFront policy permits each required filename. Upload the supporting files first, then `index.html`. Keep versioning enabled. Refresh `/` and all changed CloudFront paths and compare the public bytes to the release. Test the switch between both game versions, movement, source downloads and metrics. To roll back, recover the matching supporting files first, then the corresponding HTML version.

## Previous game-only release

The original deployment used game tag `ep01-m01`, commit `962d6f72eebf20cfaeebc56adce1d6b07d0f252d`. The old asset is retained for cached pages and rollback.

| Key | S3 version | SHA-256 |
| --- | --- | --- |
| `assets/index-CaAuqIa9.js` | `.tLnQcEspDz3a9LAZCe4TRItdItGmhU_` | `bccdd2fd42cd48aa4b9f53ed84e1066fc7ec14fa749a8290a3829940ca925759` |
| `index.html` | `CtJAZxlVoeP6ZmUe2EvDc777t7uBniAp` | `80d8a7bea3eb2867e1d4867519fce9720bb40fcae2697412e0546439fab30b71` |

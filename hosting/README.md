# Train website

The first deployment on 14 December 2026 MYT uses the approved Episode 1 game from tag `ep01-m01`, commit `962d6f72eebf20cfaeebc56adce1d6b07d0f252d`. No gameplay files changed for deployment.

| Resource | Train site |
| --- | --- |
| AWS region | Singapore · `ap-southeast-1` |
| CloudFormation stack | `sinkalan-train-site` |
| Private, versioned S3 bucket | `sinkalan-com-train-site` |
| CloudFront distribution | `E2440ILG3PYFT1` |
| CloudFront preview | [d2vr16yu6ikrjw.cloudfront.net](https://d2vr16yu6ikrjw.cloudfront.net/) |
| Intended hostname | `train.sinkalan.com` |
| DNS provider | Cloudflare |
| Certificate | AWS Certificate Manager in `us-east-1`, requested separately |

The [stack template](train-site.yaml) uses CloudFront origin access control. S3 blocks direct public access. The template does not change the main site or DNS. Leave the existing distribution for `sinkalan.com` alone.

## HTTPS handoff

The stack starts with the default CloudFront hostname. Keep the DNS-only ACM validation CNAME in Cloudflare for future certificate renewals. After the train certificate is issued, update this stack with its ARN as the `CertificateArn` parameter using the existing template. Verify the distribution lists the alias and serves the game over TLS for that hostname before changing traffic. The final target for the DNS-only `train` CNAME is `d2vr16yu6ikrjw.cloudfront.net`. Check any existing record or wildcard first. No DNS change is made by this stack.

## Published files

| Key | S3 version | SHA-256 |
| --- | --- | --- |
| `assets/index-CaAuqIa9.js` | `.tLnQcEspDz3a9LAZCe4TRItdItGmhU_` | `bccdd2fd42cd48aa4b9f53ed84e1066fc7ec14fa749a8290a3829940ca925759` |
| `index.html` | `CtJAZxlVoeP6ZmUe2EvDc777t7uBniAp` | `80d8a7bea3eb2867e1d4867519fce9720bb40fcae2697412e0546439fab30b71` |

For a fresh build, extract the [approved source ZIP](../series/ep01-m01/after-source.zip) into an empty directory. Run `npm ci`, then `node_modules/.bin/vite build`. Compare the output to these checksums. Release only the approved production assets and HTML. Upload hashed assets first and the entry page last. Retain old hashed assets so cached pages can still load them. The root page uses a 60-second shared cache lifetime. To restore this milestone, recover the matching assets and copy its S3 HTML version as the latest version. Verify both hashes through CloudFront after the cache refreshes.

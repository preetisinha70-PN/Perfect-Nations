# Members-only data (sealed)

Files here are sealed for perfectnations.com and cannot be read from GitHub.

- `site-public-key.pem` is the site's public key, copied from WordPress > Settings > Perfect Nations Live > Members-only data. The private key is made on the site and never leaves it.
- `*.sealed.json` are written by `tools/vault.py` (gzip, AES-256-GCM, the AES key wrapped with RSA-OAEP). The build refuses to write a members-only set in plain form.
- The Live Pages plugin (1.6 and later) opens a set on the site and serves it, at `admin-ajax.php?action=pn_members_data&set=<name>`, only to the Paid Memberships Pro levels listed under `members` in `pages/manifest.json`, and to administrators.

Sets:

| Set | File | Opens for | May download |
|---|---|---|---|
| pipeline | pn-pipeline.sealed.json | Deal Maker Annual (2), Deal Maker Monthly (3), Government Access (5) | Annual (2), Government Access (5) |

If the site's key is ever replaced, copy the new public key here and run the builds again: the old sealed files will not open with the new key.

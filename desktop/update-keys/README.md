# Line Browser update keys (public)

Line Browser installs an update only if its MAR file is signed with one of these keys.
`prepare.sh` builds them into the updater in place of Mozilla's keys.

| File | Use |
|---|---|
| `linebrowser_primary.der` / `.cert.pem` | signs every release (GitHub secret `LINEBROWSER_MAR_KEY`) |
| `linebrowser_secondary.der` / `.cert.pem` | spare key, for replacing the primary one if ever needed |

The private keys are **not** in this repository. Keep them offline and in the
`LINEBROWSER_MAR_KEY` secret only.

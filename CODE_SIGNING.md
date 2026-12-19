# Code signing policy

Line Browser for Windows is **not signed yet**, so Windows can show an "unknown
publisher" warning when you install it. Download it only from
[our releases](https://github.com/line-inc/linebrowser/releases).

The rules below apply once we have a signing certificate.

## What will be signed

Only files built by GitHub Actions from this public repository
(`.github/workflows/desktop.yml`) will be signed: `linebrowser.exe`, its DLLs and the
`LineBrowser-*-Setup-*.exe` installers. Nothing built on a personal computer
will be signed, and no file from another project will be signed as ours.

## Team roles

| Role | Who |
|---|---|
| Committers and reviewers | members of the [line-inc](https://github.com/line-inc) GitHub organisation |
| Approvers (every signing request) | the Line Inc. board |

Every member uses two-factor authentication on GitHub.

## Privacy

Line Browser sends nothing to Line Inc. unless you sign in with a Line account.
See [PRIVACY.md](PRIVACY.md) and https://lineinc.ro/privacy.html.

## Reporting a problem

Security problems: security@lineinc.ro (see https://lineinc.ro/legal.html).

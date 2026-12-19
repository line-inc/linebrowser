# Code signing policy

Line Browser for Windows is going to be signed through **SignPath**:

> Free code signing provided by [SignPath.io](https://about.signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).

## What is signed

Only files built by GitHub Actions from this public repository
(`.github/workflows/desktop.yml`) are signed: `linebrowser.exe`, its DLLs and the
`LineBrowser-*-Setup-*.exe` installers. Nothing built on a personal computer is
ever signed, and no file from another project is signed as ours.

## Team roles

| Role | Who |
|---|---|
| Committers and reviewers | members of the [line-inc](https://github.com/line-inc) GitHub organisation |
| Approvers (every signing request) | the Line Inc. board |

Every member uses two-factor authentication on GitHub and SignPath.

## Privacy

Line Browser sends nothing to Line Inc. unless you sign in with a Line account.
See [PRIVACY.md](PRIVACY.md) and https://lineinc.ro/privacy.html.

## Reporting a problem

Security problems: security@lineinc.ro (see https://lineinc.ro/legal.html).

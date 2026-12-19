# Line Browser everywhere (free channels)

Each folder holds what one store or package manager needs. Versions follow the
GitHub release; update the version and the SHA-256 (from the release's SHA256SUMS)
after each release.

| Channel | Folder | Status | How it goes live |
|---|---|---|---|
| **winget** (Windows) | `winget/` | `winget validate` passes | pull request to github.com/microsoft/winget-pkgs with the `manifests/l/LineInc/LineBrowser/<version>` folder |
| **Scoop** (Windows, portable) | `/bucket/` (repo root) | live after push | `scoop bucket add line https://github.com/line-inc/linebrowser` then `scoop install line/linebrowser` |
| **Chocolatey** (Windows) | `chocolatey/` | ready | free account on community.chocolatey.org, then `choco pack` and `choco push` |
| **AUR** (Arch, LineOS) | `aur/linebrowser-bin/` | built and tested with makepkg | free AUR account with an SSH key, then push the folder to `ssh://aur@aur.archlinux.org/linebrowser-bin.git` |
| **Flathub** (every Linux) | `flathub/` | metainfo and desktop file validate | pull request to github.com/flathub/flathub (new-pr branch); verify the domain `lineinc.ro` for the id `ro.lineinc.LineBrowser` |
| **Microsoft Store** (MSIX) | `desktop/scripts/build.sh` | waits for the Store identity | free individual developer account at storedeveloper.microsoft.com, reserve the name "Line Browser", then set the repository variables `MSIX_IDENTITY_NAME` and `MSIX_PUBLISHER` |
| **SignPath** (signed installer) | `CODE_SIGNING.md` | not approved (19 December 2026) | apply again at signpath.org when the project is better known |

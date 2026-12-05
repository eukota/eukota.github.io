# AGENTS.md

Base instructions for any coding agent working in this repo. Read this first.

## What this is

Darrell Ross's personal website, <https://eukota.github.io>. A static MkDocs site using the Material theme, published to GitHub Pages. Pages are Markdown under `docs/`. One page is a self-contained app: the 3D print quote calculator.

## Layout

| Path | What |
|---|---|
| `docs/` | All site content (Markdown, images, assets). `docs/CNAME` is the custom domain. |
| `mkdocs.yml` | Site config. **The nav is defined here**; a new page must be added to `nav`. |
| `docs/tools/3d-print-calculator.html` | The calculator: one standalone HTML file with inline JS, no build step. Embedded by `docs/services/3d-printing.md` in an iframe. |
| `tools/3d-print-tests/` | Node tests for the calculator. `load.js` runs the page's own script in a vm sandbox. |
| `tools/3d-print-anchor/` | Local pricing research and data. Untracked; do not commit. |
| `.github/workflows/mkdocs-publish.yml` | On push to `main`: `mkdocs build`, then `mkdocs gh-deploy`. |
| `site/`, `logs/` | Build and log output. Gitignored; never edit or commit. |

## Commands

| Command | What |
|---|---|
| `make serve` | Live-reloading site at <http://localhost:8000> (Docker). |
| `make build` | Build the site into `site/` (Docker). |
| `make dockerbuild` | Rebuild the Docker image after changing `Dockerfile` or `requirements.txt`. |
| `make deps` | Install Python deps locally (`pip3 install -r requirements.txt`). |
| `make test` | Calculator tests (node, no dependencies). Output also goes to `logs/3d-test-latest.log`. |
| `make t K=<keyword>` | Run only calculator tests whose name matches. |
| `make watch` | Rerun calculator tests on save. |

Quick look at the calculator without Docker: `python3 -m http.server 8765 --bind 127.0.0.1` from `docs/tools/`, then open `3d-print-calculator.html` (customer view) or `?maker` (owner view).

## Conventions

- **Python deps are pinned** in `requirements.txt` (`mkdocs-material==8.5.11`, etc.). Keep the Dockerfile base image, `requirements.txt` and the CI workflow in step.
- **Page dates:** each page shows "Last update" from git history (`git-revision-date-localized` plugin). CI checks out full history (`fetch-depth: 0`) for this. Do not rewrite history on `main`.
- **Links:** `use_directory_urls: false`, so pages are `page.html` rather than `page/`. Use relative links between pages.
- **Markdown:** admonitions, tabs and `attr_list` are enabled; see `docs/engineering/markdown_sample.md`.
- **Do not invent facts about the owner** (bands, jobs, dates, links). If a link or detail is unknown, leave it out and say so.
- **Pages marked DRAFT** (for example `docs/services/3d-printing.md`) are not final. Do not remove the marker unprompted.

## The 3D print calculator

- Pricing is pure functions inside the HTML file. Defaults live in the `defaults` object near the top of the script, with rates documented in the "How this price is built" section.
- Customer view hides the rates and the owner's cost breakdown. `?maker` shows everything. Do not expose owner-only fields in the customer view.
- Before changing any pricing code, run `make test`. Add a test for any pricing or parsing change.
- Sliced files (`.gcode`, `.bgcode`) are read in the browser; nothing is uploaded. Do not commit customer files or sliced files; tests build synthetic ones.

## Working agreements

- Work on a branch and open a PR; do not push to `main`.
- Keep a PR to one subject. This repo often has unrelated uncommitted edits in the working tree; stage only your own files.
- Do not push, force-push, or open a PR unless asked.
- Verify before saying it works: run `make test` for the calculator, and build the site (`make build`, or `mkdocs build -d <tmp>`) for content or config changes. Report what the output shows.

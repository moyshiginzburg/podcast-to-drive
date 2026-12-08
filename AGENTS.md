# Maintainer notes (for AI agents and the maintainer)

Instructions for changing and releasing this project. Users do not need this file; the README covers installing and using the system.

## Finishing a change
0. Update the version date (format `YYYY-MM-DD`) in its three places:
   - the `Version:` line at the top of `Code.gs`;
   - `footer.version` in `Languages.gs`, in both languages (the Hebrew text is `DD.MM.YYYY`); this is the date shown at the bottom of the management dialog;
   - `index.html`: the version line in the footer of each language (Hebrew `DD.MM.YYYY`, English `YYYY-MM-DD`) and `softwareVersion` in the JSON-LD block.
1. Commit and push to GitHub.
2. `clasp push` – uploads the code to the Apps Script project bound to the public template spreadsheet (`.clasp.json`). Every copy made from then on gets the new code; copies that users already made are never updated.
3. `index.html` is served by GitHub Pages from `main`, so the push in step 1 publishes it.

## Secrets
`Secrets.gs` (the Podcast Index API keys used by the template) is in `.gitignore` but is uploaded by `clasp push`. Push to the template only from a checkout that has `Secrets.gs`: `clasp push` replaces all the project's files, so pushing from a checkout without it removes the keys from the template.

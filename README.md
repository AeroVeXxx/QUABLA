# QUABLA · The Architecture of Knowledge

QUABLA is an interactive knowledge map for mathematics, physics, computer science, and programming. English is the default on your first visit. Use the language selector in the header to switch languages. Your browser remembers your choice. Explore 1,491 topics, 624 articles and 886 topic briefs in English, Ukrainian, Russian, Simplified Chinese, Japanese, and Spanish.

- **Interactive introduction.** QUABLA opens with a short chalkboard animation and three-dimensional chalk orbits. Use **Back**, **Next**, or the chapter selector to explore the subjects, a working pendulum, the topic map, and the olympiad archive. Each drawing is erased before the next one appears. Select the QUABLA logo to revisit the board.
- **Knowledge map and topic tree.** Pan and zoom the map, then hover over or tap a node to see a pulse follow its strongest links. In the tree, find topics by keyword or tag, combine several tags with a discipline, and share the filtered view.
- **Olympiad training.** Gold trophies mark Olympiad topics when you zoom in, focus a topic, or use an Olympiad filter. Under **Olympiads**, select **Mathematics**, **Physics**, or both. You can combine these selections with other disciplines and section filters. Lessons with worked solutions cover geometry, algebra, number theory, combinatorics, and all nine physics sections.
- **Advanced mathematics and physics.** Explore olympiad geometry, higher algebra, experimental methods and university mechanics. Follow the reading paths or open a topic directly from the map. Worked examples and practice problems connect the theory with applications.
- **Articles and reference material.** Explore KaTeX formulas, illustrations, a glossary, cross-disciplinary reading paths, further reading, and practice problems.
- **Interactive labs.** Adjust the parameters for a pendulum, heat conduction, resonance, wave interference, or an RC circuit and see the results on the graphs.
- **Problems.** Browse physics and mathematics by topic, subtopic, or the original tags from the archive. The card header shows the contest, year, round, and problem number. Read the original statement or open the original paper in the same card. Choose a difficulty from 1 to 10 or a range, and filter by year, contest, or country.
- **Library.** Track your reading, save bookmarks, write notes, and organize collections.

## Run locally

### Windows · PowerShell

Clone the repository and open the project folder in PowerShell.

```powershell
git clone https://github.com/AeroVeXxx/QUABLA.git QUABLA
Set-Location -LiteralPath .\QUABLA
```

If you already downloaded the project or extracted it from a ZIP file, open the folder containing `index.html` in PowerShell.

Start the local server with Node.js 22.13 or newer installed.

```powershell
node .\scripts\serve.mjs --port 8080
```

Keep the PowerShell window open while the server runs. Press **Ctrl+C** to stop it. [Open the local map](http://localhost:8080/#/map).

To start the server from any folder, replace `C:\Projects\QUABLA` with the path to your copy of the project.

```powershell
node "C:\Projects\QUABLA\scripts\serve.mjs" --port 8080
```

If port 8080 is already in use, choose another port, such as `--port 8081`, and use it in the local URL.

### macOS and Linux

With Node.js 22.13 or newer installed, run this command from the project folder.

```bash
node scripts/serve.mjs --port 8080
```

The server serves the site and the support API. [Open the local map](http://localhost:8080/#/map).

### Import the olympiad workbook

The public checkout includes 1,000 problems with complete statements, official source links, and solutions in the cards or at the source. It covers 775 physics problems from Fyziklani and Physics Brawl Online and 225 mathematical olympiad or training problems from NZMO and Nemotron-IMO-Bench. These problems are included in the full archive. Find attribution and licenses in the [collection notes](content/problem-open/README.md).

Run `npm ci` once from the project folder to install the archive, PDF, and font tools. The commands use Node.js 22.13 or newer.

```powershell
npm ci
npm run import:problems -- "C:\path\to\Олимпиадные задачи.xlsx"
```

The importer reads the workbook and builds `content/problem-bank/`, including the embedded figures, separate files for statements and solutions, a searchable index, and the counts shown in the introduction. Git excludes the generated directory. The GitHub Pages workflow takes the exported archive from a separate release asset. **Problems** opens the combined archive directly and counts overlapping records once. [Open the local problem archive](http://localhost:8080/#/problems)

Archive texts retain their source language. **Translate** uses a browser language model when available and otherwise opens the text in a translation service on request. Diagrams and scanned pages retain their original lettering. The 10-point difficulty estimate uses a base rating and available round, grade, and problem order. Each card lists its base rating in the details. Training collections show the publication year.

If you have the local PDF collection, add its original pages after importing the workbook. Each PDF's filename should be the SHA-256 of its source URL without the `#page` fragment, followed by `.pdf`.

```powershell
npm run import:problem-pages -- "C:\path\to\pdfs"
```

The site previews these original pages locally. For entries with linked originals, it can open the remote paper or source page in the card when the publisher supports an embedded view. The source link is available in the card.

### Rebuild the open collection and brand fonts

To rebuild the open collection, use a directory with the reviewed `nz-YEAR-ROUND.pdf` papers and `nemotron-imo-bench.jsonl`. The command also reads the locally imported problem bank.

```powershell
npm run build:open-problems -- "C:\path\to\papers"
```

To rebuild the brand fonts, save `Onest[wght].ttf` and `OFL.txt` from the pinned Onest source as `Onest.ttf` and `Onest-OFL.txt` in the same directory. [Pinned Onest source](https://github.com/google/fonts/tree/4c1db3aec83c67dd223dd82a68c039cab30917a9/ofl/onest).

```powershell
npm run build:brand-fonts -- "C:\path\to\onest-source"
```

## GitHub Pages

The GitHub Actions workflow publishes the full problem archive alongside the website using the `problem-archive` release asset.

1. Use the exported `quabla-problem-bank.tar.gz` file, or create it from your existing `content/problem-bank/` directory.

   ```powershell
   npm run pack:problems
   ```

2. In **Releases**, create and publish a release tagged `problem-archive`. Attach `quabla-problem-bank.tar.gz` with that exact filename.
3. Push the project with `.github/workflows/pages.yml`. In **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
4. Under **Actions → Publish QUABLA**, select **Run workflow** on `main`. Later pushes to `main` run the workflow automatically.
5. Open the deployed **Problems** page. The current archive shows **42,919** problems on entry.

The build checks the problem index, solution files and referenced figures before deployment. To create an updated archive at the same local path, run `npm run pack:problems -- --replace`. Replace the release asset and run **Publish QUABLA** again. [GitHub Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

#### Figure audit and recovery

Figure references in statements are checked across the full archive, including the open collection. When a publisher provides an original HTML image, PDF page, or scanned paper, the recovery scripts keep that original page locally and connect the reference in the statement to an in-page viewer. The viewer preserves the source drawing and opens without leaving the problem card.

```powershell
npm run audit:figures
node scripts/recover-problem-pages.mjs
node scripts/recover-problem-html-figures.mjs
node scripts/recover-fykos-figures.mjs
node scripts/recover-ipho-figures.mjs
node scripts/recover-belpho-pdf-figures.mjs
node scripts/recover-unnumbered-problem-pages.mjs
npm run audit:figures
npm run pack:problems -- --replace
```

The audit deliberately reports unresolved references instead of inventing a diagram. Some source records contain a reference but no published image, some publisher pages are unavailable, and some large collections have a gallery whose original figure number is ambiguous. In those cases the card opens the available local gallery or keeps a source link; a dotted reference explains when the source itself has no image. The current audit report is written to `outputs/olympiad-bank/missing-figures-after.json` and records the source and excerpt for every unresolved candidate.

To preview the deployable directory locally, choose a new output directory.

```powershell
npm run build:pages -- ".\outputs\olympiad-bank\quabla-problem-bank.tar.gz" "C:\path\to\pages-output"
```

## Support service

Use **Help** to send a report and attach one PNG, JPEG, or WebP screenshot up to 5 MB. The report appears under **My reports**. Its tracking link can also be opened in another browser. Anyone with that link can read the status and reply, so share it only with the intended recipient.

Reports and screenshots are saved in SQLite at `~/.quabla-support/support.sqlite` by default. Set `QUABLA_SUPPORT_DATA` to a dedicated, private, persistent directory to use another location.

Open [the owner inbox](http://localhost:8080/support-admin/) to view all reports and screenshots, write replies, and change statuses. On first start, the server creates `owner-key.txt` in the private support data directory. Enter its key in the sign-in form. Keep this file in the private directory. Signing out revokes that browser session.

### Public support

Visitors can file and track reports on GitHub Pages. The owner signs into the Railway inbox with the deployment's owner key. [Help and reports](https://aerovexxx.github.io/QUABLA/#/support) · [Owner inbox](https://worthy-trust-production-4cea7f10.up.railway.app/support-admin/).

The repository's `Dockerfile` packages the API and owner inbox. The Railway service uses a volume at `/data`, a public HTTPS domain, and a health check at `/healthz`. Store `QUABLA_SUPPORT_ADMIN_KEY` in Railway service variables as a newly generated 32-byte base64url value. The server takes its port, inbox origin, and data directory from Railway. Deploy server changes with `railway up` against the existing service. [Railway CLI](https://docs.railway.com/cli/up) · [Persistent volumes](https://docs.railway.com/volumes).

For another Docker host, supply `QUABLA_SUPPORT_DATA` on a persistent volume and `QUABLA_SUPPORT_ADMIN_ORIGIN` as the public HTTPS origin. Keep the original `Host` header at the proxy. The default frontend is `https://aerovexxx.github.io/QUABLA/`. To change it, set `QUABLA_PUBLIC_SITE_URL` and, if needed, `QUABLA_SUPPORT_ORIGINS` to a comma-separated list of permitted frontend origins.

If the support domain changes, verify `/healthz` on the new domain, update the `quabla-support-api` meta tag in `index.html` with the new HTTPS API base ending in `/api/support/`, and publish the frontend on GitHub Pages. Local development on `localhost` or a loopback address uses the local support server.

## Navigation

| Page | Route |
| --- | --- |
| Knowledge map | `#/map` |
| Topic tree | `#/map?view=tree` |
| Catalog search | `#/map?view=articles&search=1` |
| Pendulum | `#/lab/pendulum` |
| Heat conduction | `#/lab/heat` |
| Oscillator resonance | `#/lab/resonance` |
| Two-wave interference | `#/lab/interference` |
| Capacitor charging and discharging | `#/lab/rc` |
| Problems | `#/problems` |
| Library | `#/library` |
| Help and feedback | `#/support` |

Use the colored buttons above the map to filter by one or more disciplines. Hover over a topic to see its connections, or tap it on a touch screen. Select the connection count to see the articles connecting the filtered topics. The discipline filters preserve the map position and zoom.

The **Filters** panel contains search, **Sections**, and reading filters. It starts closed and remembers its last state. **Reset** in the **Sections** panel clears the section selection. **All** next to the discipline buttons clears the discipline, section, and Olympiad filters. Search and **Topic list** respect the active filters. Press **Home** to fit the map to the viewport, use the arrow keys to pan, and press **+** or **−** to zoom.

Move the menu to the left or right from the navigation panel or under **Settings → Menu side**.

Select a related label to explore that topic’s connections in place. **More** lists related topics whose labels need extra room. Tap an empty area or use the close button to clear the selection. **Topic articles** opens the full list, and the progress ring opens the unread articles. **In progress** shows topics you have started that still have unread articles. In the topic tree, **All articles** expands the branches and **Collapse all** folds them back up.

Settings and library data live in your browser. You can restore an existing backup from **Settings**.

Use **Help** in the sidebar to search the FAQ, send a report, or check an existing report. The form saves the text draft in your browser.

## Project structure

| Path | Purpose |
| --- | --- |
| [`index.html`](index.html), [`css/`](css) | Entry page, themes, and responsive styles |
| [`js/app.js`](js/app.js) | Routing and navigation |
| [`js/map.js`](js/map.js), [`js/map-topic-plane.js`](js/map-topic-plane.js), [`js/topic-tree.js`](js/topic-tree.js) | Knowledge map and topic tree |
| [`js/reader.js`](js/reader.js), [`js/labs.js`](js/labs.js), [`js/state.js`](js/state.js) | Article reader, interactive labs, and local data |
| [`content/`](content), [`js/data.js`](js/data.js) | Articles, metadata, connections, and reading paths |
| [`assets/`](assets), [`vendor/katex/`](vendor/katex) | Fonts, brand assets, and KaTeX |

The interface uses locally bundled [Golos Text](https://fonts.google.com/specimen/Golos+Text) under the [SIL Open Font License](assets/fonts/golostext-OFL.txt). Japanese and Simplified Chinese use system fonts for their scripts. The Quabla wordmark uses custom letter outlines in [build-quabla-wordmark.mjs](scripts/build-quabla-wordmark.mjs). Run `npm run build:wordmark` to rebuild the WOFF2 file.

Articles use metadata from `catalog.js`, `series.js`, or `lab-series.js`. Some also load a separate body from `content/<discipline>/<id>.json`. Each discipline’s `atlas.js` and `notes.js` contain short lessons with examples and problems. Use article IDs to link related material. Sources for short lessons are in [`content/field-notes.js`](content/field-notes.js), practice resources for other articles are in [`js/learning-resources.js`](js/learning-resources.js), and the Olympiad collection is assembled in [`content/olympiad.js`](content/olympiad.js).

Worked examples in mathematics and physics live in the respective `worked-cases.js` files. After editing text, formulas, or solutions, run `node scripts/update-reading-times.mjs` to refresh the stored reading-time estimates used across the catalog, map, and reader. The Olympiad collection calculates its estimates from the lesson content.

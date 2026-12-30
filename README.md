# Monitoring CDF · EFK Monitoring

Track references to the **Swiss Federal Audit Office (SFAO)** in Swiss parliamentary business, plenary debates, Federal Council messages and reports. The site uses **Monitoring CDF** in French and Italian and **EFK Monitoring** in German.

**Open the monitor** · [Français](https://efk-cdf-sfao.github.io/Parlement/home.html) · [Deutsch](https://efk-cdf-sfao.github.io/Parlement/home_de.html) · [Italiano](https://efk-cdf-sfao.github.io/Parlement/home_it.html)

[Parliamentary objects](https://efk-cdf-sfao.github.io/Parlement/objects.html) · [Debates](https://efk-cdf-sfao.github.io/Parlement/debates.html) · [Statistics](https://efk-cdf-sfao.github.io/Parlement/stats.html) · [Messages](https://efk-cdf-sfao.github.io/Parlement/council.html) · [Reports](https://efk-cdf-sfao.github.io/Parlement/reports.html) · [Federal Council statistics](https://efk-cdf-sfao.github.io/Parlement/council_stats.html) · [Download the data](#published-data)

## What you can explore

- **Parliamentary objects.** Search motions, postulates, interpellations and questions. Filter by council, party, department, topic, legislature or session. See whether the author, the Federal Council or both mentioned the SFAO.
- **Debates.** Read individual contributions from the Official Bulletin and filter them by speaker, party or session. The monitor counts speeches individually, so several entries can relate to the same object.
- **Statistics.** Compare activity by year, party and council. Select a word in the title word cloud to open the corresponding objects. The word cloud follows the selected language and filters.
- **Federal Council messages.** Filter messages by year, dossier status and topic. Search by title, excerpt, message number, audit or motion. Select a title to open the Curia Vista dossier, or follow the PDF link to the page that mentions the SFAO in your selected language. Cards also show the Federal Gazette reference and link to available audits.
- **Federal Council reports.** Search the verified passages, titles, audit numbers and parliamentary references. Filter by year. The report link opens the cited page and identifies the language when a local passage is unavailable.
- **Federal Council statistics.** Switch between Messages and Reports. Tap a year, drag the handles or use the two year selectors. Both tabs and all three languages keep the selected period. The chart highlights the selected years. Select a count, topic, open dossier, audit or parliamentary business to see the corresponding documents and source passages.
- **Political finance.** The TPF label highlights potential references to transparency in political financing from 2020 onward.

The [session calendar](sessions.json) starts with the 50th legislature in November 2015. The home page follows the calendar in all three languages.

- **In session.** The animated Federal Palace appears alongside newly submitted objects and recent debates.
- **After a session.** The session recap stays on the home page for up to 14 days after the session closes. A new session takes priority.
- **Between sessions.** The page shows up to six objects submitted or updated in the last 14 days and up to six speeches delivered during the same period.

All three views end with up to three Federal Council messages or reports in total dated less than one calendar month ago. Each card opens the cited page of the official document. A language code on report cards flags a fallback edition. A pixel-text notice indicates an empty period. The archive links remain available.

<details>
<summary>View a screenshot of the public site</summary>

![SFAO Parliament Monitor public interface](https://github.com/user-attachments/assets/b0748c06-6318-47c2-b879-8b135a524841)

</details>

<details>
<summary>Session coverage and home page animation</summary>

| Legislature | Period | Session codes |
| --- | --- | --- |
| 50th | November 2015 to September 2019 | 5001–5019 |
| 51st | December 2019 to September 2023 | 5101–5122 |
| 52nd | From December 2023 | 5201 onward |

The animation uses the browser's local clock from noon on the first day of a session until noon on the last day. The sky changes throughout the day. Characters and speech bubbles follow the timetable below.

| Day | Characters | Speech bubbles |
| --- | --- | --- |
| Monday | 14:30–15:00 | 15:00–19:00 |
| Tuesday to Thursday | 07:45–08:00 and 14:30–15:00 | 08:00–13:00 and 15:00–19:00 |
| Friday when the session ends | 07:45–08:00 | 08:00–12:00 |
| Other Fridays and weekends | None | None |

</details>

## How updates reach the site

A **Raspberry Pi** collects and validates parliamentary objects, debates and Federal Council messages. **GitHub** stores the published files on `main`. **GitHub Pages** serves the website. Visitors read the published data directly from the site, so the last deployed version remains available if the Pi or Parliament's API is temporarily offline.

1. **Collect.** The Pi runs separate R jobs for objects and debates against the [Swiss Parliament web service](https://ws.parl.ch/) (OWS v1, `https://ws.parl.ch/api/v1/`). The objects job normally reviews the last six months, including committee submissions. The debates job reads recent sessions, council meetings and minutes, then extracts individual speeches. A separate service checks [Fedlex](https://www.fedlex.admin.ch/) for new Federal Council messages and retrieves their topics and initial status from Curia Vista.
2. **Validate.** Each job works on a local copy. Checks cover duplicate identifiers and preservation of existing records. The Pi compares JSON and Excel for objects and debates, and checks all three language editions of new messages. A failed collection leaves the last validated copy in place.
3. **Publish.** A separate service checks for validated changes. It uses a short-lived GitHub App token to commit the relevant files to `main`. An unchanged dataset needs no new commit. A correction to an existing speech can trigger a commit even if the record count stays the same.
4. **Deploy and verify.** A push to `main` triggers [Deploy static content to Pages](.github/workflows/static.yml). The private monitoring dashboard then compares the public JSON files with their counterparts on `main`.

### Raspberry Pi schedule

The Pi uses systemd timers in **Swiss local time** (`Europe/Zurich`, including daylight saving time).

| Task | Schedule |
| --- | --- |
| Parliamentary objects | Every two hours at 10 minutes past the hour, starting at 00:10 |
| Debates during a session | Every three hours at 35 minutes past the hour, starting at 00:35 |
| Debates outside a session | One successful collection per day, normally at 03:35. Later slots can retry if needed. |
| Objects and debates publication check | Every five minutes |
| New Federal Council messages and their topics | Daily at 05:12 |
| Federal Council dossier statuses | Daily at 06:22 |

These are scheduled start times. Collection, validation and Pages deployment take additional time. If the Pi finds no changes, it skips the commit and the site stays on its current deployment.

### What still runs on GitHub Actions

| Workflow | Trigger and purpose |
| --- | --- |
| [Deploy static content to Pages](.github/workflows/static.yml) | Push to `main` or manual dispatch. Publishes the site from the repository. |
| [Update Parliament Data](.github/workflows/update-data.yml) | Manual fallback for federal parliamentary objects. |
| [Update Debates Data](.github/workflows/update-debates.yml) | Manual fallback for federal debates. |
| [Update Cantonal Data](.github/workflows/update-cantons.yml) | Scheduled for 06:00 UTC on the 1st and 15th of each month. Also available manually. |
| [Update Session Codes](.github/workflows/update-session-codes.yml) | Scheduled daily at 07:00 UTC to check for missing codes seven days before a session starts. Also available manually. |

The two federal update workflows have no GitHub cron schedule. Their R scripts, [Recherche_CDF_EFK.R](Recherche_CDF_EFK.R) and [Recherche_Debats.R](Recherche_Debats.R), still use `swissparl`. The Pi has its own OWS collectors, timers, publication service and local copy of the session calendar. When adding future session dates, update the calendar on the Pi as well as [sessions.json](sessions.json).

> **For maintainers**
>
> To redeploy existing files, run **Deploy static content to Pages**. A manual data workflow can write to `main`. Coordinate recovery with the Pi operator first. The publisher checks for unexpected changes to managed files and workflow definitions and can block publication until they are reviewed.

## Published data

| Dataset | Website data | Excel export | Record identifier |
| --- | --- | --- | --- |
| Parliamentary objects | [cdf_efk_data.json](cdf_efk_data.json) | [Objects workbook](Objets_parlementaires_CDF_EFK.xlsx) | `shortId` |
| Debate contributions | [debates_data.json](debates_data.json) | [Debates workbook](Debats_CDF_EFK.xlsx) | `id` |
| Federal Council messages | [council_data.json](council_data.json) | JSON only | `id` (business number) |
| Federal Council reports | [council_reports.json](council_reports.json) | JSON only | `id` (report reference) |

The objects and debates JSON files contain a `meta` object and an `items` array. Use the **debates JSON** for historical analysis. The debates workbook covers the sessions examined in the latest run, so its row count can be smaller than the archive. [new_ids_debates_tracking.json](new_ids_debates_tracking.json) tracks recently added contributions.

### Federal Council reports

The initial [report inventory](council_reports.json) contains 74 reports identified for 2015–2026. It combines Federal Gazette references with full texts from Parliament, the Federal Chancellery and federal offices. Coverage outside Fedlex is partial. A separate Raspberry Pi service checks Fedlex and ten federal office indexes at 07:12 Zurich time. The French reference documents and their parliamentary copies are rechecked over a seven-day rotation.

When publication is enabled, the reports service adds verified reports to `council_reports.json` on `main`. It checks the official document, date, reference, excerpt and page, and looks for German and Italian editions. Unclear matches, conflicting references and changes to existing documents require review. A scan with no additions creates no commit. The home page, report archive and Reports tab in the statistics read the same JSON file.

Reports are counted once across translations, multiple passages and joint responses to several parliamentary requests. Some entries only have a publication year or month. They appear in annual totals and are excluded from the rolling one-month home feed. The title is localized for navigation. The excerpt, page and source document always use the same edition. The Italian list identifies French passages where Italian evidence was unavailable.

### Federal Council messages

The original 2015–2026 inventory covers 766 French full texts, excluding 45 notices that only refer to an external document. Each of the 103 retained messages was checked against the German and Italian editions. Annual reports on motions and postulates fall outside this inventory.

**New messages.** The Pi checks new Federal Gazette references against the inventory. It reads the French, German and Italian PDFs and checks that the business number agrees and the SFAO appears in all three editions. Ambiguous cases are flagged for review. The `messages` array stores one record per business number, with a title, excerpt, Federal Gazette reference and PDF page for each language.

**Topics and statuses.** Each record maps Curia Vista topic IDs (`Tags`) to translated labels (`TagNames`) in `topics`. A message can appear under several topics. Switching languages keeps the selected topic. The Pi refreshes dossier statuses through OWS and can fall back to Curia Vista.

**Update dates.** The date beside the sort button shows the latest change to either the Fedlex inventory (`asOf`) or dossier statuses (`statusAsOf`). The Fedlex date also appears below the list. A check that finds no changes leaves the dates unchanged.

**Statistics.** The message share divides the number of messages mentioning the SFAO by the total number of full texts reviewed over the same inclusive period (`reviewedByYear`). Open dossiers reflect the most recent status in Curia Vista. A message can have several topics and counts once per topic. The report inventory covers known documents mentioning the SFAO. Its coverage does not support a share of all reports. Each tab counts a document, audit number or parliamentary business once per period, regardless of the number of passages or translations.

### How mentions are identified

The collectors use language-specific patterns for the office's name and abbreviations, including **CDF** in French and Italian and **EFK** in German. For objects, the search covers titles, submitted texts, statements of reasons and Federal Council replies. For debates, it covers the text of each speech.

The filters exclude known ambiguous references, such as the Finance Committees (`CdF`). Automated matching can still miss a reference or include an unrelated one. Consult the original parliamentary record when interpreting a match.

## Checking an update

The private dashboard separates collection, publication and deployment. A successful collection can appear before GitHub receives a change or Pages serves it.

| Dashboard label | Meaning |
| --- | --- |
| **Planifié sur le Pi** | A recent check confirmed that the collection timers are active. |
| **Contrôles OK** | The local data checks passed. |
| **Aucun changement** | The comparison found no change requiring a commit. |
| **Mise à jour envoyée** | The Pi confirmed a push to `main`. |
| **Conforme à main** | The checked public data matched `main` at the last website check. |

Open **CDF** to check objects and debates separately. The Federal Council section shows the Fedlex scan, cases awaiting review and the dossier status check. If a change is on `main` but missing from the website, check the [Pages workflow runs](https://github.com/EFK-CDF-SFAO/Parlement/actions/workflows/static.yml) before starting another collection.

## Run the website locally

The website uses static HTML, CSS, JavaScript and the published JSON files. With Git and Python 3 installed, run the following commands.

```bash
git clone https://github.com/EFK-CDF-SFAO/Parlement.git
cd Parlement
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000/home.html](http://127.0.0.1:8000/home.html). You can work on the site without R, a Parliament API key or access to the Pi. Keep API credentials, GitHub App private keys and private dashboard configuration outside the repository.

## Install the web app

Open the public site in Safari on iPhone or iPad and choose **Share → Add to Home Screen**. In Chrome or Edge, use the browser's installation option. The [web app manifest](manifest.json) provides shortcuts to objects, debates and statistics. The [service worker](sw.js) tries the network first and can serve previously cached pages and data offline.

## License

See [LICENSE.txt](LICENSE.txt) for the license text included in this repository.

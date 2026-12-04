# OpenAI Student Collective at Brainware University

The community website for the Brainware University chapter in Kolkata. Students can explore the workshop and studio timeline, meet the campus leads and builders, and open live demos of student projects. Each project credits its builder and links to their profile in the chapter directory.

[Explore the chapter calendar on Luma](https://luma.com/openai-collective-brainware)

## Run locally

Download or clone the repository, then open a terminal in the folder containing this README. The website uses plain HTML, CSS and JavaScript. The optional preview server uses the Python 3.9+ standard library.

**Windows** — double-click **Start-local.cmd**, or run it in PowerShell.

```powershell
.\Start-local.cmd
```

**macOS or Linux** — start the same server with Python.

```sh
python3 run_local.py
```

The launcher opens the site in your browser and prints its address. By default it uses `http://127.0.0.1:4173/`. If that port is busy, use the address printed in the terminal. Press **Ctrl+C** to stop the server. Pass `--no-browser` to the Python script to start it without opening a tab.

For a browser-only preview, open **site/index.html** from the downloaded folder. Keep the rest of `site/` alongside it so the browser can load the photos, fonts and scripts. The chapter pages work offline. Live demos, WhatsApp, Luma and LinkedIn open on their respective services.

## Project layout

- [Start-local.cmd](Start-local.cmd) and [run_local.py](run_local.py) start the local preview.
- [site/](site/) contains the website and its editable source.
  - [index.html](site/index.html) defines the page sections, navigation, upcoming-event announcement and footer.
  - [data/content.js](site/data/content.js) holds the chapter records and community links.
  - [scripts/](site/scripts/) contains the directory and photo reel renderer, interactive globe, navigation, welcome screen and scroll transitions.
  - [styles/](site/styles/) contains the site-wide stylesheet and component styles for the archive and directory, reel, mobile globe, welcome screen and scroll transitions.
  - [assets/](site/assets/) holds the university wordmark and chapter photos. Its [builders/](site/assets/builders/), [events/](site/assets/events/), [projects/](site/assets/projects/) and [fonts/](site/assets/fonts/) folders hold portraits, event media, demo screenshots and bundled typefaces.

## Update chapter content

Edit `window.chapterContent` in [site/data/content.js](site/data/content.js). Store media under `site/assets/` and use paths relative to `site/`, such as `assets/projects/formready.webp`. Give each photo or screenshot descriptive `imageAlt` text.

| To update | What to change |
| --- | --- |
| Community links | Set `communityUrl` for the WhatsApp invite and `calendarUrl` for Luma. Update the corresponding fallback links in `index.html` too. |
| Past events | Add an entry to `events` with its title, type, ISO date (`YYYY-MM-DD`), time in IST, poster in `image` and event URL in `link`. The timeline sorts entries by date. |
| Attendance | Put the recorded check-in count in `checkedIn`. Use `0` for a verified zero and `null` for an unknown count. An optional `attendanceLabel` can explain how attendance was tracked for an online session. |
| Upcoming events | Edit the `upcoming` section in `index.html` when the chapter announces its next event. |
| Campus in Motion | Add featured photos to `campusPhotos` with captions and credits. The reel also draws from the first three documentary photos in each event’s `photos` array. |
| Campus leads and builders | Update names, portraits and profile links in `leads` or `builders`. Leads use `role` and `link`. Builders use a stable `id`, `linkedin` and `email`. |
| Student projects | Add the title, live demo URL in `link` and an 8:5 homepage screenshot in `image`. List the builder names in `builders` and their matching directory IDs in `builderIds`, in the same order. Those IDs let a visitor open the correct builder profile from the project. |

Refresh the local preview after editing. Check that the new media loads, the demo opens and each project credit selects the intended builder.

## Sources and credits

The chapter supplied its event materials and showcase workbook. The timeline uses Luma event posters and recorded check-ins. Project and builder credits follow the showcase submissions. Sourav’s portrait comes from a chapter photograph. Sujal’s portrait and the builder portraits come from their LinkedIn profiles.

The About section includes a supplied Student Collective group photograph and a global program photograph by **Selina Pan Photography**, featured by the [OpenAI Student Collective](https://openai.com/student-collective/).

Brainware University published recaps of the [workshop](https://www.brainwareuniversity.ac.in/news-events/openai-workshop/sdg-type/04-quality-education/), [studio session](https://www.brainwareuniversity.ac.in/news-events/openai-studio-session/sdg-type/04-quality-education/) and [campus showcase](https://www.brainwareuniversity.ac.in/news-events/openai-student-collective-showcase-2026/sdg-type/04-quality-education/).

The globe uses public-domain [Natural Earth land geometry](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson). Typeface credits and license terms are bundled with [Space Grotesk](site/assets/fonts/Space-Grotesk-OFL.txt) and [Instrument Serif](site/assets/fonts/Instrument-Serif-OFL.txt).

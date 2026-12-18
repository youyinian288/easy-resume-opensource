# EasyResume Templates & Regional Compliance Reference

## Built-In Templates (17 Total)

### General & ATS Templates (11)

| `templateId` | Region | ATS Friendly | Best Use Case |
| --- | --- | --- | --- |
| `classic` | `general` | Yes | Universal single-column ATS layout; default for tech, finance, corporate |
| `jakes-latex` | `general` | Yes | Jake's Engineering LaTeX-inspired dense single-column SWE/CS resume |
| `career-hybrid` | `general` | Yes | Skills-first hybrid layout for career changers & cross-functional roles |
| `minimalist` | `general` | Yes | Clean generous-whitespace single-column layout for product, design, frontend |
| `timeline` | `general` | Yes | Vertical timeline highlighting continuous career progression |
| `editorial` | `general` | Yes | Serif editorial header with clean single-flow content for brand & content roles |
| `swiss` | `general` | Yes | International Typographic Style grid with bold typographic contrast |
| `modern` | `general` | No (two-column) | High-density two-column layout with sidebar skills & contact |
| `left-right` | `general` | No (two-column) | Balanced left-right split for senior profiles and visual scannability |
| `elegant` | `general` | No (visual) | Refined serif typography for consulting, management, academia |
| `creative` | `general` | No (visual) | Expressive color and framing for design, media, and creative roles |

### Regional Standard Templates (6)

| `templateId` | Region | Document Kind | Standard / Notes |
| --- | --- | --- | --- |
| `jp-rirekisho` | `jp` | `resume` | Japanese MHLW / JIS Rirekisho (furigana, nearest station, 3:4 photo, Wareki/Seireki) |
| `jp-shokumukeirekisho` | `jp` | `resume` | Japanese Shokumukeirekisho (reverse-chronological, chronological, career formats) |
| `de-lebenslauf` | `de` | `resume` | German Tabellarischer Lebenslauf (optional photo, signature & date footer) |
| `de-anschreiben` | `de` | `cover-letter` | German DIN 5008 business cover letter (merges into Bewerbungsmappe PDF) |
| `fr-cv` | `fr` | `resume` | French modern CV (languages CEFR, photo optional) |
| `fr-lettre-motivation` | `fr` | `cover-letter` | French Lettre de motivation (merges into Dossier de candidature PDF) |

## Regional Compliance Modes (`globalSettings.complianceMode`)

| `complianceMode` | Default Page Size | Photo Policy | Key Regional Rules |
| --- | --- | --- | --- |
| `standard` | `A4` | Optional | General international default |
| `us-ats` | `LETTER` | Hidden | Hides photo, birthDate, gender, nationality, marital status; single-column recommended |
| `ca-resume` | `LETTER` | Hidden | Canadian ATS standard; hides protected demographic fields |
| `uk-cv` | `A4` | Hidden | UK 2-page CV convention; no photo or birthDate |
| `au-resume` | `A4` | Hidden | Australian resume convention; no photo, referees optional |
| `sg-resume` | `A4` | Hidden | MOM/TAFEP-aware Singapore CV; supports `workAuthorization` |
| `jp-jis` | `A4` / `B5` | Shown (3:4) | Supports `furigana`, `nearestStation`, `jpRirekishoPreset`, `jpCalendarMode`, `jpShokumuFormat` |
| `de-din` | `A4` | Optional | German DIN 5008 & Lebenslauf conventions; supports Bewerbungsmappe packet |
| `fr-cv` | `A4` | Optional | French CV & Lettre de motivation conventions; supports CEFR language levels (`A1`–`C2`) |

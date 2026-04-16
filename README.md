<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/assets/documentation/hero-dark.svg" />
    <img src="src/assets/documentation/hero-light.svg" alt="Gefüge. Built to be rebuilt. The 64 platforms of a concert room sink and rise from one layout into the next." width="100%" />
  </picture>
  <br /><br />
  <div>
    <img alt="Astro" src="https://img.shields.io/badge/Astro-%23BC52EE?style=flat&logo=astro&logoColor=white" />
    <img alt="ESLint" src="https://img.shields.io/badge/ESLint-%234B32C3?style=flat&logo=eslint&logoColor=white" />
    <img alt="GSAP" src="https://img.shields.io/badge/GSAP-%230AE448?style=flat&logo=gsap&logoColor=white" />
    <img alt="pnpm" src="https://img.shields.io/badge/pnpm-%23F69220?style=flat&logo=pnpm&logoColor=white" />
    <img alt="Prettier" src="https://img.shields.io/badge/Prettier-%23F7B93E?style=flat&logo=prettier&logoColor=black" />
    <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind%20CSS-%2306B6D4?style=flat&logo=tailwindcss&logoColor=white" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-%233178C6?style=flat&logo=typescript&logoColor=white" />
    <img alt="Vercel" src="https://img.shields.io/badge/Vercel-%23000000?style=flat&logo=vercel&logoColor=white" />
  </div>
  <br />
</div>
<br />

Gefüge is German for the way separate parts lock into one whole. Here it is a concert hall in Basel whose second room, the Fugenraum, stands on 64 oak-and-steel platforms. Before every concert they lock into a new layout, so nobody hears the same room twice. This repository is the hall's website, and the website is built on the same idea.

> [!NOTE]
> Gefüge is a concept. The hall, its ensemble, its concerts and its prices are invented, so no ticket here opens a real door.

## Table of Contents

| Section                                         | What it covers                                  |
| :---------------------------------------------- | :---------------------------------------------- |
| [Website Overview](#website-overview)           | Every page, and what a visitor can do there     |
| [Room Layouts](#room-layouts)                   | The twelve layouts the whole site is drawn from |
| [How It Works](#how-it-works)                   | How a few numbers become a room                 |
| [Motion](#motion)                               | The one movement every page shares              |
| [Colour and Typography](#colour-and-typography) | The palette and the typefaces                   |
| [Getting Started](#getting-started)             | Prerequisites, installation and commands        |
| [Technology Stack](#technology-stack)           | The tools, and the part each one plays          |
| [Project Structure](#project-structure)         | The repository, file by file                    |
| [Acknowledgements](#acknowledgements)           | The photographers and the typefaces             |
| [Contribution](#contribution)                   | How to suggest a change                         |
| [License](#license)                             | The terms of use                                |

## Website Overview

<img src="src/assets/documentation/site-preview.webp" alt="Six pages of the website fitted together: Home, Programme, Rooms, Journal, Press and the concert Lichtbogen" width="100%" />

Six of the pages, joined the way the platforms are: the Rooms page locks into the curved edge that the Home page already has. These are real screens, and each one is worth a visit for its own reason.

| Page          | What happens there                                                                                            | Code                                                             |
| :------------ | :------------------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------- |
| **Home**      | The room is rebuilt as you scroll, and the next concert waits on the first screen.                            | [`home`](src/sections/home)                                      |
| **Programme** | 38 evenings, month by month, each with its layout and its price.                                              | [`programme`](src/sections/programme)                            |
| **Concert**   | The running order, the players, a seat plan with a price for every platform, and a calendar file to download. | [`concert`](src/sections/concert)                                |
| **Rooms**     | The Grosser Saal, which never moves, and the Fugenraum, which never stays the same.                           | [`rooms`](src/sections/rooms)                                    |
| **Ensemble**  | The twelve resident players, their commissions and their open rehearsals.                                     | [`ensemble`](src/sections/ensemble)                              |
| **Tickets**   | Prices ring by ring, the season Abo, and a basket that adds up as you choose.                                 | [`tickets`](src/sections/tickets)                                |
| **Visit**     | The way there by tram, ferry, bike or car, and the step-free way to your seat.                                | [`visit`](src/sections/visit)                                    |
| **Journal**   | Twelve essays, rehearsal diaries and layout notes, with a table of contents that follows the reader.          | [`journal`](src/sections/journal), [`story`](src/sections/story) |
| **Press**     | Photographs, texts and logos, each one a download or a single click to copy.                                  | [`press`](src/sections/press)                                    |

Some of the work happens where nobody looks:

- **The season never ends.** The dates roll forward on every visit, so the programme always opens next month and never looks out of date.
- **The basket needs no server.** It writes the order as an email to the box office, and nothing is sold or stored.
- **Search engines get a programme too.** Concerts are marked up as events and stories as articles, and every page has its own sharing card.

## Room Layouts

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="src/assets/documentation/layouts-dark.svg" />
  <img src="src/assets/documentation/layouts-light.svg" alt="The twelve layouts of the Fugenraum, from Long stage to Terrace, each one sinking to the floor and being rebuilt in turn" width="100%" />
</picture>

These are all twelve layouts of the Fugenraum. White platforms are seats, citron ones are the stage, and the vermilion one is yours. The marks work like a small alphabet: once you know that `L07` is played in the round and `L11` down a corridor, you can read the whole season at a glance. The drawing follows one tile from layout to layout, and the room under it sinks to the floor and is built again.

## How It Works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="src/assets/documentation/how-it-works-dark.svg" />
  <img src="src/assets/documentation/how-it-works-light.svg" alt="The nine heights in a layout file raise the nine platforms of the mark, and the full room of 64 platforms stands on the concert page" width="100%" />
</picture>

No layout on the site is a picture. Each one is a small file in [`src/content/layouts`](src/content/layouts) that says how high every platform stands, which of them are the stage, and where you sit. This is the start of `l07-in-the-round.json`:

```json
{
  "code": "L07",
  "name": "In the round",
  "mark": {
    "heights": [
      [26, 36, 26],
      [36, 46, 36],
      [26, 36, 26]
    ],
    "stage": [[1, 1]],
    "seat": [2, 0]
  }
}
```

1. **The file** holds a 3 by 3 `mark` for the lists and an 8 by 8 `plan` for the full room. Astro checks its shape at build time.
2. **The projection** in [`src/lib/isometric.ts`](src/lib/isometric.ts) turns every height into the three faces of a platform.
3. **The components** [`mark.astro`](src/components/brand/mark.astro) and [`plan.astro`](src/components/brand/plan.astro) draw them as SVG.

Change one number, and every page that shows the layout is rebuilt with it.

## Motion

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="src/assets/documentation/motion-dark.svg" />
  <img src="src/assets/documentation/motion-light.svg" alt="The house ease as a curve. A dot runs along it while one platform makes the same move: up, a little too far, then locked." width="100%" />
</picture>

A platform rises, goes a little too far, and settles into place. The drawing shows it three times slower than the site plays it. That movement is a single ease, `lock`, and it lasts 0.64 seconds unless a scene asks for something else. It is written once, in [`src/lib/gsap.ts`](src/lib/gsap.ts):

```ts
CustomEase.create("lock", "M0,0 C0.18,0 0.12,1.06 0.5,1.04 0.7,1.02 0.8,1 1,1");
gsap.defaults({ ease: "lock", duration: 0.64 });
```

Headings, cards and photographs move by the same rule, so the pages feel like one building. Readers who ask their system for less motion get the finished page straight away, with the browser's own scrolling.

## Colour and Typography

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="src/assets/documentation/material-dark.svg" />
  <img src="src/assets/documentation/material-light.svg" alt="Paper, ink, citron and vermilion standing as four columns, beside Host Grotesk, Bodoni Moda and Geist Mono" width="100%" />
</picture>

Every colour has one job, and so does every typeface. The same four colours draw the platforms and set the pages, so citron on a platform and citron on a page say the same thing: look here.

| Colour        | Value     | Its job                                          |
| :------------ | :-------- | :----------------------------------------------- |
| **Paper**     | `#F2EFE7` | The ground everything stands on                  |
| **Ink**       | `#121833` | The words, and the room at night                 |
| **Citron**    | `#ECE77A` | The stage, and whatever matters most on a screen |
| **Vermilion** | `#E5482C` | Your seat, and very little else                  |

**Host Grotesk** speaks in the headings and the text. **Bodoni Moda** takes one word in a heading and sings it in italics. **Geist Mono** reads out the codes, dates and labels. All of them are theme tokens in [`src/styles/global.css`](src/styles/global.css).

## Getting Started

The following steps set up the project for local development.

### Prerequisites

- **[Node.js 24](https://nodejs.org/)** (24.14.1 or newer) - Builds the website and runs its tooling.
- **[pnpm 10.28.0+](https://pnpm.io/)** - The package manager the lockfile is written for. Install it with `npm install -g pnpm`.
- **[Git](https://git-scm.com/downloads)** - Clones the repository.

### Installation

```bash
git clone https://github.com/neilivanorencia/gefuege.git
cd gefuege
pnpm install
pnpm dev
```

Open [http://localhost:4321](http://localhost:4321) and the doors are open. There are no environment variables to set.

### Commands

| Command            | What it does                                                   |
| :----------------- | :------------------------------------------------------------- |
| `pnpm dev`         | Starts the development server at `localhost:4321`              |
| `pnpm build`       | Builds the static website to `./dist/`                         |
| `pnpm preview`     | Shows that build locally, before deploying                     |
| `pnpm check`       | Runs the Astro and TypeScript diagnostics                      |
| `pnpm lint`        | Lints the project with ESLint                                  |
| `pnpm format`      | Formats the project with Prettier                              |
| `pnpm knip`        | Finds unused files, exports and dependencies                   |
| `pnpm quality`     | Runs every check in turn without changing a file               |
| `pnpm quality:fix` | Fixes linting and formatting first, then runs the other checks |

## Technology Stack

| Tool                                                                                                   | Role                                                                                                                   |
| :----------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------- |
| **[Astro](https://astro.build)**                                                                       | Conducts. It turns the concerts, layouts, players and stories into typed collections, and every page into static HTML. |
| **[TypeScript](https://www.typescriptlang.org)**                                                       | Keeps everyone in time, on Astro's strictest settings.                                                                 |
| **[Tailwind CSS](https://tailwindcss.com)**                                                            | Dresses the hall, with the colours, type and spacing defined as theme tokens.                                          |
| **[GSAP](https://gsap.com)**                                                                           | Moves the platforms, with ScrollTrigger, SplitText, Flip and CustomEase.                                               |
| **[Lenis](https://lenis.dev)**                                                                         | Smooths the scrolling, and rests when reduced motion is on.                                                            |
| **[Iconoir](https://iconoir.com)**                                                                     | Draws the icons, delivered through Iconify.                                                                            |
| **[ESLint](https://eslint.org)**, **[Prettier](https://prettier.io)** and **[Knip](https://knip.dev)** | Tune the instruments: code quality, formatting, and nothing left unused.                                               |
| **[Lefthook](https://lefthook.dev)**                                                                   | Checks at the stage door, before every commit and every push.                                                          |
| **[Vercel](https://vercel.com)**                                                                       | Opens the doors. The static build is made to be hosted there.                                                          |

The full list, with versions, is in [`package.json`](package.json).

## Project Structure

Pages stay thin and pass the work to `src/sections`, where each section keeps its markup and its animation side by side. Concerts, layouts, players and stories live in `src/content`, and anything shared is in `src/lib`.

<details>
  <summary>Open the project structure</summary>

```plaintext
└── 📁.claude
    └── 📁hooks
        └── 📁lib
            ├── exec.ts
            ├── io.ts
            ├── paths.ts
            ├── shell.ts
            ├── state.ts
            ├── types.ts
        └── 📁post-tool-use
            ├── quality.ts
        └── 📁pre-tool-use
            ├── guard-shell.ts
        └── 📁stop
            ├── verify.ts
        ├── config.ts
        ├── run.ts
        ├── tsconfig.json
    ├── settings.json
└── 📁.vscode
    ├── extensions.json
    ├── settings.json
└── 📁public
    └── 📁press
        ├── gefuege-logo-on-ink.png
        ├── gefuege-logo-on-ink.svg
        ├── gefuege-logo.png
        ├── gefuege-logo.svg
    ├── apple-touch-icon.png
    ├── favicon.svg
└── 📁src
    └── 📁assets
        └── 📁concerts
            ├── lichtbogen.jpg
        └── 📁documentation
            ├── hero-dark.svg
            ├── hero-light.svg
            ├── how-it-works-dark.svg
            ├── how-it-works-light.svg
            ├── layouts-dark.svg
            ├── layouts-light.svg
            ├── material-dark.svg
            ├── material-light.svg
            ├── motion-dark.svg
            ├── motion-light.svg
            ├── site-preview.webp
        └── 📁ensemble
            ├── open-probe.jpg
            ├── player-01.jpg
            ├── player-02.jpg
            ├── player-03.jpg
            ├── player-04.jpg
            ├── player-05.jpg
            ├── player-06.jpg
            ├── player-07.jpg
            ├── player-08.jpg
            ├── player-09.jpg
            ├── player-10.jpg
            ├── player-11.jpg
            ├── player-12.jpg
            ├── soloist.jpg
        └── 📁journal
            ├── at-the-desk.jpg
            ├── between-takes.jpg
            ├── from-the-balcony.jpg
            ├── shared-stand.jpg
            ├── string-section.jpg
            ├── violists.jpg
        └── 📁og
            └── 📁journal
                ├── aiko-mori-three-corners.jpg
                ├── four-hours-nine-people.jpg
                ├── islands.jpg
                ├── lea-brunner-first-sketch.jpg
                ├── mira-okonkwo.jpg
                ├── one-year-on-the-klybeckquai.jpg
                ├── probe-week-three.jpg
                ├── standing-floor.jpg
                ├── the-night-of-the-fog.jpg
                ├── twelve-layouts-one-room.jpg
                ├── what-a-grain-warehouse-knows.jpg
                ├── why-we-print-the-layout.jpg
            └── 📁programme
                ├── bach-taken-apart.jpg
                ├── birdsong.jpg
                ├── brass-in-the-balconies.jpg
                ├── clockwork.jpg
                ├── duo-halde.jpg
                ├── ensemble-faltung.jpg
                ├── folds.jpg
                ├── hand-to-hand.jpg
                ├── kollektiv-ost.jpg
                ├── late-feedback.jpg
                ├── late-low-end.jpg
                ├── late-static.jpg
                ├── late-summer-static.jpg
                ├── lichtbogen.jpg
                ├── midwinter-in-the-round.jpg
                ├── mozart-in-pieces.jpg
                ├── night-music.jpg
                ├── night-shift.jpg
                ├── open-probe-glass.jpg
                ├── open-probe-seam.jpg
                ├── open-probe-still-water.jpg
                ├── open-probe-undertow.jpg
                ├── quartets-in-turn.jpg
                ├── quatuor-lumen.jpg
                ├── reich-in-phase.jpg
                ├── rooms-within-rooms.jpg
                ├── schubert-slowly.jpg
                ├── seasons-end.jpg
                ├── sounds-in-pieces.jpg
                ├── spring-etudes.jpg
                ├── stravinsky-close-up.jpg
                ├── the-long-note.jpg
                ├── tide-tables.jpg
                ├── trio-nordlys.jpg
                ├── twelve.jpg
                ├── undertow.jpg
                ├── voces-rheni.jpg
                ├── winter-canons.jpg
            ├── default.jpg
            ├── ensemble.jpg
            ├── journal.jpg
            ├── press.jpg
            ├── programme.jpg
            ├── rooms.jpg
            ├── tickets.jpg
            ├── visit.jpg
        └── 📁rooms
            ├── foyer.jpg
            ├── hall-stage.jpg
            ├── hall.jpg
        └── 📁tickets
            ├── violist.jpg
    └── 📁components
        └── 📁blocks
            ├── abo-ticket.astro
            ├── evening-row.astro
            ├── index-item.astro
            ├── month-card.astro
            ├── stat-bubble.astro
            ├── story-card.astro
            ├── story-card.ts
            ├── story-date.astro
            ├── ticket-row.astro
        └── 📁brand
            ├── mark.astro
            ├── pictogram.astro
            ├── plan.astro
            ├── wordmark.astro
        └── 📁layout
            ├── base-head.astro
            ├── footer.astro
            ├── header-link.astro
            ├── header.astro
            ├── loader.astro
            ├── loader.ts
            ├── navigation-menu.astro
            ├── navigation-menu.ts
        └── 📁ui
            ├── button.astro
            ├── chip.astro
            ├── cursor.astro
            ├── field.astro
            ├── filter-chip.astro
            ├── icon.astro
            ├── photo-wash.astro
            ├── photo.astro
            ├── section-edge.astro
            ├── tag.astro
    └── 📁config
        ├── navigation.ts
        ├── site.ts
    └── 📁content
        └── 📁concerts
            ├── bach-taken-apart.md
            ├── birdsong.md
            ├── brass-in-the-balconies.md
            ├── clockwork.md
            ├── duo-halde.md
            ├── ensemble-faltung.md
            ├── folds.md
            ├── hand-to-hand.md
            ├── kollektiv-ost.md
            ├── late-feedback.md
            ├── late-low-end.md
            ├── late-static.md
            ├── late-summer-static.md
            ├── lichtbogen.md
            ├── midwinter-in-the-round.md
            ├── mozart-in-pieces.md
            ├── night-music.md
            ├── night-shift.md
            ├── open-probe-glass.md
            ├── open-probe-seam.md
            ├── open-probe-still-water.md
            ├── open-probe-undertow.md
            ├── quartets-in-turn.md
            ├── quatuor-lumen.md
            ├── reich-in-phase.md
            ├── rooms-within-rooms.md
            ├── schubert-slowly.md
            ├── seasons-end.md
            ├── sounds-in-pieces.md
            ├── spring-etudes.md
            ├── stravinsky-close-up.md
            ├── the-long-note.md
            ├── tide-tables.md
            ├── trio-nordlys.md
            ├── twelve.md
            ├── undertow.md
            ├── voces-rheni.md
            ├── winter-canons.md
        └── 📁ensemble
            ├── player-01.json
            ├── player-02.json
            ├── player-03.json
            ├── player-04.json
            ├── player-05.json
            ├── player-06.json
            ├── player-07.json
            ├── player-08.json
            ├── player-09.json
            ├── player-10.json
            ├── player-11.json
            ├── player-12.json
        └── 📁journal
            ├── aiko-mori-three-corners.md
            ├── four-hours-nine-people.md
            ├── islands.md
            ├── lea-brunner-first-sketch.md
            ├── mira-okonkwo.md
            ├── one-year-on-the-klybeckquai.md
            ├── probe-week-three.md
            ├── standing-floor.md
            ├── the-night-of-the-fog.md
            ├── twelve-layouts-one-room.md
            ├── what-a-grain-warehouse-knows.md
            ├── why-we-print-the-layout.md
        └── 📁layouts
            ├── l01-long-stage.json
            ├── l02-wide-stage.json
            ├── l03-thrust.json
            ├── l04-corner.json
            ├── l05-islands.json
            ├── l06-diagonal.json
            ├── l07-in-the-round.json
            ├── l08-ring.json
            ├── l09-standing-floor.json
            ├── l10-two-stages.json
            ├── l11-corridor.json
            ├── l12-terrace.json
    └── 📁layouts
        ├── base.astro
    └── 📁lib
        ├── build.ts
        ├── calendar.ts
        ├── choice.ts
        ├── concert.ts
        ├── ensemble.ts
        ├── format.ts
        ├── gsap.ts
        ├── icons.ts
        ├── isometric.ts
        ├── journal.ts
        ├── mail.ts
        ├── pictograms.ts
        ├── programme.ts
        ├── reduced-motion.ts
        ├── reveal.ts
        ├── rolling-dates.ts
        ├── season.ts
        ├── seo.ts
        ├── smooth-scroll.ts
        ├── tickets.ts
        ├── variants.ts
    └── 📁pages
        └── 📁journal
            ├── [slug].astro
        └── 📁programme
            ├── [slug].astro
        ├── 404.astro
        ├── 500.astro
        ├── ensemble.astro
        ├── index.astro
        ├── journal.astro
        ├── press.astro
        ├── programme.astro
        ├── robots.txt.ts
        ├── rooms.astro
        ├── sitemap.xml.ts
        ├── tickets.astro
        ├── visit.astro
    └── 📁sections
        └── 📁concert
            ├── before.astro
            ├── before.ts
            ├── booking.ts
            ├── floor.astro
            ├── floor.ts
            ├── hall.astro
            ├── hall.ts
            ├── hero.astro
            ├── hero.ts
            ├── players.astro
            ├── players.ts
            ├── running-order.astro
            ├── running-order.ts
            ├── seats.astro
            ├── seats.ts
            ├── visiting.astro
        └── 📁ensemble
            ├── commissions.astro
            ├── commissions.ts
            ├── hero.astro
            ├── hero.ts
            ├── players.astro
            ├── players.ts
            ├── probe.astro
            ├── probe.ts
        └── 📁error
            ├── hero.astro
            ├── hero.ts
        └── 📁home
            ├── ensemble.astro
            ├── ensemble.ts
            ├── fugenraum.astro
            ├── fugenraum.ts
            ├── hero.astro
            ├── hero.ts
            ├── one-room.astro
            ├── one-room.ts
            ├── programme.astro
            ├── programme.ts
            ├── reasons.astro
            ├── reasons.ts
            ├── visit.astro
            ├── visit.ts
        └── 📁journal
            ├── hero.astro
            ├── hero.ts
            ├── index-list.astro
            ├── index-list.ts
            ├── latest.astro
            ├── latest.ts
        └── 📁press
            ├── facts.astro
            ├── facts.ts
            ├── hero.astro
            ├── hero.ts
            ├── logo.astro
            ├── logo.ts
            ├── photographs.astro
            ├── photographs.ts
            ├── texts.astro
            ├── texts.ts
        └── 📁programme
            ├── abo.astro
            ├── abo.ts
            ├── month.astro
            ├── month.ts
            ├── season.astro
            ├── season.ts
            ├── series.astro
            ├── series.ts
        └── 📁rooms
            ├── building.astro
            ├── building.ts
            ├── foyer.astro
            ├── foyer.ts
            ├── fugenraum.astro
            ├── fugenraum.ts
            ├── grosser-saal.astro
            ├── grosser-saal.ts
            ├── hero.astro
            ├── hero.ts
        └── 📁story
            ├── bar.astro
            ├── body.astro
            ├── body.ts
            ├── closing.astro
            ├── contents.astro
            ├── contents.ts
            ├── entry.astro
            ├── facts.astro
            ├── hero.astro
            ├── hero.ts
            ├── layouts.astro
            ├── notes.astro
            ├── pictures.astro
            ├── plan-card.astro
            ├── quote.astro
            ├── read-next.astro
            ├── read-next.ts
            ├── scale.astro
            ├── score.astro
            ├── score.ts
            ├── sketch.astro
            ├── tags.astro
        └── 📁tickets
            ├── abo.astro
            ├── abo.ts
            ├── basket.ts
            ├── hero.astro
            ├── hero.ts
            ├── prices.astro
            ├── prices.ts
            ├── questions.astro
            ├── questions.ts
        └── 📁visit
            ├── access.astro
            ├── access.ts
            ├── arrival.astro
            ├── arrival.ts
            ├── evening.astro
            ├── evening.ts
            ├── hero.astro
            ├── hero.ts
    └── 📁styles
        ├── global.css
    ├── content.config.ts
    ├── jsx.d.ts
├── .editorconfig
├── .gitattributes
├── .gitignore
├── .markdownlint.json
├── .prettierignore
├── .prettierrc.json
├── astro.config.ts
├── CLAUDE.md
├── commitlint.config.ts
├── eslint.config.ts
├── knip.config.ts
├── lefthook.yml
├── LICENSE
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── README.md
├── tsconfig.json
└── vercel.json
```

</details>

## Acknowledgements

The musicians were photographed by [Cottonbro Studio](https://www.pexels.com/@cottonbro/), and the concert hall and foyer by Hert Niks. The typefaces are [Host Grotesk](https://fontsource.org/fonts/host-grotesk), [Bodoni Moda](https://fontsource.org/fonts/bodoni-moda) and [Geist Mono](https://fontsource.org/fonts/geist-mono), served through Fontsource.

## Contribution

This is a personal project, made to learn and to get better at web development. Suggestions are welcome: fork the repository, make the change and open a pull request.

## License

Distributed under the [GNU Affero General Public License v3.0](https://www.gnu.org/licenses/agpl-3.0.html). See [`LICENSE`](LICENSE) for the full text.

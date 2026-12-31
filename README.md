# System design visualizer

System design ideas and interview questions, drawn and running. A static page, deployed as a Cloudflare Worker with no server code. A sister project to algo-visualizer.

- **Map**: a whole system as a transit map, with read, write, live, background and file paths. Each part lists the ideas that live there.
- **Ideas**: each one runs its options on the same traffic, side by side where only a choice differs, and states every outcome.
- **Design questions**: built up one problem at a time.

## Commands

Needs Node 22.19 or newer.

| Command | What it does |
| --- | --- |
| `npm install` | Install the tools |
| `npm run dev` | Build and serve locally |
| `npm test` | Build, type-check every simulation in strict mode, check every example, and check the general claims (such as "R + W > N always reads the latest write") on random inputs |
| `npm run deploy` | Build and deploy to Cloudflare |

The first deploy from your machine needs `npx wrangler login`.

To deploy on every push, connect the repo in the Cloudflare dashboard and set the Build command to `npm run build`. Without it, `public/topics.js` is missing and the page stays on "Loading…".

## Layout

- `src/1-*.txt` to `src/5-*.txt`: the entries, each with its text, examples and a small simulation in TypeScript. The simulation drives the drawing. The page never shows it.
- `src/builds.txt`: the stages of each design question
- `src/labels.json`: what the page calls each input and value. An empty label hides it.
- `src/helpers.ts`: shared code, such as `hash`
- `scripts/build.mjs`: turns `src/` into `public/topics.js` (generated, not committed)
- `public/viz.js`: drawing helpers and the step recorder
- `public/app.js`, `public/style.css`, `public/index.html`: the page. The map is in `PARTS` and `PATHS` in `app.js`.
- `public/fonts`: Overpass, under the SIL Open Font License

The simulations stand in for real systems. A `Map` plays Redis, an array plays a queue, and time is a number.

## Entry format

The first line is `=== id | part | name`, where the part is a stop on the map, or `question`. The fields before `code:` are:

- `naive`, `idea`, `trap`, `say`: one paragraph each
- `use`, `nums`: lists, separated by ` | `
- `gain`, `cost`: `short | explanation`
- `also`: ids of related entries
- `must`, `dive`, `topics`: only for questions. `dive` holds `question :: answer` pairs
- `map` and `links`: the boxes and lines of the drawing, as `id column row Label kind`. Kinds: `user`, `db`, `cache`, `queue`, `out`
- `actors`: the columns of a sequence diagram
- `parts`: titles for the lists that the drawing shows
- `pick`: inputs with fixed choices
- `in`: one example per line, as `input => expected result`
- `labels`, `outcomes`: a name and a short result for each example. `LOOSE=1 npm test` lists the numbers in outcomes that are not on the last screen, so that you can check them by hand.

Markers in the code become recorded steps:

- `//@ note` records a step after the line
- `//< note` records a step before the line (use it on `return`)
- `//! code` runs hidden JavaScript, for drawing only

A note may start with messages that move on that step: `[app>db:select; db>app:row]`. Write `app!db` for a message that is lost.

In `builds.txt`, each stage has `why` (what breaks), `how` (what to add), `flow` (messages, in the same form), and optionally `drop` (boxes or lines to remove) and `see` (ids of ideas). A box appears the first time a flow uses it.

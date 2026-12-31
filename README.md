# System design visualizer

Topics and interview questions in system design, each with a step-by-step drawing beside a small TypeScript simulation that is really running. A static page, deployed as a Cloudflare Worker with no server code. A sister project to algo-visualizer.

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

- `src/*.txt`: the entries, each holding its text, examples and TypeScript
- `src/helpers.ts`: shared code, such as `hash`
- `scripts/build.mjs`: turns `src/` into `public/topics.js` (generated, not committed)
- `public/viz.js`: drawing helpers and the step recorder
- `public/index.html`: the page

The simulations stand in for real systems. A `Map` plays Redis, an array plays a queue, and time is a number. They show the mechanism, not production code.

## Entry format

The first line is `=== id | group | name`. The fields before `code:` are:

- `naive`, `idea`, `trap`, `say`: one paragraph each
- `use`, `nums`: lists, separated by ` | `
- `gain`, `cost`: `short | explanation`
- `also`: ids of related topics
- `must`, `dive`, `topics`: only for the group "Design questions". `dive` holds `question :: answer` pairs
- `map` and `links`: the boxes and lines of the drawing, as `id column row Label kind`. Kinds: `user`, `db`, `cache`, `queue`, `out`
- `actors`: the columns of a sequence diagram
- `parts`: variables that get their own colour in the code and the drawing
- `pick`: inputs with fixed choices
- `in`: one example per line, as `input => expected result`

Markers in the code become recorded steps and are removed from what the page shows:

- `//@ note` records a step after the line
- `//< note` records a step before the line (use it on `return`)
- `//! code` runs hidden JavaScript, for drawing only

A note may start with messages that move on that step: `[app>db:select; db>app:row]`. Write `app!db` for a message that is lost.

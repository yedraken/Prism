# How the code is laid out

PRISM is one HTML file. `node build.js` joins the scripts listed in `order.txt`, the styles and `index.html` into
`prism.html` and `app/src/main/assets/index.html`. There is no bundler and no install step, so the app builds anywhere Node runs.

All scripts share one global scope. A file may use, while it loads, only what files above it in `order.txt` define.
Functions can call anything at run time.

| Folder | What goes there | Rules |
|---|---|---|
| `data/` | Fixed tables: disciplines, providers, tuning thresholds, the sample workout | No logic |
| `core/` | Pure logic: checks, marking, FSRS, statistics, tables and charts, diagrams, truth tables, Quick Fire picking | No page, storage or network. The build refuses them. Each runs in Node, so test it in `tests/unit/` |
| `prompts/` | The wording of every AI request, as builder functions | Wording only. The code that calls the AI passes in what it knows |
| `services/` | Storage, the AI providers, speech, sync, app state | |
| `ui/` | Navigation and settings screens shared by every feature | |
| `features/<name>/` | One folder per feature: its logic and drawing | |
| `actions/` | The buttons. Each button names its action in `data-act`; each feature adds its own with `Object.assign(actions, {...})` | `actions/core.js` creates the table, so it loads before the features |
| `start.js` | Event listeners and start-up | Always last |

## Making a change

1. Find the feature folder. Most changes touch one feature, its prompt in `prompts/`, and maybe its actions file.
2. Put anything that can be pure in `core/`, and add a unit test in `tests/unit/`. `node tests/unit.js` runs them in well under a second.
3. Run `node build.js`. It stops if a file is missing from `order.txt`, if a file doesn't parse on its own, or if `core/` touches
   the page. It also lists any file over 32 KB, which is the cue to split it.
4. Run `node tests/run.js`: the unit tests plus every browser test (a few minutes).

## Adding a file

Create it in the right folder and add its path to `order.txt`, below anything it uses while loading.

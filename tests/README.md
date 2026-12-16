# PRISM tests

These run the built app in a headless browser, with the AI and every outside service replaced by stand-ins.

    npm install
    npx playwright install chromium
    npm test                      # everything
    node tests/run.js lecture     # one test

A failed test is tried once more by itself. Logs and screenshots go in `tests/out`.

## Unit tests

The pure logic in `src/js/core` is tested in Node with no browser and nothing to install:

    node tests/unit.js            # all of them, in well under a second
    node tests/unit.js fsrs       # one file in tests/unit

`run.js` runs them too, first. Add a test in `tests/unit/` when you change anything in `core/`.

## Checking real AI replies

The stand-in replies are guesses at what a provider sends. To test against the real thing:

1. In the app, open Settings > Diagnostics and turn on **Record AI replies**.
2. Study as usual, then tap **Download AI log** (or **Download diagnostics**).
3. Put the file in `tests/fixtures` and run `node tests/replay.js`.

It reports, for each kind of job, how many real replies this version of the app can use, and what was wrong with the rest.

PRISM 2.1 and later start once IndexedDB storage is loaded. After loading or reloading the page, wait for it:

    await p.goto(APP); await p.waitForFunction(() => window.prismReady === true);

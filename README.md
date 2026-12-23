# IME Command Guard

A small, offline React + TypeScript interaction lab for distinguishing ordinary keyboard shortcuts from input-method editor (IME) composition. It demonstrates how a chat composer can avoid accidentally sending an unfinished Japanese, Chinese, or Korean composition, and how an overlay can still dismiss after composition is cancelled by removing the editor.

## Quick start

Open `ime-command-guard.html` in Chromium/Chrome as a local file. No server, API key, account or network is required. Type in the editor, click the simulated ordering controls, inspect the event timeline, then compare **Guarded** with **Buggy control**. Each mode starts with a clean state. Type a draft before clicking the simulated Enter control.

- Guarded: composition-marked Enter/Escape is left to the IME; ordinary Enter sends, Shift+Enter inserts a newline, ordinary Escape dismisses.
- Buggy control: Enter only checks `isComposing` (missing the 229 fallback); Escape trusts the composition-lifetime flag (which can become stale).
- The timeline identifies browser-generated and manually dispatched events. The Safari-style sequence is explicitly **synthetic**, not a Safari test.

## Windows development

Install Node.js and Git. From PowerShell in this project folder:

```powershell
npm.cmd ci
npx.cmd playwright install chromium
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
Start-Process .\dist\ime-command-guard.html
```

On Linux the automated suite uses the pinned @sparticuz/chromium binary; on Windows and macOS it uses Playwright Chromium installed with the command above. You can override the browser path with the CHROMIUM_PATH environment variable. Windows/macOS instructions are provided but were not executed here. The standalone HTML works independently of Node.

## Design

`src/guard.ts` contains the pure decision function. The guarded version uses the event's `isComposing` or deprecated but useful IME interoperability fallback `keyCode === 229`. It does not rely on a global composition-lifetime ref. This is a focused experiment, not a universal guarantee across OS IMEs or component libraries. Escape, Enter, and Shift+Enter are intentionally distinct.

`src/main.tsx` contains the composer, overlay and timeline; `src/style.css` is the responsive presentation; `build.mjs` bundles all code/styles into a single HTML file; `tests/browser.test.mjs` tests that generated file while the browser is offline.

## Verification

Verified on Linux, Node 24.24.0, npm 11.21.3, Playwright 1.66.1, Chromium 158.0.8127.0. TypeScript 7.1.2 and esbuild 0.28.2. Typecheck and build passed; all **6 browser tests passed**.

| Case | Expected observed result |
|---|---|
| Trusted plain Enter, Shift+Enter, Escape | One message sent, newline preserved, one dismissal |
| Simulated compositionend before Enter; keyCode 229 | Guarded: 0 sent; deliberately faulty: 1 sent |
| Simulated stale ref, then ordinary Escape | Guarded: dismiss; faulty: blocks |
| CDP Input.imeSetComposition, browser Enter | Browser event Enter/isComposing=true/keyCode=13; no send; next ordinary Enter sends |
| CDP composition, remove editor, actual Escape | compositionstart observed, no compositionend, Escape/isComposing=false/keyCode=27; guarded dismisses, faulty fails |
| Offline single-file entry at 1440, 390, 320px | No horizontal document overflow |

The negative controls deliberately exhibit the wrong result. The tests verify that the two defective implementations actually fail their respective product requirements; the tests themselves pass when both guarded and faulty behavior match their expected outcomes.

**Limitations:** CDP stimulates a real Chromium engine, but does not exercise a physical keyboard/OS IME. Safari-like ordering is a simulated DOM sequence, not WebKit/Safari verification. No Firefox, native Windows IME, macOS IME, assistive technology or upstream library tests were run. The project is not a proposed patch for either upstream library.

## Reading

- [assistant-ui #8319](https://github.com/assistant-ui/assistant-ui/issues/8319): IME ordering discussion.
- [Base UI #5967](https://github.com/mui/base-ui/issues/5967): stale composition state after input removal.
- [KeyboardEvent.isComposing](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/isComposing)
- [Chrome DevTools Protocol Input](https://chromedevtools.github.io/devtools-protocol/tot/Input/)

This project was implemented and tested with AI assistance. All fixtures are local and synthetic; no private data is used.

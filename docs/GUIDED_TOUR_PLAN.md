# Guided tour for lenders: plan

Status: **built** (version 1, look-only). Decisions taken: the recommended defaults below. Built before the PWA work (`docs/PWA_PLAN.md`).

Code: `src/components/tour/` (`GuidedTour.jsx` engine, `tourSteps.js` chapters in English and Telugu, `tourProgress.js` memory, `tourDom.js`). Tests: `tests/tourSteps.test.js`, `e2e/tour.spec.js` (runs on a made-up ledger kept only in the browser, `e2e/fixtures/localDemoLedger.js`). The empty-ledger picture uses `public/landing/ledger-phone.png`.

Not done yet: the read-only signed-in run on the test tenant (History, Periods and My data steps only appear there), and a native speaker's review of the Telugu text.

## Goal

Lenders and collectors should learn the whole app without a phone call:
- A step-by-step guide that **moves to each part of the app**: it scrolls there, switches tab, or opens the window.
- It **highlights the real button or column** and explains it in simple words, in **Telugu or English**.
- It can be started any time, one chapter at a time.

The ground rule, as for the PWA: **no existing feature, screen or behaviour changes**, and **the tour never changes data.** It points at things and opens windows, but never saves, confirms, deletes or closes a period.

## What the lender sees

1. **First sign-in:**
   - A small card in the corner: "New here? Take a 3-minute tour", with **Start tour** and **Not now**.
   - It is shown once per user on that device.
2. **Help button:** a new **?** button in the header, next to the language switch. It opens the guide menu, listing the chapters with how long each takes and a tick when done.
3. **During a step:**
   - the page dims;
   - the real element stays bright, with a soft ring around it;
   - a card next to it shows the title, 1–3 short sentences, "Step 3 of 9", and **Back**, **Next** and **Exit**.
4. **On a phone:** the card sits at the bottom of the screen like a sheet. The page scrolls the element into view, and the table scrolls sideways to the right column.
5. **Keyboard and accessibility:** ← and → move between steps and Esc exits. Focus moves to the card, and screen readers read each step.

## Chapters and steps

Each chapter is short (5–12 steps) and works on its own.

### 1. Welcome and the top bar (about 1 min)
- FinRoute logo and the business name.
- **Save status**: "All changes saved"; a red dot means changes are waiting to be sent.
- **Language switch**: Telugu / English.
- **? Help**: come back here any time.

### 2. The ledger: your weekly collections (about 3 min)
- **Summary cards** (5): original amount, total payable, collected, balance due, net cash.
- **Tabs**: Active loans and Archive, with counts.
- **Search** and the **status filter** (all / active / paid off).
- **Village row**: customers grouped by village in route order; the **+** adds a customer to that village.
- **Customer name** (stays pinned while you scroll sideways), **customer ID** and **total payable**.
- **Week columns**: one per Sunday; the date in the first week's header can be edited.
- **Entering a payment**: tap the cell and type the amount. It saves on the phone at once, then reaches the database. The "earlier ₹" line shows payments from closed periods.
- **Total paid, remaining due, status**: worked out for you.
- **Row buttons**: move up / move down, renew, delete.

### 3. Adding customers, villages and weeks (about 1 min)
- **Add customer**: opens the form. The tour explains the fields and closes the form; nothing is saved.
- **Add village**.
- **Add week**: a new Sunday column.
- **Delete latest week**: only the newest, and only when it is empty or in the open period.

### 4. Weekly cash settlement (about 2 min)
- The section under the ledger, one column per week.
- **Previous cash in hand**: carried over automatically from the week before; you type it only in week 1.
- **Collections received**: from the payments above.
- **Expenses, amount given (new loans), salaries**: you type them.
- **Net cash in hand**: worked out, and carried into next Sunday.
- **Locked weeks** (🔒) after a period is closed.

### 5. Saving and working without signal (about 1 min)
- The **sync bar**: what "waiting", "sending" and "all saved" mean.
- No signal: keep working, and changes are sent in order when the signal returns.
- Don't sign out while the red dot shows. The app warns you if you try.

### 6. Renewals and the archive (about 1 min)
- **Archive / renew** button: start a new loan for a customer who has finished.
- **Archive tab**: finished loans, with restore.

### 7. 4-month periods and reports (about 2 min)
- The **reminder banner** when a period is due.
- The **Periods** button opens the window. The tour opens it and walks through its tabs: previous periods (month filter, PDF / Excel / data file), cash book by year, and corrections.
- **Review and close**: the tour shows the review screen and explains it, but never presses Close.
- After closing: closed weeks are locked, paid-off customers are hidden, and the reports are kept for good.

### 8. Records, safety and your account (about 2 min)
- **History**: who changed what, and when (the tour opens it and closes it).
- **Download backup**: a full copy of your ledger.
- **PDF report** and **Excel (CSV)**.
- **Change password**.
- **One device at a time**: signing in on a second phone is refused while the first is active. After 5 minutes without activity you are signed out, and the admin can end a session.
- **Sign out**.

Steps whose target isn't there are **skipped automatically**. Examples: the Periods button on a tenant without update 006, the reminder banner when no period is due, row buttons when the ledger is empty.

## When the ledger is empty (new lender)

A new lender has no customers, so the table steps would point at nothing.

**Version 1:** when a step's target is missing or empty, the card shows a **small picture of that part with sample data** (the same kind of screenshot as the landing-page phone), so the explanation still makes sense.

**Possible version 2:** a "practice ledger" with sample data that lives only on the screen and is never sent. It is left out of version 1 because it would have to guarantee that nothing reaches the database.

## How it is built (without touching existing behaviour)

| Piece | Change | Effect on today's app |
|---|---|---|
| `data-tour="..."` labels on about 40 existing elements | Attributes only | None: invisible, same look and behaviour |
| Tour engine (`src/components/tour/`): overlay with a cut-out, positioned card, steps, keyboard, phone sheet | New, written in-house (about 300 lines, no new library) | Loaded only when the tour starts, so no extra download for normal use |
| Step list (`tourSteps.js`): target, chapter, English and Telugu text, placement, and an optional "prepare" action (switch tab, scroll, open a window) plus a "clean up" action (close it) | New | None |
| Hooks into `App.jsx` so the tour can switch tab, open or close a window, and scroll | Small additions, calling the existing open/close functions | None when the tour isn't running |
| **?** Help button and guide menu in the header | One new small button | The only visible change |
| Welcome card on first sign-in | New, dismissable | Shown once |
| "Seen" and "chapter done" memory | Saved on the device (`localStorage`) | None |

**Safety rules built into the engine:**
- A step can only **open** and **close** windows. It never calls save, confirm, delete, close-period or sign-out.
- While the tour runs, clicks on the dimmed area are blocked, so a stray tap can't edit a cell.
- The highlighted element itself can be tapped only where a step says "try it". In version 1 no step does, so the tour is look-only.
- Exiting at any step runs that step's clean-up, so the app is left exactly as it was: same tab, no open windows, same scroll position.
- The heartbeat, outbox and auto-save keep running normally during the tour.

**Why not a library (Shepherd, driver.js, intro.js):**
- Telugu text, the phone bottom sheet, opening the app's own windows, and look-only mode all need custom code anyway.
- An in-house engine has no licence questions and no extra dependency.
- driver.js (MIT, small) is the fallback if the in-house engine turns out harder than expected.

## Phases

| Phase | Work | Effort |
|---|---|---|
| 0 | Final step list, checked against the live app (both languages, phone and desktop) | ½ day |
| 1 | Tour engine: overlay, card, phone sheet, keyboard, focus, skip missing steps, clean-up on exit | 1½ days |
| 2 | `data-tour` labels and the App hooks (tab, windows, scroll) | 1 day |
| 3 | All 8 chapters' text in English and Telugu; sample pictures for empty-ledger steps | 1½ days |
| 4 | **?** Help button, guide menu, first-sign-in card, progress memory | ½ day |
| 5 | Tests and checks | 1 day |

Total: about **6 working days**.

## Testing

- **All current tests pass unchanged:** 133 unit tests, 7 public e2e tests, 9 signed-in e2e tests.
- **New unit tests:**
  - every step has English and Telugu text;
  - every chapter ends with the app's state restored;
  - the step list never names a save, delete or close action.
- **New e2e tests** on a local page with sample data, plus one read-only signed-in run on the test tenant:
  - run every chapter from start to end;
  - check each step finds its target, or is skipped cleanly;
  - check **no write request reaches the database during the whole tour**;
  - check Exit at any step closes every window.
- **By hand:** an Android phone in Telugu, desktop in English, the empty ledger of a fresh test tenant, and the 5-month seed tenant.
- **Telugu text** reviewed by a native speaker before release.

## Order with the PWA

The guided tour goes first. The PWA session (branch `claude/pwa-f39817`) waits.

Both touch `App.jsx` and the header area. Doing them one after the other avoids conflicts: the PWA branch is updated from `Dev` after the tour is merged.

## Decisions needed

1. **Look-only or "try it" steps:** look-only for version 1 (recommended), or let some steps ask the lender to type a payment. That would need the practice ledger.
2. **First sign-in:** show the small "Take a tour" card (recommended), or start the tour automatically.
3. **Help button place:** in the header next to the language switch (recommended), or a floating **?** in the bottom corner.
4. **Remember progress:** on the device (recommended for now), or on the account so it follows the lender to a new phone. That needs a small database update (tenant update 007).
5. **Who sees it:** lenders and collectors only (recommended). The admin panel gets its own short tour later.

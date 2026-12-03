# Changelog

All notable changes to Persona Library are documented here, newest first.

This file is the human-readable counterpart to `modules/changelog.js`, which
drives the in-app **"What's New / Changelog"** viewer in Settings (under the
"Reliable character bindings" toggle). The two are kept in sync by hand —
nothing parses one from the other on purpose, so both stay simple and
independently correct. If you add an entry to one, add the matching one to
the other.

## v1.12.2

### Fixed
- Sorting by token count now includes a persona's Sections, not just its core description (Variants still aren't counted — they only apply at generation time). Applies to the gallery and the Quick Switcher.

## v1.12.1

### Fixed
- Merging an incarnation no longer adds its old description as a new "(core)" section. Only the text the main persona doesn't already have is added to the main's own description, and a same-titled free-text section is merged into the existing one instead of duplicated.

## v1.12.0

### Added
- **Merge into main** for incarnations: adds everything the incarnation has that the main persona lacks (description as a new section if both have one, sections, variants, lorebook if the main has none), then removes the incarnation. Photo & gallery: Combine, Replace, or Keep the main's.
- **Make an incarnation the main persona** (swap to base): the chosen incarnation becomes the non-deletable main; the old main takes its place as an ordinary incarnation. Nothing is copied or lost; lock memory is re-pointed.
- Optional **Include image galleries** in Export (off by default; originals, so files can be very large). Import restores them, including incarnation galleries.

### Fixed
- Persona Lore button now works for personas on other pages of the native persona list (widens the native page size to 1000, or jumps to the right page).
- Imported template sections keep their fields.

## v1.11.1

### Changed
- Incarnation dropdown: a single "Delete an incarnation…" entry opens its own list of deletable incarnations (with a Back item), so the main menu no longer grows with every incarnation.
- Import is a page with a down arrow; Export is a page with an up arrow.

### Fixed
- Importing no longer renames incarnations: they keep exactly the name and tag they were exported with (no "(Imported)", no numbering).

## v1.11.0

### Added
- **Export / Import** buttons in the toolbar (next to Folders). Export opens a searchable persona list; choose all incarnations or just the original and it saves one `.json` file. Import previews the file first.
- Export files carry each persona's description, Sections, Variants, injection settings, name and every incarnation (with tag), plus one portrait per incarnation. Image galleries, image bindings, character/chat locks and folders are not included.
- Import never overwrites: existing personas (matched by id, then name) can receive the file's versions as new incarnations, be imported as a separate persona, or be skipped. New personas are created complete with all their incarnations.

### Changed
- Toolbar rework: "New Persona" is a small yellow + person button; Worlds/Lorebooks and Folders sit next to it, followed by Import and Export; "Open native Persona menu" is now an icon at the right end of the toolbar.

## v1.10.4

### Added
- Folders: group personas (say, everyone from one universe) into folders. A new folder button sits next to the favorites filter in the gallery toolbar and switches the grid to your folders. Each folder has a name, a short synopsis, a longer description and an optional thumbnail (upload an image, or leave it and a collage of its first few personas is used). Opening a folder shows the normal gallery — search, sort and favorites included — with only that folder's personas. Add a persona from its right-click / three-dot menu (“Add to folder…”, tick as many folders as you like); inside a folder the same menu offers “Remove from this folder”. Folders only reference personas, so removing one or deleting a folder never deletes the persona.

- Folders: a new “Add multiple to folder…” entry in the persona right-click / three-dot menu. Pick a folder (or make a new one), then tick as many personas as you like in the normal gallery (search still works, and “Select all shown” ticks everything in view; ones already in the folder are dimmed) and press Add. Nothing changes until you press Add, and Cancel leaves everything as it was.
- Folder view: the banner at the top of an open folder is now a slim single row (back, thumbnail, name and synopsis side by side, edit), about half its old height. The description folds out from a small chevron.
- Folders: a “Manual order” choice in the sort menu (only inside a folder) lets you drag personas into any order. Mouse: click and drag; touch: press and hold, then drag. The order is saved per folder, works with search filters, and picking any other sort leaves your manual order in place for next time.
- Folders are now an optional extra that is OFF by default. Turn them on with the new “Folders” checkbox under Extensions → Persona Library, the same way as the Quick persona switcher; the checkbox has a short description of what it adds. Turning it off only hides the feature — your folders are kept.
- A one-time pop-up on the first load after installing or updating points people to the settings: “Extra features in the extension settings”, with a one-line summary of the Quick persona switcher and Folders. It never shows again.

### Fixed
- Incarnations now work with SillyTavern's chat locks and character locks. The right incarnation comes back when you return to a locked chat or to a locked character: the incarnation that is active when you lock a chat or character is the one it returns to (manual swaps inside the chat are temporary; unlock and re-lock to change it; unlocked use is never touched, and a chat lock wins over a character lock). Character locks used to belong to a single incarnation and vanished when you switched to another one; they are now kept for the persona as a whole, and any locks stored on parked incarnations are merged in when you switch to them.
- The “Open Worlds/Lorebooks” shortcut now works with PTMT: it clicks the visible World Info tab by its label (and sends a full press, not just a click), and only falls back to SillyTavern's own hidden icon when there is no such tab.
- The expanded text editor's close (X) button is now a small button inside the editor's header bar instead of a big circle pinned to the screen corner, so it no longer lands on top of PTMT's tabs.

## v1.10.2

### Changed
- Under-the-hood speed-ups (no behavior changes): the page-wide watcher that re-attaches the Quick Switcher now runs at most 4 times a second instead of on every change SillyTavern makes (it was firing on every streamed chat token); window resizing refreshes once per frame; clicking a tile just moves the highlight instead of rebuilding every tile; typing in the search box re-draws the grid once you pause; and the persona list is read with fewer repeated lookups.
- Tags are now reusable across your whole library. A tiny caret inside the Tag field (when creating an incarnation, and in “Edit tags…”) opens a small floating menu of every tag you've used on any persona, most-used first, plus “Original”; typing narrows it. It floats and scrolls, so nothing in the window grows however many tags you collect.
- Incarnation tags: every incarnation can now carry an optional tag, shown after its name like “Steve (Fighter)” — the same way the original used to be marked. Set one when creating an incarnation, or edit any of them (the original included) from “Edit tags…” in the incarnation dropdown. The automatic “(original)” label is gone: a persona’s original is now just “Steve” unless you tag it yourself (try “Original”). Tags are display-only and never become part of the persona’s name.
- New incarnations can be copied from another persona. A third option in the New incarnation window, “Copy from another persona”, offers a searchable list of your whole library (plus a picker for that persona’s own incarnations, if it has any) — handy for folding separate “Steve (Fighter)” / “Steve (Ranger)” personas into one persona’s incarnations. It’s a one-time copy and the persona you copy from is never changed.
- Section category templates: the character-sheet categories are no longer fixed. A small bookmark on each category section saves its title and field labels as a template (or updates the template of the same name, built-ins included), and it appears in the "Ready-made character-sheet category" dropdown for every persona. A small ⋯ beside the dropdown lets you hide any template (built-in or yours), reset an edited built-in, or delete your own. Only the structure is saved, never the text typed into the fields.
- The star on gallery tiles is now a vertical three-dot "more" indicator (shown on hover) that opens the same menu as a right-click. Favorited personas show three small yellow stars stacked vertically instead (also on hover only), which open the same menu — favoriting and unfavoriting live there.
- Header declutter: the three lock buttons (Default / Character / Chat) are now a single padlock-with-arrow dropdown. Click it to toggle any lock; the menu stays open so you can set several at once, and the padlock turns amber when any lock is on.
- The incarnation arrow is now a slim caret attached to the right of the "Use this persona" check (before the lock dropdown) instead of a square button of its own.

### Fixed
- The editor, Compare, image viewer and dialog windows no longer stay glued to the top of the Persona drawer. With a long persona list you no longer have to scroll back up to find them — they now stay put on screen, on desktop and mobile, and cover exactly the area the Persona drawer covers — so they no longer slide underneath bars stacked above it, such as the Probably Too Many Tabs (PTMT) tab bar.
- The Compare picker’s search box no longer stretches tall.
- Menus (such as the category templates list) opening far from their button, or cut off, when SillyTavern's drawer traps fixed-position elements — they now place themselves relative to where they actually are.
- Spell check now works in the expanded text editor and in the core description and section text boxes (it had been switched off).
- Right-clicking a persona in the chat-bar Quick Switcher no longer jumps into the Persona Management gallery. Edit, Open image gallery, Compare with… and Manage incarnations now open right over the chat (and work even if the Persona tab was never opened). Compare uses a searchable picker list. The gallery's own right-click menu is unchanged. Changes made in either place show up in the other immediately.

## v1.10.1

### Changed
- The Incarnations bar is replaced by a small caret button next to "Back to grid" that opens a dropdown (switch / new / delete). It is tinted when the persona has more than one incarnation.
- The incarnation count badge on gallery tiles moved to the bottom-right corner so it no longer overlaps the ACTIVE badge.

### Fixed
- Image bindings no longer change a persona's portrait outside the bound chat/character. A bound image shows only while its chat or character is open; elsewhere the persona shows its Default image, or else the portrait you last picked yourself (a new internal "base" image that bindings never touch). Inactive personas are restored too.

## v1.10.0

### Added
- Right-click menu in the Quick Switcher: right-click (or long-press on touch) a persona in the chat-bar popup for the same menu the gallery tiles have. Both menus are built from one shared definition, so they always match. Edit, Open image gallery, Compare with… and Manage incarnations open the Persona Management drawer and drive the gallery; Set as active, Duplicate, Delete and favorites work even if the gallery isn’t mounted.
- Persona Incarnations: complete, separate versions of one persona (Steve → Steve Z → Steve M) managed from a new Incarnations bar under the persona’s header. Each has fully independent name, description, sections, injection settings, lorebook, variants, portrait, image gallery, bindings and native character connections. Alternates never appear as extra personas — not in the gallery, the Quick Switcher or SillyTavern’s native list — just a small layer badge with the count. Variants are unchanged.
- New incarnation dialog: start from a blank slate, or make a one-time copy of selected parts (core description, sections, variants, portrait & gallery, injection settings & lorebook) from any existing incarnation. After creation nothing is shared or synchronized.
- Switch incarnations from the bar, or from the right-click menu in either the gallery or the Quick Switcher. You can always return to the original, which can’t be deleted.
- Image bindings: each gallery image can be bound to characters and/or chats (link button on the tile) and one image can be the default. While the persona is active, its portrait switches automatically when the chat or character changes — chat binding first, then character, then default. If nothing matches and there is no default, the portrait is left alone. Bindings belong to the incarnation that owns the gallery.
- Searching the gallery also matches the names of a persona’s other incarnations.

### Notes
the live incarnation is the persona’s ordinary data, and inactive ones are parked as snapshots (with their own portrait copy) in the extension settings, so every existing feature keeps working unchanged. Limitations: Duplicate copies only the live incarnation; SillyTavern’s native character connections only take effect for the live incarnation; switching is refused while a message is generating.

## v1.9.0

### Added
- **Favorites.** A star on each gallery tile (on hover; always visible once a
  persona is a favorite, and on touch screens). When at least one favorite
  exists, a star button appears in the toolbar to show favorites only.
- **More sorting.** Recently modified, token count (highest / lowest first) and
  favorites first join name / recently used / recently created. "Recently
  used" now lists the active persona first, then the one used before it, and
  so on. Sorting is shared with the Quick Switcher's code (`persona-sort.js`).
- **Remembers where you left off.** The last-used detail tab (opening another
  persona no longer resets it to Details) and the grid's scroll position are
  restored, including after the Persona's tab was closed and reopened. Search
  and sort were already remembered.
- **Right-click menu on tiles:** Set as active, Edit, Duplicate, Open image
  gallery, Add/Remove favorite, Compare with…, Delete. Uses the same code as
  the detail view's buttons.
- **Persona comparison.** *Compare with…* then click a second persona: a
  read-only side-by-side window with token and character counts, injection
  position / depth / role, lorebook, sections, last-modified time and the
  injected description with differing words highlighted (`text-diff.js`).
  Either side can be changed from its dropdown, or swapped.
- **Image viewer.** The enlarge lightbox is now a proper viewer: scroll-wheel
  zoom toward the cursor, click-and-drag panning, pinch and drag on touch,
  double-click to toggle fit / zoomed, Fit and 1:1 buttons, keyboard controls,
  and the file's real pixel size shown. It loads original files only; the
  portrait opens the gallery original when the current portrait came from the
  gallery (SillyTavern stores the portrait itself at a fixed, modest size).
- **Gallery tab:** image count on the tab (`Gallery (n)`), drag-and-drop image
  uploads, and drag-to-reorder (the `«` `»` buttons follow the order).

### Changed
- Gallery tiles are now wrapped in a small cell so the favorite star can be a
  sibling button of the tile (a button inside a button is invalid HTML).
- A "last modified" time is recorded when Persona Library saves a persona, and
  `date_last_used` is now also stamped when a persona becomes active through
  locks, the native panel or the Quick Switcher, so "recently used" is accurate.

## v1.8.0

### Added
- **Persona image Gallery.** New **Gallery** tab (after Preview) with a set of
  swappable portraits per persona: add several images at once, click one to
  make it the portrait, enlarge or remove any. New `«` `»` buttons on either
  side of the persona arrows under the portrait step through that persona's
  gallery images (the inner `‹` `›` still switch personas).
- Gallery images are stored in SillyTavern's user images folder, never in
  User Avatars, so they can't appear as extra personas. The persona's avatar
  file is never renamed or deleted: swapping overwrites it in place with a
  copy of the chosen image; every gallery entry is an independent copy. The
  current portrait is auto-saved into the gallery the first time it's used.
  Duplicating a persona copies its gallery files; deleting a persona deletes
  its own gallery files.

## v1.7.2

### Fixed
- Found the actual cause of the Preview tab's scroll freeze (mouse wheel
  getting "stuck" until you grab the scrollbar by hand), after two earlier
  attempts at a generic compositing-based fix made things worse and were
  reverted. It came down to a real, provable structural difference between
  tabs: `.pl-preview-output` (the output box, nested INSIDE the
  already-scrollable `.pl-preview-view` panel) had `overscroll-behavior:
  contain` set on it — the same boilerplate every OUTERMOST scroll
  container in this modal uses to stop leaking into the gallery grid behind
  it, but accidentally applied to a NESTED box instead. `contain`'s whole
  job is to stop scroll from handing off to the parent once the box hits
  its own top/bottom, so with the cursor over the output text, scrolling
  past the end just did nothing — indistinguishable from frozen. The Edit
  tab's `<textarea>` fields are nested the same way but never had this set,
  which is why only Preview was affected. Removed it from
  `.pl-preview-output` only; `.pl-preview-view` keeps its own
  `overscroll-behavior: contain`, which is the correct layer for it.

## v1.7.1

### Fixed
- "Bind to this chat" label missing the card's name (falling back to the
  avatar filename) for legacy chat files that didn't include the character
  in the chat's own filename/id. Now prefers the character's actual display
  name, and prepends it to the chat id when the id doesn't already start
  with it.
- Compromise: in the rare edge case where the chat id already begins with
  something resembling the name, but the real name wasn't available (so
  this fell back to a collision-suffixed avatar filename like "MyCard1"),
  the label can come out looking doubled ("MyCard1 - MyCard1 - ..."). This
  is a display/label compromise only, not used for any actual matching.

## v1.7.0

### Added
- **Quick Switcher**: a small icon mounted next to the chat input bar
  (positioned right after the extensions wand icon) showing the current
  persona's own avatar — click it for a compact popup to switch personas
  without opening the Persona's tab at all. Modeled on SillyTavern's own
  [Extension-QuickPersona](https://github.com/SillyTavern/Extension-QuickPersona),
  restyled to match Persona Library:
  - Small **full-resolution rectangles** instead of circular avatar crops,
    both for the button itself and the popup's list, matching the main
    gallery's own tile aspect ratio
  - A **solid** popup background rather than a glassy/blurred one, so it
    stays readable over a busy chat log
  - A sort menu inside the popup itself — Name (A–Z), Name (Z–A), Recently
    created, Token count (highest first), or Token count (lowest first) —
    independent of the main gallery's own sort
  - **Off by default.** New toggle under Extensions → Persona Library
    ("Quick persona switcher (chat bar)") turns it on; this is the only
    thing Persona Library puts in the chat UI itself rather than the
    Persona's tab or the Extensions panel, so it stays out of the way
    unless you opt in
  - Best-effort mount point (SillyTavern's chat-input icon row); falls back
    to a small floating button if that row isn't found on your build/fork,
    so the feature stays reachable rather than silently doing nothing

### Fixed
- Some scroll stutter/lag in the detail modal, most noticeable while
  scrolling the Preview tab's own output box. The modal's wheel/touch
  handler (added to stop scroll from leaking into the gallery grid behind
  it) was walking up the DOM and calling `getComputedStyle()` on every
  ancestor on every single wheel/touch event, forcing a synchronous browser
  style recalculation before the scroll itself could even happen. Fixed
  with a short-lived (50ms) per-node cache that collapses a burst of
  same-target wheel/touch ticks into one real computation, without changing
  the actual scroll-trap behavior at all. (A further attempt at a bigger,
  CSS-based fix for the remaining stutter was tried and reverted after it
  caused a worse scroll-freeze regression — the stutter itself is
  unchanged from this fix, still present but reduced.)

## v1.6.3

### Added
- Native SillyTavern persona locks (Default / Character / Chat) wired
  directly into the persona detail view — three lock buttons showing live
  state and toggling the real thing via ST's own lock functions.
- Locks only work on the currently active persona, same as native — shown
  greyed-out with a tooltip on any other persona's card.

### Fixed
- Lock icon rendering blank, and the lock button's highlight not updating
  until the modal was reopened.
- Header buttons (Save, Close, etc.) getting clipped off-screen on
  narrower widths.
- Nav arrows floating in the wrong spot, then overlapping the photo —
  moved to a slim bar below the image instead of an overlay.
- Large empty gap next to the photo on narrow/stacked screens.
- Scrolling past the bottom of the modal bleeding into the gallery grid
  behind it.
- Hardened section field rows so their X/expand buttons can't get pushed off-screen.
- "Back to Grid" is now a small icon-only button — a composite grid +
  back-arrow icon (not a bare grid, not an X) so it's unambiguous at a
  glance — instead of a full-width label, and no longer drifts into an
  isolated gap on wide screens — moved next to the action icons with a
  small fixed buffer, not glued to them or floating alone.
- Replace Image reordered to sit right after "Use this persona."
- New/edited/renamed/duplicated/deleted personas now show up immediately
  in the native Persona Management list (including its list-view
  description preview) instead of needing a full page reload.
- The hero image and header staying permanently pinned at the top on
  narrow/short screens with no way to scroll past them — the Edit/Preview/
  Details tab content had its own independent scroll that silently
  absorbed all the overflow before the outer modal's scroll ever got a
  chance to activate.
- Deleting the currently-ACTIVE persona leaving a blank "ghost" persona
  behind after a SillyTavern refresh — the active-persona pointer wasn't
  being updated on delete, so SillyTavern's own self-healing logic
  silently recreated it at the same id on next load. Also now clears a
  matching default-persona lock or chat-persona lock, and no longer
  aborts cleanup if the avatar file was already gone.

## v1.6.2

## v1.6.2

### Fixed
- The real root cause of the "saved changes don't show up until you switch
  personas and back" bug — the 1.6.1 fix addressed a genuine, confirmed
  part of this (the `persona_description` singular field never being
  written), but a saved edit still didn't appear in the native
  `#persona_description` textarea or the live prompt without a persona
  switch. Turns out `ctx()?.setPersonaDescription` — called after every
  write, meant to refresh the native panel — has **never actually
  existed**: confirmed directly against SillyTavern's own `st-context.js`
  source, `setPersonaDescription` is exported from `personas.js` but never
  re-exported through the public `getContext()` object this extension was
  calling it through. Every one of those calls, in every version,
  including the ones that already fixed the underlying data, was a silent
  no-op. The data was correct after 1.6.1 (which is why the AI backend
  eventually received the right text once a generation happened to run
  past the native panel's stale display) — the visible native panel itself
  just never got told to re-read it, so it sat stale until a persona
  switch triggered SillyTavern's own internal call to the real function.
  Fixed by importing the real, actually-exported `setPersonaDescription`
  directly from `personas.js` instead of going through the broken proxy —
  the same pattern already used elsewhere in this file for `initPersona`.
  This should be the actual, complete fix for the reported behavior, not
  just a partial one.

## v1.6.1

### Fixed
- A saved edit to a persona's description (via the Edit tab's Sections, or
  a rename/position/depth/role change) not showing up in SillyTavern's own
  native description textarea, and not reaching the actual prompt on the
  next generation — until switching to a different persona and back. Root
  cause: SillyTavern reads the description from **two** places —
  `persona_descriptions[id].description` (the per-persona storage entry
  this extension was correctly writing) and `persona_description` (a
  separate, singular "active" field that both the native textarea and the
  prompt builder actually read from, which was never being written by the
  Sections/rename save path). Switching personas "fixed" it because
  SillyTavern's own persona-switch logic happens to copy the storage entry
  into that singular field — masking the bug rather than avoiding it. This
  is the exact same class of bug already fixed for the Variants
  generation-time patch a few versions back (see 1.5.6's note on this);
  that fix just never got carried over to the separate Sections/
  `updatePersona` save path. Both are now kept in sync on every write,
  consistently, everywhere a description gets saved.

## v1.6.0

### Added
- A variant can now be bound to a character **and** a chat at the same
  time, instead of being locked to only one binding type. The old separate
  Character / Chat / Match modes are merged into a single "Automatic
  Bindings" section with both "+ Bind current character" and "+ Bind
  current chat" buttons together, plus the match-pattern field — bind as
  many of the three as you want on one item or group.
- **Important semantics to know:** combining a character binding and a chat
  binding on the same node is **OR**, not AND — it activates when *either*
  matches, not only when both do at once (e.g. "chat X" alone, or
  "character Y" alone, both trigger it; it does not require chat X
  specifically with character Y). This was a deliberate design decision
  made when adding this, not an accidental side effect.

Existing variants keep working with no manual re-configuring: old
character-only, chat-only, match-only, and legacy default-mode data are all
automatically converted to the new combined binding shape the next time
they're loaded.

On that note — the migration code contains a switch statement where the old
`'default'` (always-active) mode intentionally falls through into the
`'manual'` case with no `break;`, so it becomes `mode: 'manual', enabled:
true` on load. That *looks* like a classic missing-break bug on a cold read
(it's exactly the pattern most linters flag), but it isn't — it's the
intended migration path, confirmed by whoever wrote it. Flagging this here
so nobody "fixes" it later by adding a break and silently breaks the
migration instead.

## v1.5.8

### Removed
- The native chat-lock indicator/unlock button in the gallery toolbar,
  added in 1.5.6 and revised in 1.5.7 — pulled entirely. In real use it
  reported "Unlocked" on every click but didn't actually read or change the
  chat's real lock state; rather than keep guessing at SillyTavern's actual
  internals through trial and error, chat-lock is left to SillyTavern's own
  native Persona Management panel ("Open native Persona menu") for now. See
  the note next to `subscribe()` in `st-adapter.js` if this is ever
  revisited — verify the actual read/write behavior against a live chat
  first, before building UI on top of it again.

## v1.5.7

### Fixed
- The chat-lock badge (see 1.5.6, since removed in 1.5.8) rendering as a
  tiny, effectively empty/unclickable dot — the unlock action was only
  wired to a small icon nested inside a larger non-interactive pill, and
  that icon relied solely on the Font Awesome icon font with no fallback.
  Made the whole badge the click target and added a plain emoji fallback.
  This turned out not to be the real problem — see 1.5.8.

## v1.5.6

### Added
- Duplicate button on variant items and groups — clones an existing one
  (with a fresh id on everything, including a group's children) as a
  starting point instead of retyping.
- A search/filter box inside the Variants editor itself, separate from the
  persona-grid search — useful once a single persona has a lot of variants.
- Token count estimates: a small badge on every variant item plus a running
  total at the bottom of the editor (everything configured, active or not —
  the ceiling), and a separate live count on the Preview tab for just what's
  currently active (the real, current cost). Both use whichever tokenizer is
  actually configured, with a rough estimate as a fallback.
- A toast confirmation on Save ("Saved ✓"), so it's never ambiguous whether
  an edit actually landed.
- An unsaved-changes confirmation when leaving the persona detail view (X
  button, Back to Grid, or clicking the backdrop) with unsaved edits,
  instead of silently discarding them.
- A native chat-lock indicator in the gallery toolbar (— see v1.5.8, this
  was removed again shortly after).
- Collapsible variant groups, with the collapsed/expanded state itself saved
  with the persona (persists across reopening the editor or reloading the
  page) rather than resetting every time.
- This changelog, plus the in-app viewer.

### Fixed
- Collapsible variant groups themselves went missing across a couple of
  build/revert cycles while this version was being put together —
  re-implemented as originally settled on (persisted `collapsed` field on
  the group, chevron toggle, item-count badge when collapsed, search
  results force-expand a matching group so results are never hidden behind
  a collapsed one).
- The persona description silently not reaching the actual Chat Completion
  request despite being stored correctly — SillyTavern reads a separate,
  singular `power_user.persona_description` field in addition to the
  per-avatar map; both are now kept in sync on every write.
- The detail modal being mounted on `document.body`, which put every click
  inside it (Back to Grid, Duplicate, Delete, Save — all of it) structurally
  outside SillyTavern's own drawer wrapper, so *any* click anywhere in the
  modal was treated as a background click and closed the whole Persona
  Management tab. Now mounted inside that wrapper instead, fixing it at the
  source rather than intercepting clicks on individual buttons.
- The X button now also closes the native Persona Management tab (via the
  real drawer-icon toggle), not just this extension's own view.
- The Variants search box initially matched anywhere inside a word —
  searching "Ear" also matched "Beard" and "Year" — switched to
  word-boundary matching.
- Two follow-up bugs in that same word-boundary fix, found by testing it
  against more than just the one reported word: a query that itself starts
  with punctuation (e.g. `(test)`) never matched anything, since a
  word-boundary can't exist immediately before punctuation; and
  accented/non-Latin letters (é, ü, 日, etc.) were being misread as "not word
  characters" by JS's ASCII-only `\b`, which quietly broke the fix again for
  any non-English variant titles. Both fixed with Unicode-aware matching and
  a fallback to plain substring matching for punctuation-led queries.

### Removed
- A per-persona image gallery (multiple saved pictures per persona,
  switchable) was built and briefly iterated on internally between 1.5.5 and
  this release, but was fully reverted before ever shipping — it's **not**
  present in this version. It initially stored extra pictures inside
  SillyTavern's own `/User Avatars/` folder, which SillyTavern scans on load
  and silently registers any loose file it finds there as a brand-new
  "[Unnamed Persona]" — every saved gallery picture was quietly minting a
  phantom persona. A corrected version (built on SillyTavern's separate
  `/api/images` store instead, the same one its native character Gallery
  extension uses) was built afterward, but by then the feature was scrapped
  outright rather than reintroduced.
  **If this is ever revisited: do NOT write anything other than a persona's
  own single real avatar into `/User Avatars/` or via `/api/avatars/*`.**

## v1.4.1

### Fixed
- Variant text duplicating/compounding in generated prompts when
  `GENERATION_STARTED` fired more than once before a matching
  `GENERATION_ENDED` (retries, overlapping swipes, etc.) — the description
  swap was recomposing on top of an already-swapped value instead of a clean
  baseline each time, and the eventual restore was putting back the
  compounded value, not the true original.

## v1.4.0

Baseline: persona gallery grid, the Sections editor (core description +
labeled toggleable blocks, baked into the saved description), the Variants
system (items and one level of groups, each independently bindable to
manual / a specific character / a specific chat / a regex-or-text match
against the current character, composed only at generation time and
reverted immediately after), character/chat binding ids, and quick avatar
replace.

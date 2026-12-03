/*
 * Persona Library — Changelog data.
 *
 * Single source of truth for version history, rendered both here (the
 * in-app viewer in Settings, see settings-panel.js) and, kept in sync BY
 * HAND, in CHANGELOG.md at the repo root for anyone reading the repo
 * without launching SillyTavern. If you add an entry here, add the matching
 * one there too — nothing parses one from the other, on purpose, so both
 * stay simple, readable, and independently correct rather than one being a
 * generated artifact of the other.
 *
 * Ordered NEWEST FIRST. Each entry:
 *   { version, added?: string[], fixed?: string[], removed?: string[], note?: string }
 * `note` is free-form prose for anything that doesn't fit neatly into
 * added/fixed/removed (e.g. the image-gallery removal below).
 */
export const CHANGELOG = [
    {
        version: '1.12.2',
        fixed: [
            "Sorting by token count now counts a persona\u2019s Sections as well as its core description (everything it actually injects, except Variants, which only apply at generation time). This applies to both the gallery and the Quick Switcher.",
        ],
    },
    {
        version: '1.12.1',
        fixed: [
            "Merging an incarnation no longer adds its old description as a new \u201c(core)\u201d section. Only the text the main persona doesn\u2019t already have is added to the main\u2019s own description, and a same-titled section is merged into the existing one instead of duplicated.",
        ],
    },
    {
        version: '1.12.0',
        added: [
            "Merge an incarnation into the main persona (incarnation dropdown \u2192 \u201cMerge an incarnation into the main\u2026\u201d). Everything the incarnation has that the main lacks is added to the main persona, then the incarnation is removed. Photo & gallery: Combine (keep the main\u2019s photo, add the incarnation\u2019s images), Replace (the main\u2019s photo and gallery are replaced), or Keep the main\u2019s (the incarnation\u2019s images are discarded).",
            "Make an incarnation the main persona (dropdown \u2192 \u201cMake an incarnation the main persona\u2026\u201d). The chosen incarnation becomes the main (non-deletable) persona and the old main takes its place in the list as an ordinary incarnation. Nothing is copied or lost, and chats locked to either one still get the same content back.",
            "Export can now include image galleries (optional checkbox, off by default). Gallery images are saved at their original quality inside the file, so it can become very large; Import adds them back, including each incarnation\u2019s own gallery.",
        ],
        fixed: [
            "The Persona Lore button no longer fails for personas that sit on another page of SillyTavern\u2019s native (paginated) persona list: it widens the native page size to 1000, or jumps the native list to the right page, before opening the lorebook picker.",
            "Imported template sections keep their fields.",
        ],
    },
    {
        version: '1.11.1',
        changed: [
            "Incarnation dropdown: the delete entries no longer pile up in the menu. There is now a single \u201cDelete an incarnation\u2026\u201d entry that opens its own list of the incarnations that can be deleted (with a Back item).",
            "Import is now a page with a down arrow and Export a page with an up arrow.",
        ],
        fixed: [
            "Importing no longer renames incarnations. They keep exactly the name and tag they were exported with \u2014 no \u201c(Imported)\u201d and no numbering.",
        ],
    },
    {
        version: '1.11.0',
        added: [
            "Export / Import: two new toolbar buttons next to the Folders button. Export opens a searchable list of your personas \u2014 tick the ones you want (or \u201cSelect all shown\u201d), choose to include ALL incarnations or just the original, and it saves one .json file. Import reads that file back, on this or another install, and shows what it found before changing anything.",
            "Export files carry each persona\u2019s description, Sections, Variants, injection settings, name and every incarnation (with its tag), plus one portrait per incarnation so imported personas aren\u2019t blank. Image galleries, image bindings, character/chat locks and folders are not included.",
            "Import never overwrites. A persona that already exists (matched by id, then name) can have the file\u2019s versions added to it as new incarnations, be imported as a separate persona, or be skipped; new personas are created complete with all their incarnations.",
        ],
        changed: [
            "Toolbar rework: \u201cNew Persona\u201d is now a small yellow + person button. The Worlds/Lorebooks and Folders buttons moved up next to it, followed by Import and Export. \u201cOpen native Persona menu\u201d is now just an icon at the right end of the toolbar (the \u201cBack to Persona Library\u201d button still appears while the native menu is showing).",
        ],
    },
    {
        version: '1.10.4',
        added: [
            "Folders: a \u201cManual order\u201d choice in the sort menu (only inside a folder) lets you drag personas into any order. Mouse: click and drag; touch: press and hold, then drag. The order is saved per folder, works with search filters, and picking any other sort leaves your manual order in place for next time.",
            "Folders are now an optional extra that is OFF by default. Turn them on with the new \u201cFolders\u201d checkbox under Extensions \u2192 Persona Library, the same way as the Quick persona switcher; the checkbox has a short description of what it adds. Turning it off only hides the feature \u2014 your folders are kept.",
            "A one-time pop-up on the first load after installing or updating points people to the settings: \u201cExtra features in the extension settings\u201d, with a one-line summary of the Quick persona switcher and Folders. It never shows again.",
            "Folders: a new \u201cAdd multiple to folder\u2026\u201d entry in the persona right-click / three-dot menu. Pick a folder (or make a new one), then tick as many personas as you like in the normal gallery (search still works, and \u201cSelect all shown\u201d ticks everything in view; ones already in the folder are dimmed) and press Add. Nothing changes until you press Add, and Cancel leaves everything as it was.",
            "Folder view: the banner at the top of an open folder is now a slim single row (back, thumbnail, name and synopsis side by side, edit), about half its old height. The description folds out from a small chevron.",
            "Folders: group personas (say, everyone from one universe) into folders. A new folder button sits next to the favorites filter in the gallery toolbar and switches the grid to your folders. Each folder has a name, a short synopsis, a longer description and an optional thumbnail (upload an image, or leave it and a collage of its first few personas is used). Opening a folder shows the normal gallery — search, sort and favorites included — with only that folder\u2019s personas. Add a persona from its right-click / three-dot menu (“Add to folder…”, tick as many folders as you like); inside a folder the same menu offers “Remove from this folder”. Folders only reference personas, so removing one or deleting a folder never deletes the persona.",
        ],
        fixed: [
            "Incarnations now work with SillyTavern\u2019s chat locks and character locks. The right incarnation comes back when you return to a locked chat or to a locked character: the incarnation that is active when you lock a chat or character is the one it returns to (manual swaps inside the chat are temporary; unlock and re-lock to change it; unlocked use is never touched, and a chat lock wins over a character lock). Character locks used to belong to a single incarnation and vanished when you switched to another one; they are now kept for the persona as a whole, and any locks stored on parked incarnations are merged in when you switch to them.",
            "The “Open Worlds/Lorebooks” shortcut now works with PTMT: it clicks the visible World Info tab by its label (and sends a full press, not just a click), and only falls back to SillyTavern\u2019s own hidden icon when there is no such tab.",
            "The expanded text editor\u2019s close (X) button is now a small button inside the editor\u2019s header bar instead of a big circle pinned to the screen corner, so it no longer lands on top of PTMT\u2019s tabs.",
        ],
    },
    {
        version: '1.10.2',
        changed: [
            "Under-the-hood speed-ups (no behavior changes): the page-wide watcher that re-attaches the Quick Switcher now runs at most 4 times a second instead of on every change SillyTavern makes (it was firing on every streamed chat token); window resizing refreshes once per frame; clicking a tile just moves the highlight instead of rebuilding every tile; typing in the search box re-draws the grid once you pause; and the persona list is read with fewer repeated lookups.",
            "Tags are now reusable across your whole library. A tiny caret inside the Tag field (when creating an incarnation, and in \u201cEdit tags…\u201d) opens a small floating menu of every tag you\u2019ve used on any persona, most-used first, plus \u201cOriginal\u201d; typing narrows it. It floats and scrolls, so nothing in the window grows however many tags you collect.",
            "Incarnation tags: every incarnation can now carry an optional tag, shown after its name like \u201cSteve (Fighter)\u201d \u2014 the same way the original used to be marked. Set one when creating an incarnation, or edit any of them (the original included) from \u201cEdit tags\u2026\u201d in the incarnation dropdown. The automatic \u201c(original)\u201d label is gone: a persona\u2019s original is now just \u201cSteve\u201d unless you tag it yourself (try \u201cOriginal\u201d). Tags are display-only and never become part of the persona\u2019s name.",
            "New incarnations can be copied from another persona. A third option in the New incarnation window, \u201cCopy from another persona\u201d, offers a searchable list of your whole library (plus a picker for that persona\u2019s own incarnations, if it has any) \u2014 handy for folding separate \u201cSteve (Fighter)\u201d / \u201cSteve (Ranger)\u201d personas into one persona\u2019s incarnations. It\u2019s a one-time copy and the persona you copy from is never changed.",
            "Section category templates: the character-sheet categories are no longer fixed. A small bookmark on each category section saves its title and field labels as a template (or updates the template of the same name, built-ins included), and it appears in the category dropdown for every persona. A small \u22ef beside the dropdown lets you hide any template (built-in or yours), reset an edited built-in, or delete your own. Only the structure is saved, never the text typed into the fields.",
            "The star on gallery tiles is now a vertical three-dot \u201cmore\u201d indicator (shown on hover) that opens the same menu as a right-click. Favorited personas show three small yellow stars stacked vertically instead (also on hover only), which open the same menu \u2014 favoriting and unfavoriting live there.",
            "Header declutter: the three lock buttons (Default / Character / Chat) are now a single padlock-with-arrow dropdown. Click it to toggle any lock; the menu stays open so you can set several at once, and the padlock turns amber when any lock is on.",
            "The incarnation arrow is now a slim caret attached to the right of the \u201cUse this persona\u201d check (before the lock dropdown) instead of a square button of its own.",
        ],
        fixed: [
            "The editor, Compare, image viewer and dialog windows no longer stay glued to the top of the Persona drawer. With a long persona list you no longer have to scroll back up to find them \u2014 they now stay put on screen, on desktop and mobile, and cover exactly the area the Persona drawer covers \u2014 so they no longer slide underneath bars stacked above it, such as the Probably Too Many Tabs (PTMT) tab bar.",
            "The Compare picker\u2019s search box no longer stretches tall.",
            "Menus (such as the category templates list) opening far from their button, or cut off, when SillyTavern\u2019s drawer traps fixed-position elements \u2014 they now place themselves relative to where they actually are.",
            "Spell check now works in the expanded text editor and in the core description and section text boxes (it had been switched off).",
            "Right-clicking a persona in the chat-bar Quick Switcher no longer jumps into the Persona Management gallery. Edit, Open image gallery, Compare with\u2026 and Manage incarnations now open right over the chat (and work even if the Persona tab was never opened). Compare uses a searchable picker list. The gallery\u2019s own right-click menu is unchanged. Changes made in either place show up in the other immediately.",
        ],
    },
    {
        version: '1.10.1',
        changed: [
            "Incarnations bar replaced by a small caret button next to \u201cBack to grid\u201d. It opens a dropdown to switch, add or delete incarnations, and is tinted when the persona has more than one. Nothing extra sits under the header any more.",
            "The incarnation count badge on gallery tiles moved to the bottom-right corner so it no longer overlaps the ACTIVE badge.",
        ],
        fixed: [
            "Image bindings no longer change a persona\u2019s portrait outside the bound chat/character. A bound image is shown only while its chat or character is open; elsewhere the persona shows its Default image, or else the portrait you last picked yourself. Bindings never alter either, and a persona that is no longer active is restored too.",
        ],
    },
    {
        version: '1.10.0',
        added: [
            "Right-click menu in the Quick Switcher: right-click (or long-press on touch) a persona in the chat-bar popup for the same menu the gallery tiles have. Both menus are built from one shared definition, so they always match. Edit, Open image gallery, Compare with\u2026 and Manage incarnations open the Persona Management drawer and drive the gallery; Set as active, Duplicate, Delete and favorites work even if the gallery isn\u2019t mounted.",
            "Persona Incarnations: complete, separate versions of one persona (Steve \u2192 Steve Z \u2192 Steve M) managed from a new Incarnations bar under the persona\u2019s header. Each has fully independent name, description, sections, injection settings, lorebook, variants, portrait, image gallery, bindings and native character connections. Alternates never appear as extra personas \u2014 not in the gallery, the Quick Switcher or SillyTavern\u2019s native list \u2014 just a small layer badge with the count. Variants are unchanged.",
            "New incarnation dialog: start from a blank slate, or make a one-time copy of selected parts (core description, sections, variants, portrait & gallery, injection settings & lorebook) from any existing incarnation. After creation nothing is shared or synchronized.",
            "Switch incarnations from the bar, or from the right-click menu in either the gallery or the Quick Switcher. You can always return to the original, which can\u2019t be deleted.",
            "Image bindings: each gallery image can be bound to characters and/or chats (link button on the tile) and one image can be the default. While the persona is active, its portrait switches automatically when the chat or character changes \u2014 chat binding first, then character, then default. If nothing matches and there is no default, the portrait is left alone. Bindings belong to the incarnation that owns the gallery.",
            "Searching the gallery also matches the names of a persona\u2019s other incarnations.",
        ],
        note: "Under the hood: the live incarnation is the persona\u2019s ordinary data, and inactive ones are parked as snapshots (with their own portrait copy) in the extension settings, so every existing feature keeps working unchanged. Limitations: Duplicate copies only the live incarnation; SillyTavern\u2019s native character connections only take effect for the live incarnation; switching is refused while a message is generating.",
    },
    {
        version: '1.9.0',
        added: [
            'Favorites: a star on each gallery tile (on hover; always visible once set, and on touch screens). When at least one favorite exists, a star button appears in the toolbar to show favorites only.',
            'More sorting: Recently modified, Token count (highest / lowest first) and Favorites first. \u201CRecently used\u201D now lists the active persona first, then the one used before it, and so on.',
            'Remembers where you left off: the last-used detail tab (opening another persona no longer resets it to Details) and the grid\u2019s scroll position, including after the Persona\u2019s tab is closed and reopened.',
            'Right-click menu on tiles: Set as active, Edit, Duplicate, Open image gallery, Add/Remove favorite, Compare with\u2026, Delete.',
            'Persona comparison: right-click \u2192 Compare with\u2026, then click a second persona. A read-only side-by-side window shows token and character counts, injection settings, lorebook, sections and the description with differing words highlighted. Change either side from its dropdown, or swap them.',
            'Image viewer: the enlarge lightbox now has scroll-wheel zoom toward the cursor, click-and-drag panning, pinch/drag on touch, double-click to toggle fit/zoomed, Fit and 1:1 buttons and keyboard controls, and shows the image\u2019s real pixel size. It always loads the original file, never a thumbnail \u2014 and the portrait opens the gallery original when the current portrait came from the gallery, since SillyTavern stores the portrait itself at a fixed, modest size.',
            'Gallery tab: image count on the tab (Gallery (n)), drag-and-drop image uploads, and drag-to-reorder (the \u00AB \u00BB buttons follow the order).',
        ],
        note: 'Under the hood: a \u201Clast modified\u201D time is now recorded when Persona Library saves a persona, and a persona\u2019s last-used time is also stamped when it becomes active through locks, the native panel or the Quick Switcher.',
    },
    {
        version: '1.8.0',
        added: [
            'Persona image Gallery: a new Gallery tab (after Preview) holds a set of swappable portraits per persona. Add several images at once, click one to make it the persona\u2019s portrait, enlarge or remove any of them. Two new buttons on either side of the persona arrows under the portrait (\u00AB \u00BB) step through that persona\u2019s gallery images; the inner \u2039 \u203A still switch personas.',
            'Safe by design: gallery images live in SillyTavern\u2019s user images folder (never User Avatars), so they can\u2019t show up as extra personas. The persona\u2019s own avatar file is never renamed or deleted \u2014 swapping overwrites it in place with a copy of the chosen image, and every gallery entry is an independent copy. The current portrait is saved into the gallery automatically the first time it\u2019s used. Duplicating a persona copies its gallery files; deleting a persona deletes its own gallery files.',
        ],
    },
    {
        version: '1.7.2',
        fixed: [
            'Found the actual cause of the Preview tab\u2019s scroll freeze (mouse wheel getting "stuck" until you grab the scrollbar by hand), after two earlier compositing-based attempts made things worse and were reverted. Root cause: .pl-preview-output (the output box, nested INSIDE the already-scrollable .pl-preview-view panel) had overscroll-behavior: contain set on it \u2014 the same boilerplate every OUTERMOST scroll container in this modal uses to stop leaking into the gallery grid behind it, accidentally applied to a nested box instead. That property\u2019s job is to stop scroll handing off to the parent once the box hits its own edge, so scrolling past the end of the output text just did nothing. The Edit tab\u2019s textarea fields are nested the same way but never had this set, which is why only Preview was affected. Removed from .pl-preview-output only; .pl-preview-view keeps its own overscroll-behavior: contain, the correct layer for it.',
        ],
    },
    {
        version: '1.7.1',
        fixed: [
            '"Bind to this chat" label missing the card\u2019s name (falling back to the avatar filename) for legacy chat files that didn\u2019t include the character in the chat\u2019s own filename/id. Now prefers the character\u2019s actual display name, and prepends it to the chat id when the id doesn\u2019t already start with it. Rare edge case: if the id already resembles the name but the real name wasn\u2019t available, the label can come out looking doubled \u2014 display-only compromise, not used for any actual matching.',
        ],
    },
    {
        version: '1.7.0',
        added: [
            'Quick Switcher: a small icon in the chat input bar\u2019s icon row, right after SillyTavern\u2019s own extensions (wand) icon, that opens a compact popup for switching your active persona without opening the Persona\u2019s tab \u2014 modeled on SillyTavern\u2019s own Extension-QuickPersona, restyled to match Persona Library: small full-resolution RECTANGLES instead of circular avatar crops (same aspect ratio as the main gallery\u2019s tiles), a SOLID popup background instead of a glassy/blurred one, and a sort menu inside the popup itself (Name A\u2013Z, Name Z\u2013A, Recently created, Token count lowest-first, or Token count highest-first) independent of the main gallery\u2019s own sort. The button itself shows the currently active persona\u2019s own avatar, falling back to a generic icon when none is active yet.',
            'Off by default \u2014 new toggle under Extensions \u2192 Persona Library ("Quick persona switcher (chat bar)"). This is the only thing Persona Library puts in the chat UI itself rather than the Persona\u2019s tab or the Extensions panel, so it stays out of the way unless you opt in. Falls back to the end of the icon row (or a small floating button) if the extensions icon or the chat input\u2019s icon row can\u2019t be found on your build/fork, so the feature stays reachable rather than silently doing nothing.',
        ],
        fixed: [
            'Some scroll stutter/lag in the detail modal, most noticeable while scrolling the Preview tab\u2019s own output box. The modal\u2019s wheel/touch handler (added to stop scroll from leaking into the gallery grid behind it) was calling getComputedStyle() on every ancestor on every single wheel/touch event, forcing a synchronous style recalc before the scroll itself could even happen. Fixed with a short-lived per-node cache instead, with no change to the actual scroll-trap behavior. (A further, bigger CSS-based attempt at the remaining stutter was tried and reverted after it caused a worse scroll-freeze regression \u2014 the stutter itself is unchanged from this fix, reduced but still present.)',
        ],
    },
    {
        version: '1.6.3',
        added: [
            'Native SillyTavern persona locks (Default / Character / Chat) wired directly into the persona detail view \u2014 three lock buttons showing live state and toggling the real thing via ST\u2019s own lock functions.',
            'Locks only work on the currently active persona, same as native \u2014 shown greyed-out with a tooltip on any other persona\u2019s card.',
        ],
        fixed: [
            'Lock icon rendering blank, and the lock button\u2019s highlight not updating until the modal was reopened.',
            'Header buttons (Save, Close, etc.) getting clipped off-screen on narrower widths.',
            'Nav arrows floating in the wrong spot, then overlapping the photo \u2014 moved to a slim bar below the image instead of an overlay.',
            'Large empty gap next to the photo on narrow/stacked screens.',
            'Scrolling past the bottom of the modal bleeding into the gallery grid behind it.',
            'Hardened section field rows so their X/expand buttons can\u2019t get pushed off-screen.',
            '"Back to Grid" is now a small icon-only button \u2014 a composite grid + back-arrow icon (not a bare grid, not an X) so it\u2019s unambiguous at a glance \u2014 instead of a full-width label, and no longer drifts into an isolated gap on wide screens \u2014 moved next to the action icons with a small fixed buffer, not glued to them or floating alone.',
            'Replace Image reordered to sit right after "Use this persona."',
            'New/edited/renamed/duplicated/deleted personas now show up immediately in the native Persona Management list (including its list-view description preview) instead of needing a full page reload.',
            'The hero image and header staying permanently pinned at the top on narrow/short screens with no way to scroll past them \u2014 the Edit/Preview/Details tab content had its own independent scroll that silently absorbed all the overflow before the outer modal\u2019s scroll ever got a chance to activate.',
            'Deleting the currently-ACTIVE persona leaving a blank \u201cghost\u201d persona behind after a SillyTavern refresh \u2014 the active-persona pointer wasn\u2019t being updated on delete, so SillyTavern\u2019s own self-healing logic silently recreated it at the same id on next load. Also now clears a matching default-persona lock or chat-persona lock, and no longer aborts cleanup if the avatar file was already gone.',
        ],
    },
    {
        version: '1.6.2',
        fixed: [
            'The real root cause of the "saved changes don\u2019t show up until you switch personas and back" bug \u2014 the 1.6.1 fix addressed a genuine, confirmed part of this (the persona_description singular field never being written), but a saved edit still didn\u2019t appear in the native #persona_description textarea or the live prompt without a persona switch. Turns out `ctx()?.setPersonaDescription` \u2014 called after every write, meant to refresh the native panel \u2014 has NEVER actually existed: confirmed directly against SillyTavern\u2019s own st-context.js source, setPersonaDescription is exported from personas.js but never re-exported through the public getContext() object this extension was calling it through. Every one of those calls, in every version, including the ones that already fixed the underlying data, was a silent no-op. The data was correct after 1.6.1 (which is why the AI backend eventually received the right text once a generation happened to run past the native panel\u2019s stale display) \u2014 the visible native panel itself just never got told to re-read it, so it sat stale until a persona switch triggered SillyTavern\u2019s own internal call to the real function. Fixed by importing the real, actually-exported setPersonaDescription directly from personas.js instead of going through the broken proxy \u2014 the same pattern already used elsewhere in this file for initPersona. This should be the actual, complete fix for the reported behavior, not just a partial one.',
        ],
    },
    {
        version: '1.6.1',
        fixed: [
            'A saved edit to a persona\u2019s description (via the Edit tab\u2019s Sections, or a rename/position/depth/role change) not showing up in SillyTavern\u2019s own native description textarea, and not reaching the actual prompt on the next generation \u2014 until switching to a different persona and back. Root cause: SillyTavern reads the description from TWO places \u2014 `persona_descriptions[id].description` (the per-persona storage entry this extension was correctly writing) and `persona_description` (a separate, singular \u201cactive\u201d field that both the native textarea and the prompt builder actually read from, which was never being written by the Sections/rename save path). Switching personas "fixed" it because SillyTavern\u2019s own persona-switch logic happens to copy the storage entry into that singular field \u2014 masking the bug rather than avoiding it. This is the exact same class of bug already fixed for the Variants generation-time patch a few versions back (see 1.5.6\u2019s note on this); that fix just never got carried over to the separate Sections/updatePersona save path. Both are now kept in sync on every write, consistently, everywhere a description gets saved.',
        ],
    },
    {
        version: '1.6.0',
        added: [
            'A variant can now be bound to a character AND a chat at the same time, instead of being locked to only one binding type. The old separate Character / Chat / Match modes are merged into a single "Automatic Bindings" section with both "+ Bind current character" and "+ Bind current chat" buttons together, plus the match-pattern field \u2014 bind as many of the three as you want on one item or group.',
            'Important semantics to know: combining a character binding and a chat binding on the same node is OR, not AND \u2014 it activates when EITHER matches, not only when both do at once (e.g. "chat X" alone, or "character Y" alone, both trigger it; it does not require chat X specifically with character Y). This was a deliberate design decision made when adding this, not an accidental side effect.',
        ],
        fixed: [],
        note: 'Existing variants keep working with no manual re-configuring: old character-only, chat-only, match-only, and legacy default-mode data are all automatically converted to the new combined binding shape the next time they\u2019re loaded. On that note \u2014 the migration code contains a switch statement where the old "default" (always-active) mode intentionally falls through into the "manual" case with no `break;`, so it becomes `mode: \'manual\', enabled: true` on load. That LOOKS like a classic missing-break bug on a cold read (it\u2019s exactly the pattern most linters flag), but it isn\u2019t \u2014 it\u2019s the intended migration path, confirmed by whoever wrote it. Flagging this here so nobody "fixes" it later by adding a break and silently breaks the migration instead.',
    },
    {
        version: '1.5.8',
        removed: [
            'The native chat-lock indicator/unlock button in the gallery toolbar, added in 1.5.6 and revised in 1.5.7 \u2014 pulled entirely. In real use it reported "Unlocked" on every click but didn\u2019t actually read or change the chat\u2019s real lock state; rather than keep guessing at SillyTavern\u2019s actual internals through trial and error, chat-lock is left to SillyTavern\u2019s own native Persona Management panel ("Open native Persona menu") for now. See the note on st-adapter.js\u2019s subscribe() function if this is ever revisited \u2014 verify the actual read/write behavior against a live chat first, before building UI on top of it again.',
        ],
    },
    {
        version: '1.5.7',
        fixed: [
            'The chat-lock badge (see 1.5.6, since removed in 1.5.8) rendering as a tiny, effectively empty/unclickable dot \u2014 the unlock action was only wired to a small icon nested inside a larger non-interactive pill, and that icon relied solely on the Font Awesome icon font with no fallback. Made the whole badge the click target and added a plain emoji fallback. This turned out not to be the real problem \u2014 see 1.5.8.',
        ],
    },
    {
        version: '1.5.6',
        added: [
            'Duplicate button on variant items and groups \u2014 clones an existing one (with a fresh id on everything, including a group\u2019s children) as a starting point instead of retyping.',
            'A search/filter box inside the Variants editor itself, separate from the persona-grid search \u2014 useful once a single persona has a lot of variants.',
            'Token count estimates: a small badge on every variant item plus a running total at the bottom of the editor (everything configured, active or not \u2014 the ceiling), and a separate live count on the Preview tab for just what\u2019s currently active (the real, current cost). Both use whichever tokenizer is actually configured, with a rough estimate as a fallback.',
            'A toast confirmation on Save ("Saved \u2713"), so it\u2019s never ambiguous whether an edit actually landed.',
            'An unsaved-changes confirmation when leaving the persona detail view (X button, Back to Grid, or clicking the backdrop) with unsaved edits, instead of silently discarding them.',
            'A native chat-lock indicator in the gallery toolbar (\u2014 see 1.5.8, this was removed again shortly after).',
            'Collapsible variant groups, with the collapsed/expanded state itself saved with the persona (persists across reopening the editor or reloading the page) rather than resetting every time.',
            'This changelog, plus the in-app viewer you\u2019re reading it in.',
        ],
        fixed: [
            'Collapsible variant groups themselves went missing across a couple of build/revert cycles while this version was being put together \u2014 re-implemented as originally settled on (persisted `collapsed` field on the group, chevron toggle, item-count badge when collapsed, search results force-expand a matching group so results are never hidden behind a collapsed one).',
            'The persona description silently not reaching the actual Chat Completion request despite being stored correctly \u2014 SillyTavern reads a separate, singular power_user.persona_description field in addition to the per-avatar map; both are now kept in sync on every write.',
            'The detail modal being mounted on document.body, which put every click inside it (Back to Grid, Duplicate, Delete, Save \u2014 all of it) structurally outside SillyTavern\u2019s own drawer wrapper, so ANY click anywhere in the modal was treated as a background click and closed the whole Persona Management tab. Now mounted inside that wrapper instead, fixing it at the source rather than intercepting clicks on individual buttons.',
            'The X button now also closes the native Persona Management tab (via the real drawer-icon toggle), not just this extension\u2019s own view.',
            'The Variants search box initially matched anywhere inside a word \u2014 searching "Ear" also matched "Beard" and "Year" \u2014 switched to word-boundary matching.',
            'Two follow-up bugs in that same word-boundary fix, found by testing it against more than just the one reported word: a query that itself starts with punctuation (e.g. "(test)") never matched anything, since a word-boundary can\u2019t exist immediately before punctuation; and accented/non-Latin letters (\u00e9, \u00fc, \u65e5, etc.) were being misread as "not word characters" by JS\u2019s ASCII-only \\b, which quietly broke the fix again for any non-English variant titles. Both fixed with Unicode-aware matching and a fallback to plain substring matching for punctuation-led queries.',
        ],
        removed: [],
        note: 'A per-persona image gallery (multiple saved pictures per persona, switchable) was built and briefly iterated on internally between 1.5.5 and this release, but was fully reverted before ever shipping \u2014 it\u2019s not present in this version. It initially stored extra pictures inside SillyTavern\u2019s own /User Avatars/ folder, which SillyTavern scans on load and silently registers any loose file it finds there as a brand-new "[Unnamed Persona]" \u2014 every saved gallery picture was quietly minting a phantom persona. A corrected version (built on SillyTavern\u2019s separate /api/images store instead, the same one its native character Gallery extension uses) was built afterward, but by then the feature was scrapped outright rather than reintroduced. If this is ever revisited: do NOT write anything other than a persona\u2019s own single real avatar into /User Avatars/ or via /api/avatars/*.',
    },
    {
        version: '1.4.1',
        fixed: [
            'Variant text duplicating/compounding in generated prompts when GENERATION_STARTED fired more than once before a matching GENERATION_ENDED (retries, overlapping swipes, etc.) \u2014 the description swap was recomposing on top of an already-swapped value instead of a clean baseline each time, and the eventual restore was putting back the compounded value, not the true original.',
        ],
    },
    {
        version: '1.4.0',
        note: 'Baseline: persona gallery grid, the Sections editor (core description + labeled toggleable blocks, baked into the saved description), the Variants system (items and one level of groups, each independently bindable to manual / a specific character / a specific chat / a regex-or-text match against the current character, composed only at generation time and reverted immediately after), character/chat binding ids, and quick avatar replace.',
    },
];

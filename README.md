# Persona Library

A CharacterLibrary-style gallery for your **personas** in SillyTavern. Replaces
the native Persona Management panel with a full-bleed image grid and a proper
detail view — browse, create, edit, and organize your personas the way you'd
browse characters, instead of scrolling a cramped avatar strip.

<img width="1906" height="918" alt="Screenshot 2026-11-28 214034" src="https://github.com/user-attachments/assets/3cc941dc-d735-435e-baea-7956ec26de4f" />
<img width="1918" height="912" alt="Screenshot 2026-12-12 231658" src="https://github.com/user-attachments/assets/0d2b9bb8-308a-49a7-8795-8cb5c6fc5ffa" />
<img width="1911" height="912" alt="Screenshot 2026-12-12 231720" src="https://github.com/user-attachments/assets/c7d0d657-583a-4dd6-91c2-80e982b8b523" />
<img width="1915" height="916" alt="Screenshot 2026-12-12 231818" src="https://github.com/user-attachments/assets/c65e00a6-1a3d-4449-8728-f3e7352b2d89" />
<img width="1912" height="918" alt="Screenshot 2026-11-28 214406" src="https://github.com/user-attachments/assets/ae4093b1-c194-4ab8-955b-a8409d1d2b50" />
 
<img width="1918" height="916" alt="Screenshot 2026-12-12 230948" src="https://github.com/user-attachments/assets/dc162717-6c19-4604-8e70-4d44e014f2cd" />
<img width="1918" height="917" alt="Screenshot 2026-12-12 231018" src="https://github.com/user-attachments/assets/95206044-2634-4e79-8a47-45056fa134c3" />
<img width="1918" height="916" alt="Screenshot 2026-12-12 231035" src="https://github.com/user-attachments/assets/fcffabc4-233d-4bad-84ff-897108077d68" />
<img width="1918" height="915" alt="Screenshot 2026-12-12 231253" src="https://github.com/user-attachments/assets/8336f6d6-6a5c-4de3-bb40-57018a29b960" />

The Screenshots below are older and slightly outdated but still give a good idea of what the Extension does While i am in the process of updating to newer screenshots (Or a Video of some kind hopefully)
<img width="1918" height="915" alt="Screenshot 2026-08-22 213550" src="https://github.com/user-attachments/assets/584f379c-39fa-4367-bfa5-de9627ecca9f" />
<img width="1918" height="916" alt="Screenshot 2026-08-22 214300" src="https://github.com/user-attachments/assets/6c9ef99b-45c0-4855-981b-989c22382618" />
<img width="1915" height="922" alt="Screenshot 2026-08-22 213500" src="https://github.com/user-attachments/assets/30ddce2b-c087-4ce9-9606-cc4b018077be" />
<img width="1918" height="915" alt="Screenshot 2026-08-22 230202" src="https://github.com/user-attachments/assets/17636ca7-cad2-4faa-a2c0-da39d38d8eba" />
<img width="1918" height="922" alt="Screenshot 2026-08-22 230142" src="https://github.com/user-attachments/assets/3381f25b-4443-46b5-806a-663ea51375b2" />


<img width="1918" height="917" alt="Screenshot 2026-08-22 213627" src="https://github.com/user-attachments/assets/bd9eaa5b-e3c2-4f47-8494-5891462864c4" />
<img width="1918" height="917" alt="Screenshot 2026-08-22 213648" src="https://github.com/user-attachments/assets/5916ee31-b39b-4f2a-b62a-5d89e4c88aa3" />
<img width="1918" height="923" alt="Screenshot 2026-08-22 213643" src="https://github.com/user-attachments/assets/32f3202b-bf75-4a55-bc72-c245b170cfed" />
<img width="1918" height="917" alt="Screenshot 2026-08-22 213656" src="https://github.com/user-attachments/assets/391ae189-2e09-49f8-a231-362f6dac7154" />


## Features

**Gallery**
- Dense, full-bleed photo grid instead of a small avatar strip — full-resolution
  images, not SillyTavern's low-res thumbnail crop
- Search, sort, and an adjustable tile-size slider. Sort by name (A–Z / Z–A),
  recently used (the active persona first, then the one used before it, and
  so on), recently created, recently modified, token count (highest / lowest),
  or favorites first
- **Tile menu button** — hover a tile and a small vertical three-dot button
  appears; click it for the same menu as a right-click (handy on touch
  screens). Personas you've favorited show three tiny yellow stars there
  instead of the dots
- **Favorites** — add or remove them from that menu. Once you have any, a star
  button appears in the toolbar to show favorites only
- **Right-click a tile** for quick actions: Set as active, Edit, Duplicate,
  Open image gallery, Add/Remove favorite, Compare with…, Manage incarnations,
  Add to folder (if Folders is on), Delete. Long menus scroll instead of
  running off the screen
- **Compare** — right-click → *Compare with…*, then pick a second persona
  (from the gallery, or from a searchable list when you start it from the chat
  bar). A read-only side-by-side window shows token and character counts,
  injection settings, lorebook, sections and the description with differing
  words highlighted. Change either side from its dropdown, or swap them
- Remembers where you left off: the last-used detail tab, the grid's scroll
  position, your search and your sort
- Windows (the editor, Compare, dialogs, the image viewer) stay put on screen
  however far you've scrolled a long persona list, and open below the tab bar
  when you use **PTMT** (Probably Too Many Tabs) instead of sliding under it
- `+ New Persona` right in the toolbar — create one without leaving the gallery

**Detail view** — click any persona to open a large modal with three tabs:
- **Details** — a clean, read-only summary: image and every part of the
  description laid out as labeled blocks
- **Edit** — rename, replace the image, and write the description. Beyond the
  core description, add any number of **Additional Sections**: either a plain
  freeform block (Outfit, Mood, Scene Details, or your own custom title), or a
  ready-made **character-sheet category** (Appearance, Mentality, Character
  Lore, Social Relationships, and more) with its own labeled fields instead of
  one big paragraph. Drag the grip handle on any section to reorder it —
  sections are folded into the final description in the order shown, so this
  isn't just cosmetic
  - **Your own category templates** — the bookmark button on a category
    section saves its title and field labels (never the text you typed in
    them) as a template. Saved templates appear in the category dropdown for
    every persona. A tiny "…" button next to *Add category* lets you hide any
    of the built-in nine, edit them, reset them, or delete your own
  - Spell check works in the text boxes, including the expanded full-screen
    editor (whose close button is now a small button in its header bar)
- **Preview** — shows *exactly* what gets folded into the prompt the AI
  receives, live, as you edit — core description plus every enabled section
  and currently-active variant, composed exactly the way SillyTavern will
  inject it, plus a live token-count estimate for that exact result

Prev/next arrows let you flip between personas without closing the modal.
Saving shows a toast confirmation ("Saved ✓") so it's never ambiguous whether
an edit landed, and closing the detail view (X, Back to Grid, or clicking the
backdrop) with unsaved changes asks first instead of silently discarding them.

Everything (name, image, description, injection position/depth/role) writes
through SillyTavern's own persona functions, so it stays fully compatible with
the native Persona Management panel, other extensions, and your existing
personas — nothing is stored in a separate, incompatible format.

## Incarnations — separate full versions of one persona

Variants (below) are for smaller tweaks. An **Incarnation** is an entirely
different version of the same character — e.g. *Steve*, *Steve Z* (zombie
apocalypse) and *Steve M* (high-fantasy mage) — kept inside ONE persona entry.

- Open a persona and click the small arrow right after the ✓ *Use* button in
  its header (or right-click a tile → *Manage incarnations…*): the menu lists
  them. Click one to switch, add a **New incarnation**, or delete one (the
  original can't be deleted; the delete prompt shows the incarnation's name
  and tag so you can be sure it's the right one).
- **Tags** — every incarnation can carry an optional free-text tag, shown after
  its name like *Steve (Fighter)*. Set one when creating an incarnation or
  later via *Edit tags…*. None are added automatically — the original is just
  "Steve" until you tag it. A small caret in the tag field opens a menu of
  every tag you've already used on any persona (most-used first), so reusing
  *Mage* on another persona is one click.
- Each incarnation has completely independent data: name, description,
  sections, injection settings, lorebook, variants, portrait, image gallery,
  bindings and native character connections. Editing one never changes
  another — there is no inheritance or syncing.
- When creating one you can **start blank**, make a **one-time copy** of
  chosen parts from an existing incarnation, or **copy from another persona**
  (pick from a searchable list of your whole library — works fine with
  hundreds of personas). After that it is independent.
- Alternates never show up as extra personas — not in the gallery, the Quick
  Switcher or SillyTavern's native list. The tile shows a layer badge with the
  count and displays whichever incarnation is currently live.
- Limits: Duplicate copies only the live incarnation; native character
  connections only apply to the live one; switching is blocked mid-generation.

## Folders (optional, off by default)

Group personas — say, everyone from one universe — into folders. Folders are
an optional extra, so turn them on under **Extensions → Persona Library →
Folders**. Turning them off just hides the feature; your folders are kept.

- A **folder button** sits next to the favorites filter in the gallery
  toolbar. Click it to see your folders as cards; click it again to go back to
  all personas
- Each folder has a **name, short synopsis, longer description and thumbnail**.
  Upload an image for the thumbnail, or leave it and a collage of the first few
  personas is used. Right-click a folder card (or use its three-dot button) to
  open, edit or delete it
- Opening a folder shows the normal gallery with only that folder's personas —
  search, sort and favorites all still work — under a slim banner with its name
  and synopsis (the description folds out from a small chevron)
- A persona can be in **as many folders as you like**. Right-click a persona →
  *Add to folder…* and tick folders, or choose *Add multiple to folder…* to
  pick a folder and then tick as many personas as you want in one go (nothing
  changes until you press Add). Inside a folder, the menu offers *Remove from
  this folder*
- **Manual order** — inside a folder, pick *Manual order (drag to arrange)* in
  the sort menu and drag personas into whatever order you want (mouse: click
  and drag; touch: press, hold, then drag). The order is saved per folder
- Folders only *point at* personas: removing one from a folder, or deleting a
  folder, never deletes the persona

## Image bindings

In a persona's **Gallery** tab, the link button on an image binds it to the
current character and/or chat, and can mark it as the persona's default image.
While that persona is active, the portrait switches automatically on chat or
character change: chat binding first, then character, then default. With no
match and no default the portrait is left alone. Bindings belong to the
incarnation that owns the gallery.

## Variants — dynamic, character/chat-aware blocks

Sections (above) are permanent: once saved, they're baked into the persona's
actual stored description and stay there. **Variants** are the opposite —
blocks of text that only get added to the description *while a message is
actually generating*, and are automatically reverted the instant generation
ends or is stopped. Nothing lingers if something goes wrong mid-generation;
the original description is always restored.

Each variant can be gated by how it should activate:
- **Manual** — a plain on/off toggle
- **Default** — always active
- **Character** — only active when a specific character (or characters) is
  the one you're chatting with
- **Chat** — only active in a specific chat
- **Match** — active when a pattern (plain text or a `/regex/flags`) matches
  the current character's description

Variants can be grouped one level deep — a group has its own binding gating
the whole group, and each child inside it is still independently evaluated,
so a child can be off even inside an otherwise-active group. Groups are
collapsible (click the chevron) to keep a long list manageable — the
collapsed/expanded state itself is saved with the persona, so it doesn't
reset every time you reopen the editor. An optional wrapper template (with a
`{{PROMPT}}` placeholder) and a custom joiner string are both available for
how the composed result gets assembled.

A few conveniences once a persona has a lot of variants:
- A **duplicate button** on every item and group clones it (fresh IDs on
  everything, including a group's children) as a starting point instead of
  retyping
- A **search box** inside the Variants editor filters the list by title or
  content (word-boundary matching, not plain substring — searching "Ear"
  won't match "Beard" or "Year")
- **Token count estimates**: a small badge on every item plus a running total
  at the bottom of the editor (everything configured, active or not — the
  ceiling), using whichever tokenizer is actually configured, with a rough
  estimate as a fallback

**Character bindings, and the "Reliable character bindings" setting:** by
default, a variant bound to "this character" is matched by that character's
avatar filename — the same method SillyTavern's own native persona–character
connections use, and nothing about the character card is touched. The
trade-off is that renaming the character's file, or re-importing the card,
can silently break the binding. Turning on **Reliable character bindings**
(Extensions panel → Persona Library) changes this: the first time you bind a
variant to a character, a small identifier gets written into that
character's own card data, using SillyTavern's standard per-character
extension-data field. That identifier travels with the card through renames
and export/re-import, so the binding keeps working. This only happens once,
only for a character you actually bind something to — never proactively.
Chat bindings are unaffected by this setting either way; those live inside
the chat's own metadata already, so they're reliable regardless.

## Quick Switcher (chat bar, off by default)

A small icon can be added next to the chat input for switching your active
persona without opening the Persona's tab at all — modeled on SillyTavern's
own [Extension-QuickPersona](https://github.com/SillyTavern/Extension-QuickPersona),
restyled to match Persona Library:

- Small full-resolution **rectangles**, not circular crops — same aspect
  ratio as the main gallery's tiles
- A **solid** popup background rather than a glassy/blurred one, so it stays
  readable over a busy chat log
- A sort menu inside the popup itself: Name (A–Z), Name (Z–A), Recently
  created, or Token count — independent of the main gallery's own sort
- **Right-click a persona** in the popup for the same quick actions as the
  gallery (Edit, Compare with…, Open image gallery, Manage incarnations,
  Duplicate, Favorite, Delete). They open right over your chat — no need to
  open the Persona's tab — and never interfere with the gallery's own menu

This is the one thing Persona Library puts in the chat UI itself rather than
the Persona's tab or the Extensions panel, so it's **off by default** (like
Folders, it's an optional extra — the first time you load a new version a
small pop-up reminds you that these extras live in the extension settings). Turn
it on under **Extensions → Persona Library → Quick persona switcher (chat
bar)**. If the icon doesn't show up next to your chat input after enabling
it, it likely fell back to a small floating button in the bottom-right
corner instead — see the comment above `MOUNT_CANDIDATES` in
`modules/quick-switcher.js` for how to report the correct element so it can
be pinned to the real chat-bar icon row on your build/fork.

## Persona Image Gallery

Every persona can have its own set of swappable portraits.

- **Gallery tab** (after Preview, with an image count — `Gallery (4)`): add
  several images at once, or drag image files onto the tab. Click an image to
  make it the persona's portrait (the `CURRENT` badge marks it); remove images
  or drag a tile's grip to reorder them — the `«` `»` buttons follow that order.
- **Image viewer** — click the portrait or a gallery image's magnifier to open
  it. Scroll to zoom toward the cursor, drag to pan, double-click to jump
  between fit and a closer look, or use the Fit / 1:1 buttons (keys: `+` `-`
  `0` `1`, arrows to pan, `Esc` to close; pinch and drag on touch screens). It
  always loads the original file, never a thumbnail, and shows its pixel size.
  Note that SillyTavern stores the portrait itself at a fixed, modest size —
  when the current portrait came from the Gallery, the viewer opens the
  untouched original instead, so zooming shows real detail.
- **`«` `»` buttons** on either side of the persona arrows under the portrait
  step through that persona's gallery images. The inner `‹` `›` still switch
  personas.
- Images are stored in SillyTavern's user images folder
  (`data/<user>/user/images/pl-gallery_<persona>/`), never in User Avatars, so
  they can't show up as extra personas. The persona's own avatar file is only
  ever overwritten in place; every gallery image is an independent copy.
- Duplicating a persona copies its gallery; deleting a persona deletes its
  gallery files. Removing a gallery image never touches the persona.
- Swapping re-saves the image through SillyTavern's avatar upload, so animated
  GIFs become still images as the portrait (the gallery copy stays animated).

## Installation

**Option A — SillyTavern's built-in installer (recommended)**

1. In SillyTavern, open **Extensions** → **Install Extension**
2. Paste this repo's URL:
   ```
   https://github.com/Maxwell5600/Persona-Library
   ```
3. Confirm the install, then reload the page

**Option B — Manual download**

1. Either:
   - Download this repo as a zip (**Code → Download ZIP** on GitHub), or
   - Grab a packaged release zip from the [Releases](https://github.com/Maxwell5600/Persona-Library/releases) page, if one is available
2. Extract it into your SillyTavern install at:
   ```
   SillyTavern/public/scripts/extensions/third-party/Persona-Library/
   ```
   so the folder directly contains `manifest.json`, `index.js`,
   `persona-library.css`, and a `modules/` folder — not nested inside an extra
   subfolder (rename the extracted folder if GitHub's zip added a `-main`
   suffix)
3. Reload SillyTavern, then enable **Persona Library** in the Extensions panel
   if it isn't already on

## Usage

Open the **Persona's** tab like normal — the gallery replaces the native panel
there automatically. Click a persona to open the detail view; click the
background outside the modal, or the X, to close it (either will warn first
if you have unsaved changes).

Variants are configured per-persona alongside Sections in the Edit tab. The
"Reliable character bindings" setting lives separately, under
**Extensions → Persona Library**, since it's an install-wide behavior choice
rather than something per-persona. Right below it is a **What's New /
Changelog** section showing what changed between versions, with a small
"NEW" badge when there's something you haven't seen yet.

## Navigation & passthroughs to native SillyTavern UI

A few small additions aimed at not getting in your way when you need
something this extension may not cover itself:

- **Back to Grid** — a button in the detail view's header (top-left, next to
  the Use/Replace-image/Duplicate/Delete icons) that returns you to the
  persona grid without leaving the tab. This is distinct from the X in the
  same header, which closes the whole panel — Back to Grid is for "I'm done
  with this persona, show me the others," X is for "I'm done with the tab
  entirely." Both warn first if you have unsaved changes.
- **Worlds/Lorebooks** (book icon, top toolbar) — jumps straight to
  SillyTavern's native World Info / Lorebook panel, since managing lorebooks
  isn't something Persona Library reimplements. With **PTMT** it clicks the
  visible *World Info* tab instead of SillyTavern's hidden native icon.
- **Persona Lore** (book-bookmark icon, in a persona's own detail view) —
  jumps to SillyTavern's native picker for linking/changing which lorebook
  is attached to *that specific persona*, the same way the button above does
  for World Info generally.
- **Open native Persona menu** (button above the gallery, always visible) —
  Persona Library works by hiding SillyTavern's original Persona Management
  UI and mounting its own gallery in the same spot. Some native
  functionality doesn't have a Persona Library equivalent yet (chat-lock, for
  one — see Notes/limitations below), so this button temporarily reverses
  that: it hides the gallery and reveals the real, original panel underneath.
  Click it again (now labeled **Back to Persona Library**) to swap back.
  Nothing about your data changes either way — it's purely a display toggle.

The Worlds/Lorebooks and Persona Lore buttons both work by finding and
clicking SillyTavern's own native controls, so if one doesn't do anything on
your particular SillyTavern build/fork, the underlying element ID may differ
from what's expected — please open an issue with what you see (or don't see)
in the browser console. The native Persona menu toggle doesn't have this
issue, since it's just flipping a display state Persona Library already
controls rather than searching for anything.

## How the description is built

Two layers, composed in order:

1. **Sections** (permanent) — your core description plus every *enabled*
   section get joined together and written into SillyTavern's real persona
   description field on save — the same one the native panel uses. Nothing
   about the underlying data format changes; sections are purely an editing
   convenience on top of it.
2. **Variants** (temporary) — at the moment generation starts, whichever
   variants currently match their binding get appended to that same field,
   and the original is restored the instant generation ends.

The **Preview** tab shows you the Sections-only composed result before you
even save — the base text every generation starts from, before any variants
that happen to be active get layered on top of it at that moment.

## Notes / limitations

- The Sections breakdown itself (which parts are "Outfit" vs "Lore", etc.),
  and all Variants data, is stored in this extension's own settings, keyed by
  persona (Variants) or by persona and character/chat (bindings). The
  *composed* Sections result is written into SillyTavern's native description
  field, so your personas work normally even without this extension
  installed — but the Sections/Variants structure specifically won't travel
  with a plain SillyTavern backup/restore unless your extension settings are
  included too.
- Chat-bound variants store their binding id inside that chat's own
  `chat_metadata`, so they travel with the chat itself.
- Chat-lock (locking a persona to a specific chat) is intentionally **not**
  surfaced in this extension's own UI — an earlier attempt at that shipped
  briefly and didn't actually work correctly, so it was pulled rather than
  left half-functional. Use **Open native Persona menu** for that, or the
  native `/persona-lock` slash command. See `CHANGELOG.md` for the full story
  if you're curious.
- Built and tested against a recent SillyTavern release build. If something
  breaks after a SillyTavern update, please open an issue with what changed.

## Changelog

See [`CHANGELOG.md`](CHANGELOG.md) for the full version history, or open
**Extensions → Persona Library** in SillyTavern for the same thing in-app.

## Credits

Visual direction inspired by [CharacterLibrary](https://github.com/Sillyanonymous/SillyTavern-CharacterLibrary).

The Variants concept (dynamic, conditionally-active description blocks) draws on the same idea as [SillyTavern-Persona-Management-Extended](https://github.com/dmitryplyaskin/SillyTavern-Persona-Management-Extended)'s
"Additional Descriptions," implemented independently here. Built independently
overall, for personas rather than characters.

A thank you to https://github.com/Shin-F/Persona-Multi-Avatars for Doing the multi-avatar and Image Bindings first. Persona Library now has its own built in version (Added with incarnations) but i do encourage you to try it out and see if ya like that one its got a bit of a different feel and vibe to it than the one native to Persona Library.

## A note on how this was built

This extension was built through an extended conversation with Claude (Anthropic),
directing every design decision, feature, and bug fix — but not hand-writing the
code line by line. Sharing that plainly rather than leaving it unstated.

## License

[Unlicense](LICENSE) — public domain dedication. Use it however you'd like.


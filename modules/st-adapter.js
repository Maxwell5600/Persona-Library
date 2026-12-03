/*
 * Persona Library — SillyTavern data adapter.
 * Reads and writes persona state through SillyTavern's own context/settings,
 * so nothing diverges from the native persona UI.
 */

// getContext() does NOT expose persona-switching (setUserAvatar) or the
// active persona id (user_avatar) — verified directly against ST's source.
// Both ARE genuine module exports of script.js though, just not routed
// through the context wrapper, so we import them directly instead of
// guessing at DOM selectors or context properties that don't exist.
import { setUserAvatar as stSetUserAvatar, user_avatar as activeUserAvatar, default_user_avatar, setUserName } from '../../../../../script.js';
import {
    initPersona,
    setPersonaDescription as stSetPersonaDescription,
    isPersonaLocked as stIsPersonaLocked,
    setPersonaLockState as stSetPersonaLockState,
    getUserAvatars as stGetUserAvatars,
} from '../../../../personas.js';
import { composeVariants, normalizeVariants, defaultVariants, cloneNode } from './variants.js';

const SETTINGS_KEY = 'personaLibrary';
const SECTIONS_KEY = 'personaLibrarySections';
const VARIANTS_KEY = 'personaLibraryVariants';
const GALLERY_KEY = 'personaLibraryGallery';
const MODIFIED_KEY = 'personaLibraryModified';
const INCARNATIONS_KEY = 'personaLibraryIncarnations';
const FOLDERS_KEY = 'personaLibraryFolders';
const MAIN_INC = 'main'; // key of every persona's original incarnation
const CHAR_BINDING_FIELD = 'personaLibraryBindingId';
const CHAT_BINDING_KEY = 'personaLibraryBindingId';
const DEFAULTS = {
    sort: 'name', tile: 150, query: '', reliableCharacterBindings: false, lastSeenChangelogVersion: '',
    // Quick Switcher (see modules/quick-switcher.js): a small persona picker
    // mounted next to the chat input bar, independent of the main gallery
    // being open. Off by default — this is the one thing Persona Library
    // puts somewhere OTHER than the Persona's tab or the Extensions panel,
    // so it defaults to not touching the chat UI unless explicitly opted in.
    quickSwitcherEnabled: false,
    // Sort order for the Quick Switcher's OWN list — deliberately a separate
    // key from `sort` above (the main gallery's sort) so picking a different
    // order in one doesn't silently change the other.
    quickSwitcherSort: 'name',
    // Folders (see the "Folders" section in this file and gallery.js): groups
    // of personas with their own gallery view. Off by default, like the Quick
    // Switcher — an opt-in extra, turned on in the Extensions-tab settings.
    foldersEnabled: false,
    // Set once the one-time "extra features are in the settings" notice has
    // been shown (see index.js), so it never nags again.
    extraFeaturesNoticeSeen: false,
    // Gallery view state, remembered between sessions (see gallery.js).
    // `favorites` is a list of persona ids; `favoritesOnly` is the optional
    // "show only favorites" filter; `detailTab` is the last-used tab of the
    // detail view; `scrollTop` is the grid's last scroll position.
    favorites: [],
    favoritesOnly: false,
    detailTab: 'details',
    scrollTop: 0,
};

export const ctx = () => globalThis.SillyTavern?.getContext?.() ?? null;

/*
 * "Recently modified" support. SillyTavern keeps no modified-date for a
 * persona (only date_added / date_last_used), so we stamp one ourselves
 * whenever Persona Library saves something about it. Kept in our own
 * extension settings, never in power_user, so nothing native is touched.
 */
function modifiedStore() {
    const c = ctx();
    if (!c?.extensionSettings) return {};
    c.extensionSettings[MODIFIED_KEY] = c.extensionSettings[MODIFIED_KEY] ?? {};
    return c.extensionSettings[MODIFIED_KEY];
}

function touchModified(id) {
    if (!id) return;
    modifiedStore()[id] = Date.now();
}

/**
 * SillyTavern's own code emits event_types.PERSONA_UPDATED after any
 * rename/description/avatar change — that's what the chat header, the
 * {{user}} macro re-render, and other native UI actually listen for. We
 * were mutating power_user data directly without ever emitting it, so
 * nothing outside our own gallery knew a persona had changed until a full
 * page reload forced everything to re-read from scratch.
 */
function notifyPersonaUpdated(id) {
    const c = ctx();
    try {
        c?.eventSource?.emit?.(c?.event_types?.PERSONA_UPDATED, id);
    } catch (e) {
        console.warn('[PersonaLibrary] could not emit PERSONA_UPDATED', e);
    }
}

/**
 * Refreshes SillyTavern's OWN native persona UI (the #persona_description
 * textarea, its token count, the depth/role dropdowns, the lorebook-link
 * indicator) to match whatever was just written to power_user.
 *
 * Every previous call site in this file tried to do this via
 * `ctx()?.setPersonaDescription`, which — confirmed directly against
 * SillyTavern's own st-context.js source — has NEVER actually existed:
 * setPersonaDescription is exported from personas.js but never re-exported
 * through the public getContext() object. That means every one of those
 * calls has been a silent no-op since this code was first written, in
 * every version, including the ones that already correctly fixed the
 * underlying DATA (the 1.6.1 persona_description-singular-field fix,
 * confirmed correct via a raw backend payload capture — generation reads
 * that field directly, a separate path from this). The data was right;
 * the visible native panel just never got told to re-read it, so it sat
 * stale until a persona switch happened to trigger ST's OWN internal call
 * to the real function.
 *
 * Fixed by importing the real, actually-exported function directly from
 * personas.js (see the top of this file) instead of going through the
 * broken proxy.
 */
function refreshNativePersonaUI() {
    try {
        stSetPersonaDescription();
    } catch (e) {
        console.warn('[PersonaLibrary] setPersonaDescription() (direct import) failed', e);
    }
}

/**
 * Rebuilds SillyTavern's OWN native persona LIST — the `#user_avatar_block`
 * rows in the Persona Management panel, in BOTH list and grid view — to
 * match whatever was just written to power_user.
 *
 * This is a genuinely separate gap from refreshNativePersonaUI() above, not
 * a duplicate of it: that one refreshes the single currently-SELECTED
 * persona's own detail panel (the #persona_description textarea, its token
 * count, etc) via setPersonaDescription(). This one rebuilds every row's own
 * card — including each row's own inline description preview, since
 * confirmed directly against personas.js's getUserAvatarBlock(), that text
 * is read fresh from power_user.persona_descriptions[avatarId]?.description
 * every time THIS function runs, not on any other trigger. A brand-new
 * persona created here, or an existing one's name/description edited here,
 * updated power_user correctly either way — but nothing ever told the native
 * list to re-read it, so it just sat stale (missing entirely for a new
 * persona, or showing old text for an edited one) until a full page reload
 * happened to call this on its own via ST's own startup sequence.
 *
 * Confirmed this is exactly what native's OWN mutating flows do themselves:
 * uploadUserAvatar() (the tail end of both native's own "Create" persona
 * button and its avatar-replace flow) ends with this exact call, and
 * convertCharacterToPersona() calls it explicitly too. This mirrors that
 * rather than inventing a new refresh mechanism.
 *
 * @param {string} [openPageAt] Optional persona id to jump the native list's
 *   pagination to, so a newly created/duplicated persona is immediately
 *   visible without the user having to page over to find it themselves —
 *   same optional parameter native's own calls use it for.
 */
function refreshNativePersonaList(openPageAt = '') {
    try {
        // Async, but deliberately not awaited by any caller here — every
        // call site below already does its own saveSettingsDebounced() and
        // notifyPersonaUpdated() synchronously, so this can run in the
        // background without delaying this function's own return the same
        // way none of the other native refresh calls in this file block on
        // it either.
        stGetUserAvatars(true, openPageAt);
    } catch (e) {
        console.warn('[PersonaLibrary] getUserAvatars() (native list refresh) failed', e);
    }
}

function powerUser() {
    const c = ctx();
    return c?.powerUserSettings ?? globalThis.power_user ?? {};
}

async function headers(json = true) {
    const c = ctx();
    let h = {};
    try { h = { ...(c?.getRequestHeaders?.() ?? {}) }; } catch { /* ignore */ }
    if (!h['X-CSRF-Token']) {
        try {
            const res = await fetch('/csrf-token');
            if (res.ok) h['X-CSRF-Token'] = (await res.json()).token;
        } catch { /* ignore */ }
    }
    if (json) h['Content-Type'] = 'application/json';
    else delete h['Content-Type'];
    return h;
}

// Cache-busting tokens, keyed by persona id. avatarUrl() consults this on
// every call, so a re-render after a replace still gets the fresh image —
// patching only the currently-visible <img> tags wasn't enough, since the
// very next re-render rebuilds them from a plain (cacheable) URL.
const avatarCacheBust = {};

export function avatarUrl(id) {
    const v = avatarCacheBust[id];
    return `/User%20Avatars/${encodeURIComponent(id)}${v ? `?v=${v}` : ''}`;
}

export function avatarThumbFallback(id) {
    return `/thumbnail?type=persona&file=${encodeURIComponent(id)}`;
}

/*
 * Sections: an extensible layer on top of the plain persona description —
 * a "core" block plus any number of labeled, toggleable blocks (Outfit,
 * Scene Details, Lore, Rules, Mood, or custom ones). We keep the source of
 * truth for these here, under our own extension settings, and RECOMPOSE the
 * final text into SillyTavern's native persona_descriptions[id].description
 * whenever something changes — that's the field ST actually injects into
 * the prompt, so nothing new needs to hook into generation directly.
 *
 * Trade-off: only the composed result round-trips through ST's own backup/
 * restore and the native persona editor. The core/sections breakdown lives
 * only in this extension's settings.
 */
function sectionsStore() {
    const c = ctx();
    if (!c?.extensionSettings) return {};
    c.extensionSettings[SECTIONS_KEY] = c.extensionSettings[SECTIONS_KEY] ?? {};
    return c.extensionSettings[SECTIONS_KEY];
}

export function getPersonaSections(id) {
    const store = sectionsStore();
    if (store[id]) return structuredClone(store[id]);
    // First time we've touched this persona: treat its existing native
    // description as the "core" text, with no extra sections yet.
    // IMPORTANT: if a variant swap is currently active for THIS persona,
    // persona_descriptions[id].description is temporarily the composed
    // (core+variants) text, not the real core — falling back to it directly
    // here would let composed text leak into the Edit tab as if it were the
    // real saved value. Use the live PATCH SNAPSHOT in that case instead
    // (see patchState below) — NOT a separately-cached copy, so this always
    // reflects whatever was actually saved, however it got there (native ST
    // panel, another extension, an import, etc.).
    const pu = powerUser();
    const existing = (patchState.active && patchState.id === id)
        ? patchState.original
        : (pu.persona_descriptions?.[id]?.description ?? '');
    return { core: existing, sections: [] };
}

export function composeDescription(core, sections) {
    const parts = [(core ?? '').trim()];
    for (const s of sections ?? []) {
        if (!s.enabled || !(s.content ?? '').trim()) continue;
        parts.push(`[${s.title || 'Section'}: ${s.content.trim()}]`);
    }
    return parts.filter(Boolean).join('\n\n');
}

export async function savePersonaSections(id, { core, sections }) {
    const store = sectionsStore();
    store[id] = { core, sections };
    const pu = powerUser();
    pu.persona_descriptions = pu.persona_descriptions ?? {};
    const d = pu.persona_descriptions[id] ?? { position: 0, depth: 2, role: 0, lorebook: '' };
    d.description = composeDescription(core, sections);
    pu.persona_descriptions[id] = d;
    if (getActiveId() === id) {
        // The field ST's own prompt builder and the native #persona_description
        // textarea actually read from — persona_descriptions[id].description
        // (above) is just the storage entry. Writing only that left this
        // persona's description invisible to both the native panel and the
        // next generation until a persona switch happened to copy it over
        // (SillyTavern's own selectCurrentPersona() does that on switch,
        // which is why it "fixed itself" that way). Same class of bug as the
        // one already fixed for the Variants patch path below — that fix
        // just never got carried over to this, separate, save path.
        pu.persona_description = d.description;
        refreshNativePersonaUI();
    }
    touchModified(id);
    ctx()?.saveSettingsDebounced?.();
    notifyPersonaUpdated(id);
    refreshNativePersonaList(id);
}

/*
 * Variants — see modules/variants.js for the pure data model. Everything
 * here is the SillyTavern-specific half: where the per-persona variant tree
 * is stored, how "this character" / "this chat" get a stable identity, and
 * the generation-time hook that composes them in and reverts them back out
 * without ever touching the persona's real, saved description.
 */
function variantsStore() {
    const c = ctx();
    if (!c?.extensionSettings) return {};
    c.extensionSettings[VARIANTS_KEY] = c.extensionSettings[VARIANTS_KEY] ?? {};
    return c.extensionSettings[VARIANTS_KEY];
}

export function getPersonaVariants(id) {
    const store = variantsStore();
    return normalizeVariants(store[id] ?? defaultVariants());
}

export function savePersonaVariants(id, data) {
    const store = variantsStore();
    store[id] = normalizeVariants(data);
    ctx()?.saveSettingsDebounced?.();
}

export function getReliableCharacterBindings() {
    return !!getSettings().reliableCharacterBindings;
}

/**
 * Info about whatever character is currently open, including its Persona
 * Library binding id IF one has already been stamped — this never writes
 * anything, it only reads. Returns null if no character is open.
 */
export function getCurrentCharacterInfo() {
    const c = ctx();
    const idx = c?.characterId;
    if (idx === undefined || idx === null || idx === '') return null;
    const character = c?.characters?.[idx];
    if (!character) return null;
    // Mirror the exact same fallback the UI uses when writing a binding ref
    // (see gallery.js "+ Bind current character": `uuid ?? \`avatar:${avatar}\``).
    // Without this, a ref saved while "Reliable character bindings" was off
    // (the default) can never be matched at generation time, since this
    // function would otherwise only ever return the stamped extension-field
    // id — null whenever that setting is off — and isNodeActive short-
    // circuits to false on a null characterBindingId regardless of what's
    // actually sitting in the node's refs.
    const stamped = character.data?.extensions?.[CHAR_BINDING_FIELD] ?? null;
    return {
        index: idx,
        name: character.name ?? '',
        avatar: character.avatar ?? '',
        description: character.description ?? '',
        bindingId: stamped ?? (character.avatar ? `avatar:${character.avatar}` : null),
    };
}

/** Read-only accessor used during generation — never stamps anything itself. */
export function getCharacterBindingId() {
    return getCurrentCharacterInfo()?.bindingId ?? null;
}

/**
 * Returns a stable id for the currently-open character, reusing an existing
 * stamp if one's already there (from ANY variant, any persona — the id lives
 * on the character, not on our data). Only mints and writes a new one if the
 * "Reliable character bindings" setting is on; otherwise returns null so
 * callers fall back to avatar-filename matching, same as native ST.
 */
export async function ensureCharacterBindingId() {
    const c = ctx();
    const info = getCurrentCharacterInfo();
    if (!info) return null;
    if (info.bindingId) return info.bindingId;
    if (!getReliableCharacterBindings()) return null;
    if (typeof c?.writeExtensionField !== 'function') {
        console.warn('[PersonaLibrary] writeExtensionField is unavailable in this ST version; cannot stamp a reliable character binding.');
        return null;
    }
    const uuid = crypto.randomUUID();
    try {
        await c.writeExtensionField(info.index, CHAR_BINDING_FIELD, uuid);
        return uuid;
    } catch (e) {
        console.warn('[PersonaLibrary] could not stamp character binding id', e);
        return null;
    }
}

/** Read-only — the current chat's binding id, if one's already been stamped. */
export function getChatBindingId() {
    return ctx()?.chatMetadata?.[CHAT_BINDING_KEY] ?? null;
}

/**
 * Mints and persists a stable id for the CURRENT chat, stored inside the
 * chat's own chat_metadata — content that travels with the chat file itself,
 * not its (renameable) filename, and survives /renamechat plus export and
 * re-import for the same reason ST's own native chat-lock feature does.
 */
export async function ensureChatBindingId() {
    const c = ctx();
    if (!c?.chatMetadata) return null;
    if (c.chatMetadata[CHAT_BINDING_KEY]) return c.chatMetadata[CHAT_BINDING_KEY];
    const uuid = crypto.randomUUID();
    c.chatMetadata[CHAT_BINDING_KEY] = uuid;
    try {
        await c.saveMetadata?.();
    } catch (e) {
        console.warn('[PersonaLibrary] could not save chat binding id', e);
    }
    return uuid;
}

/** Check for Legacy Filename format or custom chat name to determine chat labels **/
/** Annoying compromise - since ST doesn't seem to guarantee display name **/
/** In the edge case where the chat begins with a name but we can't get it, we may get doubled Char names **/

function prependAvatar(filename, name) {
    //if name is the character.name and we already start with it, we don't need to add anything. Otherwise we do
    return !filename.startsWith(name)
}

/** Best-effort human-readable label for the current chat, display only — never used for matching. */
export function getCurrentChatLabel() {
    function stripExt(filename) {
        if (typeof filename !== "string" || filename.length === 0) { return null; }
        const i = filename.lastIndexOf(".");
        return i >= 0 ? filename.slice(0, i) : filename;
    }

    const c = ctx();
    const charName = (c?.characters?.[c?.characterId]?.name ?? stripExt(c?.characters?.[c?.characterId]?.avatar)) || "Unknown Avatar";
    const chatId = c?.getCurrentChatId();
    return chatId ? `Chat: ` + (prependAvatar(chatId, charName)?`${charName} - `:'') + `${chatId}` : `Unnamed chat with ${charName}`;
}

function activeVariantContext() {
    const info = getCurrentCharacterInfo();
    return {
        characterBindingId: info?.bindingId ?? null,
        chatBindingId: getChatBindingId(),
        characterDescription: info?.description ?? '',
    };
}

// --- PME-style runtime patch state -----------------------------------
// Mirrors PME's src/injector.js patchState exactly: `original` is always a
// LIVE snapshot of d.description taken at the moment of the swap — never a
// separately-cached value (that was the bug in the previous "fallback-fix"
// build: it sourced restore from the Sections cache, which can silently
// drift out of sync with the real, live persona description).
// Only one swap is tracked at a time, same as PME.
let patchState = { active: false, id: null, original: null, originalSingular: null, restoreTimer: null, appliedAt: 0 };
let generationStartCount = 0;
let hookInstalled = false; // module-level idempotency guard — see registerVariantGenerationHook

// SillyTavern fires BOTH the GENERATION_AFTER_COMMANDS event AND every
// registered generate_interceptor for the SAME real generation, moments
// apart, well before any end event. That is expected, confirmed behavior
// (not a race) — so a re-entrant applyVariantPatch call arriving within
// this window is almost certainly the SAME generation's second trigger,
// not a genuinely stale leftover from an earlier, already-ended
// generation. 5s is generous relative to the sub-second gap actually
// observed between the two triggers, while staying far shorter than any
// realistic gap between two truly separate generations.
const SAME_GENERATION_WINDOW_MS = 5_000;

// Safety net, same idea as PME: force-restore even if end events never fire
// (crash, dropped connection, extension conflict swallowing the event,
// etc.). This is a LAST-RESORT fallback, not a normal completion path — it
// must stay comfortably longer than any real generation takes. 30s was too
// short for slower backends (streamed replies regularly run 60-100s+),
// which made it fire routinely instead of only on genuine failures. 10
// minutes is long enough to essentially never fire during a normal, if
// slow, generation, while still recovering from a truly hung/crashed one.
// The only user-visible cost of a long value here: if a swap genuinely gets
// stuck (failure + no further generation triggered), the persona's stored
// description sits in the swapped/composed state until either (a) another
// generation starts, which self-heals it immediately regardless of this
// timer, or (b) this timer eventually fires. It's only actually exposed if
// someone opens the persona editor and looks during that specific window.
const SAFETY_NET_MS = 10 * 60 * 1000;

function armSafetyTimer(callId) {
    if (patchState.restoreTimer) clearTimeout(patchState.restoreTimer);
    patchState.restoreTimer = setTimeout(() => {
        console.warn(`[PersonaLibrary] (#${callId}) safety-net timer fired — end event never arrived within ${SAFETY_NET_MS / 1000}s, forcing restore`);
        restorePatch('safety-net-timer');
    }, SAFETY_NET_MS);
}

function restorePatch(reason) {
    if (!patchState.active) {
        console.log(`[PersonaLibrary] restorePatch(${reason}): nothing active, no-op`);
        return;
    }
    const { id, original, originalSingular } = patchState;
    try {
        const pu = powerUser();
        const d = pu.persona_descriptions?.[id];
        if (!d) {
            console.warn('[PersonaLibrary] restore skipped: no persona_descriptions entry for', id, '— will retry on next start/end event');
            return; // leave patchState.active=true so a later call retries
        }
        d.description = original;
        // THE FIELD THAT ACTUALLY MATTERS: power_user.persona_description
        // (singular) is what SillyTavern reads when building the real
        // prompt — confirmed by capturing the raw backend payload, which
        // showed only this field's contents, never the composed variant
        // text, even though persona_descriptions[id].description (plural,
        // the storage dictionary) was being correctly patched the whole
        // time. Restore this one too, unconditionally — it's only ever
        // touched while this persona is the active one (see
        // applyVariantPatch), so restoring it here is always correct.
        if (typeof originalSingular === 'string') {
            pu.persona_description = originalSingular;
        }
        if (patchState.restoreTimer) { clearTimeout(patchState.restoreTimer); }
        patchState = { active: false, id: null, original: null, originalSingular: null, restoreTimer: null, appliedAt: 0 };
        console.log(`[PersonaLibrary] END EVENT RECEIVED (${reason}) — restored persona description for`, id);
        if (getActiveId() === id) refreshNativePersonaUI();
    } catch (e) {
        console.warn('[PersonaLibrary] could not restore persona description; will retry', e);
        // Do NOT clear patchState here — keep the swap tracked so the next
        // start/end event (or the safety-net timer) tries again.
    }
}

function applyVariantPatch(reason) {
    generationStartCount += 1;
    const callId = generationStartCount;
    try {
        if (patchState.active) {
            const age = Date.now() - patchState.appliedAt;
            if (age < SAME_GENERATION_WINDOW_MS) {
                // ST fires GENERATION_AFTER_COMMANDS and generate_interceptor
                // for the SAME generation, moments apart — this is that
                // expected second trigger, not a missed restore. The patch
                // already applied by the first trigger is already correct;
                // leave it (and its restore timer) exactly as-is instead of
                // tearing it down and reapplying.
                console.log(`[PersonaLibrary] (#${callId}, ${reason}) redundant trigger ${age}ms after the first — same generation, already patched for`, patchState.id, '— no-op');
                return;
            }
            // Otherwise this really does look like a leftover from an
            // earlier, separate generation whose end event never arrived —
            // put it back before composing again so we don't build on top
            // of an already-injected description.
            console.warn(`[PersonaLibrary] (#${callId}, ${reason}) a swap has been active for ${age}ms — treating as a genuinely stale leftover from an earlier generation, restoring it before composing again.`);
            restorePatch('pre-empted-by-new-start');
        }

        const id = getActiveId();
        if (!id) return;
        const pu = powerUser();
        const d = pu.persona_descriptions?.[id];
        if (!d) return;
        const variants = getPersonaVariants(id);
        if (!variants.nodes.length) return; // nothing configured, don't touch anything

        // LIVE snapshot — exactly what PME does. This is the actual,
        // currently-saved description, whatever wrote it last (native ST
        // panel, this extension's Sections editor, an import, etc.) — never
        // a separately-cached copy that could have drifted stale.
        const baseline = String(d.description ?? '');
        const composed = composeVariants(baseline, variants, activeVariantContext());

        console.log(`[PersonaLibrary] (#${callId}, ${reason}) applyVariantPatch for`, id,
            '\n  live baseline preview:', JSON.stringify(baseline.slice(0, 120)),
            '\n  composed preview:', JSON.stringify(composed.slice(0, 120)));

        if (composed === baseline) {
            console.log(`[PersonaLibrary] (#${callId}) nothing to do — no variants currently match`);
            return;
        }

        // applyVariantPatch always operates on getActiveId() above, so `id`
        // here is ALWAYS the currently-active persona — meaning
        // power_user.persona_description (singular) is always the relevant
        // field to patch alongside the dictionary entry, never a mismatch.
        const originalSingular = String(pu.persona_description ?? '');
        patchState = { active: true, id, original: baseline, originalSingular, restoreTimer: null, appliedAt: Date.now() };
        d.description = composed;
        pu.persona_description = composed; // ← the field ST actually reads at generation time
        if (getActiveId() === id) refreshNativePersonaUI();
        console.log(`[PersonaLibrary] (#${callId}) patch APPLIED for`, id, '(both persona_descriptions[id].description and persona_description)');

        // Safety net, same idea as PME: force-restore even if end events
        // never fire (crash, dropped connection, extension conflict
        // swallowing the event, etc.). Flat 10-minute deadline — see
        // SAFETY_NET_MS comment above for the reasoning.
        armSafetyTimer(callId);
    } catch (e) {
        console.warn(`[PersonaLibrary] (#${callId}, ${reason}) variant injection failed; leaving the stored description untouched`, e);
        patchState = { active: false, id: null, original: null, originalSingular: null, restoreTimer: null, appliedAt: 0 };
    }
}

/**
 * Wires the temporary-swap-and-restore behavior into ST's own generation
 * lifecycle. Call once at boot; returns an unregister function.
 *
 * Heavily instrumented on purpose: this logs the resolved event NAMES at
 * registration time, whether eventSource.on() actually accepted each
 * listener, and fires a log line inside every callback so you can see in
 * the console whether events are being delivered at all before assuming
 * anything about pendingRestore/patchState logic.
 */
export function registerVariantGenerationHook() {
    // Idempotency guard: index.js's start()/boot() can legitimately call
    // this twice under a race (safeBoot() is invoked directly AND again on
    // APP_READY — if APP_READY fires while the first boot() is still stuck
    // in its up-to-30s mount-retry loop, both calls can reach index.js's
    // own `if (!unregisterVariantHook)` check before either has set it).
    // Guarding HERE, at the actual listener-registration site, closes that
    // race regardless of index.js's timing — this is the same pattern PME
    // uses (`hooksInstalled`) and for the same reason: duplicate listeners
    // would mean duplicate apply/restore cycles per generation.
    if (hookInstalled) {
        console.log('[PersonaLibrary] registerVariantGenerationHook called again — already installed, skipping (this is expected if boot() ran more than once)');
        return () => {};
    }

    console.log('[PersonaLibrary] Variant hook registering');

    const c = ctx();
    if (!c) {
        console.warn('[PersonaLibrary] registerVariantGenerationHook: getContext() returned null/undefined — cannot register anything');
        return () => {};
    }

    const es = c.eventSource;
    if (!es?.on) {
        console.warn('[PersonaLibrary] registerVariantGenerationHook: context.eventSource.on is not a function — cannot register anything', { eventSource: es });
        return () => {};
    }

    // Try BOTH property spellings and log which one actually resolved,
    // rather than silently falling through to {} if neither exists.
    const typesSrc = c.eventTypes ?? c.event_types;
    if (!typesSrc) {
        console.warn('[PersonaLibrary] registerVariantGenerationHook: neither context.eventTypes nor context.event_types exists — event name lookup will fail for everything');
    }
    const types = typesSrc ?? {};

    const GENERATION_STARTED = types.GENERATION_STARTED;
    const GENERATION_AFTER_COMMANDS = types.GENERATION_AFTER_COMMANDS;
    const GENERATION_ENDED = types.GENERATION_ENDED;
    const GENERATION_STOPPED = types.GENERATION_STOPPED;

    console.log('[PersonaLibrary] GENERATION_STARTED =', GENERATION_STARTED);
    console.log('[PersonaLibrary] GENERATION_AFTER_COMMANDS =', GENERATION_AFTER_COMMANDS);
    console.log('[PersonaLibrary] GENERATION_ENDED =', GENERATION_ENDED);
    console.log('[PersonaLibrary] GENERATION_STOPPED =', GENERATION_STOPPED);

    // Prefer GENERATION_AFTER_COMMANDS if this ST build has it (PME uses
    // this specifically because persona text gets read for prompt-building
    // before GENERATION_STARTED-triggered interceptors run in some builds).
    // Fall back to GENERATION_STARTED if AFTER_COMMANDS isn't available.
    const startEvents = [GENERATION_AFTER_COMMANDS ?? GENERATION_STARTED].filter(Boolean);
    const endEvents = [GENERATION_ENDED, GENERATION_STOPPED].filter(Boolean);

    if (!startEvents.length) {
        console.warn('[PersonaLibrary] no usable start event name resolved — the patch will NEVER be applied. Check the GENERATION_* logs above.');
    }
    if (!endEvents.length) {
        console.warn('[PersonaLibrary] no usable end event name resolved — the patch will NEVER be restored automatically (only the 10-minute safety-net timer will save you). Check the GENERATION_* logs above.');
    }

    const onStart = (...args) => {
        console.log('[PersonaLibrary] START EVENT RECEIVED', args?.[2] === true ? '(dryRun=true, skipping)' : '');
        if (args?.[2] === true) return; // dryRun / quiet generation — don't touch the persona
        applyVariantPatch('generation-start-event');
    };
    const onEnd = (reason) => () => {
        console.log('[PersonaLibrary] END EVENT RECEIVED', `(${reason})`);
        restorePatch(reason);
    };

    for (const n of startEvents) {
        try {
            es.on(n, onStart);
            console.log('[PersonaLibrary] START listener registered for event:', n);
        } catch (e) {
            console.warn('[PersonaLibrary] FAILED to register START listener for event:', n, e);
        }
    }
    for (const n of endEvents) {
        try {
            es.on(n, onEnd(n));
            console.log('[PersonaLibrary] END listener registered for event:', n);
        } catch (e) {
            console.warn('[PersonaLibrary] FAILED to register END listener for event:', n, e);
        }
    }

    hookInstalled = true;

    // Safety-net path, same idea as PME's generate_interceptor global hook.
    // ST calls this by name (see manifest.json "generate_interceptor") on
    // every generation regardless of whether the eventSource listeners
    // above ever fire — this is what to add if START/END EVENT RECEIVED
    // never show up in the console at all.
    globalThis.personaLibraryGenerateInterceptor = async () => {
        console.log('[PersonaLibrary] generate_interceptor safety-net fired');
        applyVariantPatch('generate_interceptor');
    };
    console.log('[PersonaLibrary] generate_interceptor safety-net registered as globalThis.personaLibraryGenerateInterceptor (requires manifest.json "generate_interceptor" field to actually be called by ST)');

    return () => {
        for (const n of startEvents) es.removeListener?.(n, onStart);
        // NOTE: onEnd(n) above creates a new closure per call, so this
        // won't actually remove the exact listener instance. Left as a
        // known limitation — unregistering only matters on extension
        // disable/reload, which is rare enough not to block on right now.
        hookInstalled = false;
        console.log('[PersonaLibrary] Variant hook unregister requested');
    };
}

/**
 * Keeps each persona's date_last_used honest for the "Recently used" sort.
 * setActive() below already stamps it, but personas also change through
 * chat/character/default locks, the native panel and the Quick Switcher —
 * none of which would otherwise leave a trace, so "the one used before the
 * active one" would be wrong. Call once at boot; returns an unregister fn.
 */
let usageHandler = null;
export function registerPersonaUsageTracking() {
    if (usageHandler) return () => {};
    const c = ctx();
    const es = c?.eventSource;
    const types = c?.eventTypes ?? c?.event_types ?? {};
    if (!es?.on || !types.PERSONA_CHANGED) return () => {};
    usageHandler = () => {
        try {
            const id = getActiveId();
            const d = powerUser().persona_descriptions?.[id];
            if (!d) return;
            const now = Date.now();
            if (now - (d.date_last_used ?? 0) < 1000) return; // setActive() just stamped it
            d.date_last_used = now;
            ctx()?.saveSettingsDebounced?.();
        } catch (e) { console.warn('[PersonaLibrary] could not record persona usage', e); }
    };
    es.on(types.PERSONA_CHANGED, usageHandler);
    return () => {
        try { es.removeListener?.(types.PERSONA_CHANGED, usageHandler); } catch { /* ignore */ }
        usageHandler = null;
    };
}

export function getPersonas() {
    const pu = powerUser();
    const personas = pu.personas ?? {};
    const descs = pu.persona_descriptions ?? {};
    const store = sectionsStore();
    const modified = modifiedStore();
    const incs = incStore();
    return Object.entries(personas).map(([id, name], index) => {
        const d = descs[id] ?? {};
        const sec = store[id];
        return {
            id,
            name: typeof name === 'string' ? name : (name?.name ?? id),
            image: avatarUrl(id),
            // Prefer the clean "core" text for previews if we have one, so
            // section markup ([Outfit: ...] etc.) doesn't clutter the grid.
            description: sec?.core ?? d.description ?? '',
            // The text the persona really injects (core + enabled Sections;
            // Variants are generation-time only). Token counts use this, not
            // the core-only preview text above.
            tokenText: sec ? composeDescription(sec.core ?? '', sec.sections ?? []) : (d.description ?? ''),
            position: d.position,
            depth: d.depth ?? 2,
            role: d.role ?? 0,
            lorebook: d.lorebook ?? '',
            connections: Array.isArray(d.connections)
                ? d.connections.map((x) => (typeof x === 'string' ? x : x?.name ?? x?.id ?? '')).filter(Boolean)
                : [],
            created: d.date_added ?? index,
            lastUsed: d.date_last_used ?? d.date_added ?? index,
            modified: modified[id] ?? d.date_added ?? index,
            // Incarnations (see the section above duplicatePersona). Only the
            // LIVE incarnation is ever a persona entry; these just let the
            // gallery / Quick Switcher show a badge and name the original.
            incarnationCount: incs[id]?.slots?.length ?? 1,
            incarnationKey: incs[id]?.activeKey ?? null,
            incarnationOriginalName: incs[id] ? (getPersonaIncarnations(id)?.list?.find((x) => x.isOriginal)?.name ?? null) : null,
        };
    });
}

export function getActiveId() {
    return activeUserAvatar ?? null;
}

export function getSettings() {
    const c = ctx();
    const stored = c?.extensionSettings?.[SETTINGS_KEY] ?? {};
    return { ...DEFAULTS, ...stored };
}

export function saveSettings(patch) {
    const c = ctx();
    if (!c?.extensionSettings) return;
    c.extensionSettings[SETTINGS_KEY] = { ...getSettings(), ...patch };
    c.saveSettingsDebounced?.();
}

export function subscribe(cb) {
    const c = ctx();
    const es = c?.eventSource;
    const types = c?.eventTypes ?? c?.event_types ?? {};
    if (!es?.on) return () => {};
    const names = [types.SETTINGS_UPDATED, types.SETTINGS_LOADED_AFTER, types.APP_READY, types.CHAT_CHANGED, types.PERSONA_CHANGED, 'persona_updated']
        .filter(Boolean);
    for (const n of names) es.on(n, cb);
    return () => { for (const n of names) es.removeListener?.(n, cb); };
}

/*
 * A chat-lock indicator + one-click unlock (reading/clearing ST's native
 * chat_metadata.persona) was built and shipped briefly in this version's
 * development, but was rolled back before release: in practice it reported
 * "Unlocked" without actually changing anything observable — the lock/
 * unlock semantics evidently don't work the way assumed here, and rather
 * than keep guessing at SillyTavern's actual internals through trial and
 * error, this was pulled entirely. Chat-lock is left to SillyTavern's own
 * native Persona Management panel ("Open native Persona menu") for now.
 * If this is revisited, verify the actual read/write behavior directly
 * against a live chat before building UI on top of it again.
 */

/**
 * Best-effort token count for a piece of text, using whatever tokenizer the
 * user actually has configured (via SillyTavern's own getTokenCountAsync)
 * so the number matches what they'd really be spending. Falls back to a
 * rough chars/4 estimate if that's unavailable for any reason — still
 * useful as a ballpark, just labelled "~" either way since it's an
 * estimate, not the exact count that'll appear in an actual generation
 * (which also includes the wrapper template, joiners, and everything else
 * around it).
 */
export async function getTokenCount(text) {
    const t = text ?? '';
    if (!t.trim()) return 0;
    try {
        const c = ctx();
        if (typeof c?.getTokenCountAsync === 'function') {
            return await c.getTokenCountAsync(t);
        }
    } catch (e) {
        console.warn('[PersonaLibrary] getTokenCountAsync failed, falling back to an estimate', e);
    }
    return Math.ceil(t.length / 4);
}

export async function setActive(id) {
    const pu = powerUser();
    // The real native switch function: reloads avatars, updates UI state,
    // selects the persona, re-triggers first message if needed, saves, and
    // emits PERSONA_CHANGED — same path the native click handler uses.
    await stSetUserAvatar(id, { toastPersonaNameChange: true });
    if (pu.persona_descriptions?.[id]) pu.persona_descriptions[id].date_last_used = Date.now();
    ctx()?.saveSettingsDebounced?.();
    notifyPersonaUpdated(id);
}

export async function updatePersona(id, patch) {
    const c = ctx();
    const pu = powerUser();
    if (!pu.personas) throw new Error('Persona storage unavailable');
    const renamed = patch.name && patch.name !== pu.personas[id];
    if (patch.name) pu.personas[id] = patch.name;
    // The live name IS the active incarnation's name — keep its slot label in step.
    if (patch.name) {
        const incRec = incStore()[id];
        const liveSlot = incRec?.slots?.find((x) => x.key === incRec.activeKey);
        if (liveSlot) liveSlot.name = patch.name;
    }
    pu.persona_descriptions = pu.persona_descriptions ?? {};
    const d = pu.persona_descriptions[id] ?? { description: '', position: 0, depth: 2, role: 0, lorebook: '' };
    if (patch.description !== undefined) d.description = patch.description;
    if (patch.position !== undefined) d.position = patch.position;
    if (patch.depth !== undefined && !Number.isNaN(patch.depth)) d.depth = patch.depth;
    if (patch.role !== undefined && !Number.isNaN(patch.role)) d.role = patch.role;
    pu.persona_descriptions[id] = d;
    if (getActiveId() === id) {
        // Same fix as savePersonaSections() above, same reason: this is a
        // second, separate call site that can write a persona's description
        // (position/depth/role edits in the Edit tab go through here too),
        // and it had the identical gap — writing the storage entry but never
        // the singular field ST's prompt builder and native textarea
        // actually read from.
        if (patch.description !== undefined) pu.persona_description = d.description;
        refreshNativePersonaUI();
    }
    // The chat display name (message headers, the input box's name tag,
    // already-rendered messages) is driven by a separate global, `name1`,
    // NOT by power_user.personas — setUserName() is the actual function
    // that propagates a rename to it. Renaming without calling this is
    // exactly why the chat kept showing the old name until a full reload.
    console.log('[PersonaLibrary] rename check', { id, patchName: patch.name, renamed, activeId: getActiveId(), match: getActiveId() === id });
    if (renamed && getActiveId() === id) {
        console.log('[PersonaLibrary] calling setUserName ->', patch.name);
        try {
            setUserName(patch.name, { toastPersonaNameChange: false });
            console.log('[PersonaLibrary] setUserName returned OK, #your_name now shows:', document.getElementById('your_name')?.textContent);
        } catch (e) { console.warn('[PersonaLibrary] setUserName failed', e); }
    } else if (renamed) {
        console.log('[PersonaLibrary] renamed, but this is NOT the active persona — skipping setUserName by design');
    }
    touchModified(id);
    c?.saveSettingsDebounced?.();
    if (renamed) {
        try {
            c?.eventSource?.emit?.(c?.event_types?.PERSONA_RENAMED, { avatarId: id, newName: patch.name });
        } catch (e) { console.warn('[PersonaLibrary] could not emit PERSONA_RENAMED', e); }
    }
    notifyPersonaUpdated(id);
    refreshNativePersonaList(id);
}

export async function replaceAvatar(id, file) {
    const form = new FormData();
    form.append('avatar', file);
    form.append('overwrite_name', id); // must be a form field, not a query param
    const res = await fetch('/api/avatars/upload', {
        method: 'POST',
        headers: await headers(false),
        cache: 'no-cache',
        body: form,
    });
    if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
    // Every future avatarUrl(id) call — including the re-render that fires
    // right after this — will now include a fresh token automatically.
    avatarCacheBust[id] = Date.now();
    portraitClean.delete(id); // the live portrait no longer matches any stored incarnation copy
    touchModified(id);
    ctx()?.saveSettingsDebounced?.();
    notifyPersonaUpdated(id);
    refreshNativePersonaList(id);
}


/*
 * Persona Image Gallery.
 *
 * Safety model (this is what avoids duplicate / deleted-persona bugs):
 *  - Gallery images are stored in SillyTavern's user IMAGES folder
 *    (user/images/<folder>/…), the same place character galleries live —
 *    NEVER in "User Avatars". The native persona list is built from that
 *    folder, so nothing here can ever appear as an extra/ghost persona.
 *  - The persona's own avatar file (its id) is never renamed, moved or
 *    deleted by any gallery operation. "Swapping" copies a gallery image
 *    OVER that same file via replaceAvatar() (overwrite by name).
 *  - Every gallery entry is its own independent copy, so overwriting the
 *    avatar can't lose an image, and deleting a gallery entry can't touch
 *    the avatar.
 *  - Only paths returned by the server's own upload are ever recorded, and
 *    only paths recorded here are ever deleted. We never list-and-sync a
 *    folder, so we can't "discover" (or delete) files we didn't create.
 *  - All mutating operations for a persona run one at a time through a
 *    queue, so rapid clicks can't double-seed, double-upload or interleave
 *    with a half-finished swap.
 *
 * Record shape (extensionSettings[GALLERY_KEY][personaId]):
 *   { folder, currentKey: string|null, images: [{ key, path, name }] }
 */
const GALLERY_FORMATS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'avif'];
const galleryQueues = {};

function galleryStore() {
    const c = ctx();
    if (!c?.extensionSettings) return {};
    c.extensionSettings[GALLERY_KEY] = c.extensionSettings[GALLERY_KEY] ?? {};
    return c.extensionSettings[GALLERY_KEY];
}

function galleryEnqueue(id, fn) {
    const prev = galleryQueues[id] ?? Promise.resolve();
    const next = prev.catch(() => {}).then(fn);
    galleryQueues[id] = next;
    const clear = () => { if (galleryQueues[id] === next) delete galleryQueues[id]; };
    next.then(clear, clear);
    return next;
}

function safeBase(id) {
    return String(id).replace(/\.[^.]+$/, '').replace(/[^\w.-]/g, '_').replace(/^\.+|\.+$/g, '').slice(0, 80) || 'persona';
}

function galleryFolderFor(id, suffix = '') {
    return `pl-gallery_${safeBase(id)}${suffix}`;
}

function galleryUrl(path) {
    return '/' + String(path).replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
}

function galleryUid() {
    return globalThis.crypto?.randomUUID?.() ?? `g-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Normalized per-image bindings: { characters: [{uuid,label}], chats: [{uuid,label}] }. */
function normImageBindings(b) {
    const refs = (arr) => (Array.isArray(arr) ? arr.filter((r) => r?.uuid).map((r) => ({ uuid: String(r.uuid), label: String(r.label ?? '') })) : []);
    return { characters: refs(b?.characters), chats: refs(b?.chats) };
}

function viewOfRecord(rec) {
    if (!rec) return null;
    return {
        currentKey: rec.currentKey ?? null,
        defaultKey: rec.defaultKey ?? null,
        images: (rec.images ?? []).map((im) => ({
            key: im.key, name: im.name, path: im.path, url: galleryUrl(im.path),
            bindings: normImageBindings(im.bindings),
        })),
    };
}

function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
        r.onerror = () => reject(new Error('Could not read the image'));
        r.readAsDataURL(blob);
    });
}

function extFromBlob(blob, name = '') {
    const fromType = (blob.type || '').split('/')[1]?.split('+')[0]?.toLowerCase();
    const fromName = (name.match(/\.([a-z0-9]+)$/i)?.[1] ?? '').toLowerCase();
    const ext = [fromType, fromName].find((e) => e && GALLERY_FORMATS.includes(e));
    return ext === 'jpeg' ? 'jpg' : ext ?? null;
}

async function toPngBlob(blob) {
    const bmp = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = bmp.width; canvas.height = bmp.height;
    canvas.getContext('2d').drawImage(bmp, 0, 0);
    return await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not convert the image'))), 'image/png'));
}

/** Uploads one image blob into a persona gallery folder; returns the server path. */
async function galleryUploadBlob(folder, blob, displayName) {
    let out = blob;
    let ext = extFromBlob(blob, displayName);
    if (!ext) { out = await toPngBlob(blob); ext = 'png'; }
    const res = await fetch('/api/images/upload', {
        method: 'POST',
        headers: await headers(true),
        cache: 'no-cache',
        body: JSON.stringify({
            image: await blobToBase64(out),
            format: ext,
            filename: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            ch_name: folder,
        }),
    });
    if (!res.ok) throw new Error(`Gallery upload failed: ${res.status}`);
    const path = (await res.json())?.path;
    if (!path) throw new Error('Gallery upload returned no path');
    return path;
}

async function galleryDeletePath(path) {
    try {
        const res = await fetch('/api/images/delete', {
            method: 'POST',
            headers: await headers(true),
            body: JSON.stringify({ path }),
        });
        return res.ok || res.status === 404; // already gone is fine
    } catch { return false; }
}

async function fetchAvatarBlob(id) {
    const res = await fetch(`/User Avatars/${encodeURIComponent(id)}`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`Could not read the current portrait: ${res.status}`);
    return await res.blob();
}

/** Synchronous, read-only snapshot for rendering. null = no gallery yet. */
export function getPersonaGalleryImages(id) {
    return viewOfRecord(galleryStore()[id]);
}

/** Creates the gallery (seeded with the CURRENT portrait) if it doesn't exist. Runs inside the queue. */
async function ensureGalleryInner(id) {
    const store = galleryStore();
    if (store[id]) return store[id];
    // A non-original incarnation gets its own folder so its files never
    // share a directory with the original's (paths are still the only thing
    // ever deleted, this is purely tidiness).
    const incRec = incStore()[id];
    const folder = galleryFolderFor(id, incRec && incRec.activeKey !== MAIN_INC ? `_${incRec.activeKey}` : '');
    const blob = await fetchAvatarBlob(id);
    const path = await galleryUploadBlob(folder, blob, id);
    const key = galleryUid();
    // Re-check: nothing else can have created it (we're in the queue), but be strict.
    if (store[id]) return store[id];
    store[id] = { folder, currentKey: key, baseKey: key, images: [{ key, path, name: 'Original portrait' }] };
    ctx()?.saveSettingsDebounced?.();
    return store[id];
}

export function ensurePersonaGallery(id) {
    return galleryEnqueue(id, async () => viewOfRecord(await ensureGalleryInner(id)));
}

export function addPersonaGalleryImages(id, files, { markLastCurrent = false } = {}) {
    return galleryEnqueue(id, async () => {
        const list = Array.from(files ?? []).filter((f) => f && (f.type || '').startsWith('image/'));
        if (!list.length) throw new Error('No image files selected');
        const rec = await ensureGalleryInner(id);
        let added = 0;
        let firstError = null;
        for (const file of list) {
            try {
                const path = await galleryUploadBlob(rec.folder, file, file.name);
                rec.images.push({ key: galleryUid(), path, name: file.name.replace(/\.[^.]+$/, '') || 'Image' });
                added++;
            } catch (e) {
                console.error('[PersonaLibrary] gallery upload failed', e);
                firstError = firstError ?? e;
            }
        }
        // Used when the file just became the portrait through another path
        // (Change portrait): record it as current WITHOUT writing the avatar again.
        if (markLastCurrent && added) { rec.currentKey = rec.images[rec.images.length - 1].key; rec.baseKey = rec.currentKey; delete rec.boundApplied; }
        ctx()?.saveSettingsDebounced?.();
        if (!added && firstError) throw firstError;
        return { added, failed: list.length - added, gallery: viewOfRecord(rec) };
    });
}

/** Copy a gallery image over the persona's avatar and mark it current. */
async function applyGalleryImage(id, rec, entry, { setBase = true, bound = false } = {}) {
    const res = await fetch(galleryUrl(entry.path), { cache: 'no-cache' });
    if (!res.ok) throw new Error('That gallery image file is missing on the server.');
    const blob = await res.blob();
    const file = new File([blob], id, { type: blob.type || 'image/png' });
    // Mark current BEFORE the avatar write: replaceAvatar() notifies the UI,
    // which re-renders immediately and reads this record. Roll back on failure.
    const prev = { cur: rec.currentKey, base: rec.baseKey, bound: rec.boundApplied };
    rec.currentKey = entry.key;
    // setBase: a deliberate pick by the user becomes the persona's "base"
    // portrait. A portrait applied automatically by an image binding (or the
    // fallback after one) never touches it, so bindings can't overwrite what
    // the persona looks like everywhere else.
    if (setBase) rec.baseKey = entry.key;
    if (bound) rec.boundApplied = true; else delete rec.boundApplied;
    try {
        await replaceAvatar(id, file);
    } catch (e) {
        rec.currentKey = prev.cur;
        if (prev.base === undefined) delete rec.baseKey; else rec.baseKey = prev.base;
        if (prev.bound) rec.boundApplied = true; else delete rec.boundApplied;
        throw e;
    }
    ctx()?.saveSettingsDebounced?.();
}

export function setPersonaGalleryCurrent(id, key) {
    return galleryEnqueue(id, async () => {
        const rec = galleryStore()[id];
        const entry = rec?.images.find((im) => im.key === key);
        if (!entry) throw new Error('Gallery image not found');
        if (rec.currentKey === key) { rec.baseKey = key; delete rec.boundApplied; ctx()?.saveSettingsDebounced?.(); return viewOfRecord(rec); }
        await applyGalleryImage(id, rec, entry);
        return viewOfRecord(rec);
    });
}

/** delta = +1 / -1: move to the next / previous gallery image (wraps). */
export function stepPersonaGallery(id, delta) {
    return galleryEnqueue(id, async () => {
        const rec = await ensureGalleryInner(id);
        const n = rec.images.length;
        if (n < 2) return { gallery: viewOfRecord(rec), moved: false };
        const idx = rec.images.findIndex((im) => im.key === rec.currentKey);
        const nextIdx = idx < 0 ? (delta > 0 ? 0 : n - 1) : (idx + delta + n) % n;
        await applyGalleryImage(id, rec, rec.images[nextIdx]);
        return { gallery: viewOfRecord(rec), moved: true };
    });
}

/**
 * Removes ONE gallery entry (its own copy only). The persona's avatar file
 * is never touched — if the removed image was current, the portrait simply
 * stays as it is and no entry is marked current.
 */
export function removePersonaGalleryImage(id, key) {
    return galleryEnqueue(id, async () => {
        const rec = galleryStore()[id];
        const idx = rec?.images.findIndex((im) => im.key === key) ?? -1;
        if (idx < 0) return viewOfRecord(rec);
        const [entry] = rec.images.splice(idx, 1);
        if (rec.currentKey === key) rec.currentKey = null;
        if (rec.baseKey === key) delete rec.baseKey;
        ctx()?.saveSettingsDebounced?.();
        await galleryDeletePath(entry.path);
        return viewOfRecord(rec);
    });
}

/**
 * Reorders a persona's gallery to match `orderedKeys` (the « » stepping
 * order follows it). Keys that are unknown are ignored; entries missing from
 * the list keep their relative order at the end, so a stale call from a
 * slightly out-of-date view can never drop an image.
 */
export function reorderPersonaGalleryImages(id, orderedKeys) {
    return galleryEnqueue(id, async () => {
        const rec = galleryStore()[id];
        if (!rec) return null;
        const byKey = new Map(rec.images.map((im) => [im.key, im]));
        const next = [];
        for (const k of orderedKeys ?? []) {
            const im = byKey.get(k);
            if (im) { next.push(im); byKey.delete(k); }
        }
        for (const im of rec.images) if (byKey.has(im.key)) next.push(im);
        rec.images = next;
        ctx()?.saveSettingsDebounced?.();
        return viewOfRecord(rec);
    });
}

/** Deletes a persona's whole gallery (used when the persona itself is deleted). */
export function deletePersonaGallery(id) {
    return galleryEnqueue(id, async () => {
        const store = galleryStore();
        const rec = store[id];
        if (!rec) return;
        delete store[id];
        ctx()?.saveSettingsDebounced?.();
        for (const im of rec.images) await galleryDeletePath(im.path);
    });
}

/**
 * Copies (never shares) a gallery RECORD: every image is re-uploaded as an
 * independent file under `folder`, keys are re-minted, and per-image
 * bindings plus the default/current markers carry across by key mapping.
 * Used by Duplicate and by creation-time copying of an Incarnation.
 * Returns null when nothing could be copied.
 */
async function copyGalleryRecord(src, folder) {
    const images = [];
    let currentKey = null;
    let defaultKey = null;
    let baseKey = null;
    for (const im of src?.images ?? []) {
        try {
            const res = await fetch(galleryUrl(im.path), { cache: 'no-cache' });
            if (!res.ok) continue;
            const path = await galleryUploadBlob(folder, await res.blob(), im.name);
            const key = galleryUid();
            images.push({ key, path, name: im.name, ...(im.bindings ? { bindings: structuredClone(im.bindings) } : {}) });
            if (im.key === src.currentKey) currentKey = key;
            if (im.key === src.defaultKey) defaultKey = key;
            if (im.key === src.baseKey) baseKey = key;
        } catch (e) { console.warn('[PersonaLibrary] could not copy a gallery image', e); }
    }
    return images.length ? { folder, currentKey, defaultKey, ...(baseKey ? { baseKey } : {}), images } : null;
}

/** Copies (not shares) a gallery to a new persona id — used by Duplicate. */
async function copyPersonaGallery(fromId, toId) {
    return galleryEnqueue(fromId, async () => {
        const store = galleryStore();
        const src = store[fromId];
        if (!src || store[toId]) return;
        const copied = await copyGalleryRecord(src, galleryFolderFor(toId));
        if (copied) {
            store[toId] = copied;
            ctx()?.saveSettingsDebounced?.();
        }
    });
}

/*
 * Per-image bindings ("image bindings").
 *
 * Each gallery image can be bound to characters and/or chats; the gallery
 * record may also name one DEFAULT image. Whenever the chat or the active
 * persona changes, the active persona's portrait is switched to the image
 * that matches — chat binding first (most specific), then character binding,
 * then the default image (if one is set). If nothing matches and no default
 * is set the portrait is left exactly as it is, so a persona that never uses
 * bindings is never touched.
 *
 * The bindings live INSIDE the gallery record, so they belong to whichever
 * incarnation owns that gallery — each incarnation has its own, fully
 * independent set. Identity uses the same ids as Variants' bindings
 * (reliable id when stamped, else `avatar:<file>`; chat id from chat metadata).
 */
function resolveBoundImageKey(rec) {
    const imgs = rec?.images ?? [];
    if (!imgs.length) return null;
    const chatId = getChatBindingId();
    if (chatId) {
        const hit = imgs.find((im) => im.bindings?.chats?.some((r) => r.uuid === chatId));
        if (hit) return { key: hit.key, bound: true };
    }
    const info = getCurrentCharacterInfo();
    const charIds = new Set([info?.bindingId, info?.avatar ? `avatar:${info.avatar}` : null].filter(Boolean));
    if (charIds.size) {
        const hit = imgs.find((im) => im.bindings?.characters?.some((r) => charIds.has(r.uuid)));
        if (hit) return { key: hit.key, bound: true };
    }
    return resolveFallbackImageKey(rec);
}

/**
 * What the persona looks like when no binding applies (and everywhere outside
 * a bound chat/character): the image marked Default, else the portrait the
 * user last picked on purpose (baseKey). Bindings never change either.
 */
function resolveFallbackImageKey(rec) {
    const imgs = rec?.images ?? [];
    if (rec?.defaultKey && imgs.some((im) => im.key === rec.defaultKey)) return { key: rec.defaultKey, bound: false };
    if (rec?.baseKey && imgs.some((im) => im.key === rec.baseKey)) return { key: rec.baseKey, bound: false };
    return null;
}

/** Runs inside the gallery queue. Returns true if the portrait changed. */
async function applyBoundImageInner(id) {
    const rec = galleryStore()[id];
    if (!rec) return false;
    // Records from before baseKey existed: adopt the current portrait as the
    // base the first time we're about to override it.
    if (rec.baseKey === undefined && rec.currentKey && !rec.boundApplied) rec.baseKey = rec.currentKey;
    const res = resolveBoundImageKey(rec);
    if (!res || res.key === rec.currentKey) {
        if (res && (!!rec.boundApplied !== res.bound)) { if (res.bound) rec.boundApplied = true; else delete rec.boundApplied; }
        return false;
    }
    const entry = rec.images.find((im) => im.key === res.key);
    if (!entry) return false;
    await applyGalleryImage(id, rec, entry, { setBase: false, bound: res.bound });
    return true;
}

/** Puts an INACTIVE persona's portrait back to its default/base after a binding had changed it. */
async function restoreBaseImageInner(id) {
    const rec = galleryStore()[id];
    if (!rec?.boundApplied) return false;
    const res = resolveFallbackImageKey(rec);
    if (!res) { delete rec.boundApplied; return false; }
    if (res.key === rec.currentKey) { delete rec.boundApplied; return false; }
    const entry = rec.images.find((im) => im.key === res.key);
    if (!entry) return false;
    await applyGalleryImage(id, rec, entry, { setBase: false, bound: false });
    return true;
}

/** Applies the matching bound image for the ACTIVE persona, if any. Never throws. */
export function applyBoundImageForActivePersona() {
    const id = getActiveId();
    if (!id || !galleryStore()[id]) return Promise.resolve(false);
    return galleryEnqueue(id, () => applyBoundImageInner(id)).catch((e) => {
        console.warn('[PersonaLibrary] could not apply a bound image', e);
        return false;
    });
}

export function setPersonaImageBindings(id, key, bindings) {
    return galleryEnqueue(id, async () => {
        const rec = galleryStore()[id];
        const im = rec?.images.find((x) => x.key === key);
        if (!im) throw new Error('Gallery image not found');
        const b = normImageBindings(bindings);
        if (b.characters.length || b.chats.length) im.bindings = b; else delete im.bindings;
        ctx()?.saveSettingsDebounced?.();
        if (getActiveId() === id) { try { await applyBoundImageInner(id); } catch (e) { console.warn('[PersonaLibrary] bound image apply failed', e); } }
        return viewOfRecord(rec);
    });
}

/** key = null clears it. The default image is what shows when no binding matches. */
export function setPersonaDefaultImage(id, key) {
    return galleryEnqueue(id, async () => {
        const rec = galleryStore()[id];
        if (!rec) throw new Error('This persona has no gallery yet');
        if (key && !rec.images.some((x) => x.key === key)) throw new Error('Gallery image not found');
        if (key) rec.defaultKey = key; else delete rec.defaultKey;
        ctx()?.saveSettingsDebounced?.();
        if (getActiveId() === id) { try { await applyBoundImageInner(id); } catch (e) { console.warn('[PersonaLibrary] bound image apply failed', e); } }
        return viewOfRecord(rec);
    });
}

let imageBindingHandler = null;
let imageBindingTimer = null;
/** Call once at boot; re-applies bound images when the chat or persona changes. Returns an unregister fn. */
export function registerImageBindingHook() {
    if (imageBindingHandler) return () => {};
    const c = ctx();
    const es = c?.eventSource;
    const types = c?.eventTypes ?? c?.event_types ?? {};
    const names = [types.CHAT_CHANGED, types.PERSONA_CHANGED].filter(Boolean);
    if (!es?.on || !names.length) return () => {};
    imageBindingHandler = () => {
        // Debounced: a chat switch fires CHAT_CHANGED and then (via locks)
        // PERSONA_CHANGED within moments; settle on the final state once.
        clearTimeout(imageBindingTimer);
        imageBindingTimer = setTimeout(() => {
            applyBoundImageForActivePersona();
            // Personas that are no longer active must not stay stuck on an image that was only bound to a chat.
            const activeId = getActiveId();
            for (const [pid, rec] of Object.entries(galleryStore())) {
                if (pid !== activeId && rec?.boundApplied) {
                    galleryEnqueue(pid, () => restoreBaseImageInner(pid)).catch((e) => console.warn('[PersonaLibrary] could not restore portrait', e));
                }
            }
        }, 300);
    };
    for (const n of names) es.on(n, imageBindingHandler);
    imageBindingHandler();
    return () => {
        for (const n of names) { try { es.removeListener?.(n, imageBindingHandler); } catch { /* ignore */ } }
        clearTimeout(imageBindingTimer);
        imageBindingHandler = null;
    };
}

/*
 * Persona Incarnations.
 *
 * An incarnation is a COMPLETE, independent persona configuration living
 * inside one persona entry (Steve → Steve Z → Steve M). Design:
 *
 *  - The persona id never changes and no extra persona is ever created, so
 *    the Persona Library gallery, SillyTavern's native persona list and
 *    every other extension keep seeing exactly one entry.
 *  - The ACTIVE incarnation is simply the persona's ordinary, live data —
 *    name, description, injection settings, lorebook, native connections,
 *    Sections, Variants, image gallery and the portrait file. All existing
 *    code (generation hook, native panel, other extensions) keeps working
 *    unchanged because it only ever sees the live incarnation.
 *  - Every OTHER incarnation is parked as a snapshot of that same data in
 *    extensionSettings[INCARNATIONS_KEY][id], plus its own portrait copy.
 *  - Switching = park the live data into its slot, load the target's slot
 *    into the live fields. Nothing is shared, inherited or synchronized, so
 *    editing one can never change another.
 *
 * Record: { activeKey, slots: [{ key, name, snapshot: Snapshot|null, portrait: {path}|null }] }
 *   - slots[0] is always the original (key 'main'); it can't be deleted.
 *   - the ACTIVE slot's snapshot is null (the live data is the truth).
 *   - a persona with a single slot has no record at all.
 * Snapshot: { name, desc, sections, variants, gallery } — raw copies of the
 *   per-persona stores, `desc` being persona_descriptions[id] without its
 *   date fields (those belong to the persona, not an incarnation).
 *
 * Known limitation: SillyTavern's native character "connections" live on the
 * descriptor, so only the live incarnation's connections are in force. Parked
 * incarnations' connections are kept, and take effect once switched to.
 */
const portraitClean = new Map(); // id -> stored portrait path that currently equals the live avatar

function incStore() {
    const c = ctx();
    if (!c?.extensionSettings) return {};
    c.extensionSettings[INCARNATIONS_KEY] = c.extensionSettings[INCARNATIONS_KEY] ?? {};
    return c.extensionSettings[INCARNATIONS_KEY];
}

const incSlot = (rec, key) => rec?.slots?.find((x) => x.key === key) ?? null;
const incUid = () => `inc-${galleryUid().replace(/[^a-z0-9]/gi, '').slice(0, 8)}`;

function personaNameOf(id) {
    const n = powerUser().personas?.[id];
    return typeof n === 'string' ? n : (n?.name ?? id);
}

function guardNoGeneration(id) {
    if (patchState.active && patchState.id === id) {
        throw new Error('A message is generating right now — try again once it finishes.');
    }
}

export function getPersonaIncarnations(id) {
    const rec = incStore()[id];
    if (!rec || !Array.isArray(rec.slots) || rec.slots.length < 2) return null;
    return {
        activeKey: rec.activeKey,
        list: rec.slots.map((sl) => {
            const active = sl.key === rec.activeKey;
            return {
                key: sl.key,
                isOriginal: sl.key === MAIN_INC,
                active,
                tag: typeof sl.tag === 'string' ? sl.tag : '',
                name: active ? personaNameOf(id) : sl.name,
                imageCount: (active ? galleryStore()[id]?.images?.length : sl.snapshot?.gallery?.images?.length) ?? 0,
            };
        }),
    };
}

/** Deep copy of everything that makes up the live incarnation (not the portrait file). */
function captureLive(id) {
    const d = powerUser().persona_descriptions?.[id] ?? {};
    // eslint-disable-next-line no-unused-vars
    // Character/group connections (SillyTavern's native locks) are persona-level,
    // shared by all incarnations (see the memory section below), so they are
    // never part of an incarnation's own snapshot.
    // eslint-disable-next-line no-unused-vars
    const { date_added, date_last_used, connections, ...desc } = d;
    return structuredClone({
        name: personaNameOf(id),
        desc,
        sections: sectionsStore()[id] ?? null,
        variants: variantsStore()[id] ?? null,
        gallery: galleryStore()[id] ?? null,
    });
}

/** Synchronous: makes `snap` the persona's live data. No failure points. */
function writeLive(id, snap) {
    const pu = powerUser();
    const prevName = personaNameOf(id);
    const cur = pu.persona_descriptions?.[id] ?? {};
    pu.personas = pu.personas ?? {};
    pu.personas[id] = snap.name;
    pu.persona_descriptions = pu.persona_descriptions ?? {};
    // Keep the live connections across the swap. Snapshots made by older
    // versions still carry their own connections; fold those in so no lock
    // is lost (they simply become shared).
    const legacy = Array.isArray(snap.desc?.connections) ? snap.desc.connections : [];
    const connections = [...(Array.isArray(cur.connections) ? cur.connections : [])];
    for (const x of legacy) if (!connections.some((y) => y?.type === x?.type && y?.id === x?.id)) connections.push(structuredClone(x));
    const d = { ...structuredClone(snap.desc ?? {}), date_added: cur.date_added, date_last_used: cur.date_last_used, connections };
    pu.persona_descriptions[id] = d;
    const put = (store, v) => { if (v) store[id] = structuredClone(v); else delete store[id]; };
    put(sectionsStore(), snap.sections);
    put(variantsStore(), snap.variants);
    put(galleryStore(), snap.gallery);

    if (getActiveId() === id) {
        // Same fields SillyTavern's own selectCurrentPersona() fills on a
        // persona switch — these (not the dictionary entry) are what the
        // prompt builder and native panel actually read for the active persona.
        pu.persona_description = d.description ?? '';
        pu.persona_description_position = d.position ?? 0;
        pu.persona_description_depth = d.depth ?? 2;
        pu.persona_description_role = d.role ?? 0;
        pu.persona_description_lorebook = d.lorebook ?? '';
        refreshNativePersonaUI();
        if (prevName !== snap.name) {
            try { setUserName(snap.name, { toastPersonaNameChange: false }); } catch (e) { console.warn('[PersonaLibrary] setUserName failed', e); }
        }
    }
    touchModified(id);
    const c = ctx();
    c?.saveSettingsDebounced?.();
    if (prevName !== snap.name) {
        try { c?.eventSource?.emit?.(c?.event_types?.PERSONA_RENAMED, { avatarId: id, newName: snap.name }); } catch (e) { console.warn('[PersonaLibrary] could not emit PERSONA_RENAMED', e); }
    }
    notifyPersonaUpdated(id);
    refreshNativePersonaList(id);
}

/** Saves the live portrait into the slot (skipped when the stored copy is already current). */
async function storeSlotPortrait(id, slot) {
    if (slot.portrait?.path && portraitClean.get(id) === slot.portrait.path) return;
    const path = await galleryUploadBlob(`pl-inc_${safeBase(id)}`, await fetchAvatarBlob(id), id);
    const old = slot.portrait?.path;
    slot.portrait = { path };
    portraitClean.set(id, path);
    if (old) await galleryDeletePath(old);
}

/** Overwrites the live avatar file with the slot's stored portrait. */
async function loadSlotPortrait(id, slot) {
    if (!slot.portrait?.path) return;
    const res = await fetch(galleryUrl(slot.portrait.path), { cache: 'no-cache' });
    if (!res.ok) throw new Error('That incarnation\u2019s portrait file is missing on the server.');
    const blob = await res.blob();
    await replaceAvatar(id, new File([blob], id, { type: blob.type || 'image/png' }));
    portraitClean.set(id, slot.portrait.path);
}

async function deleteSlotFiles(slot, { keepGallery = false } = {}) {
    if (!keepGallery) for (const im of slot.snapshot?.gallery?.images ?? []) await galleryDeletePath(im.path);
    if (slot.portrait?.path) await galleryDeletePath(slot.portrait.path);
}

/** Runs inside the gallery queue. */
async function switchIncarnationInner(id, targetKey, { record = true } = {}) {
    guardNoGeneration(id);
    const rec = incStore()[id];
    if (!rec) throw new Error('This persona has no incarnations.');
    if (rec.activeKey === targetKey) return;
    const target = incSlot(rec, targetKey);
    const out = incSlot(rec, rec.activeKey);
    if (!target || !out) throw new Error('Incarnation not found.');
    if (!target.snapshot) throw new Error('That incarnation\u2019s data is missing.');

    // 1. Park the outgoing incarnation. Nothing live has changed yet, so a
    //    failure here leaves everything exactly as it was.
    const parked = captureLive(id);
    await storeSlotPortrait(id, out);
    out.snapshot = parked;
    // 2. Bring the target's portrait in — the only remaining step that can fail.
    try {
        await loadSlotPortrait(id, target);
    } catch (e) {
        out.snapshot = null;
        throw e;
    }
    // 3. Swap the data (synchronous, cannot fail halfway).
    writeLive(id, target.snapshot);
    target.snapshot = null;
    rec.activeKey = targetKey;
    ctx()?.saveSettingsDebounced?.();
    // A deliberate switch while this persona is locked here is what the lock should bring back next time.
    // The remembered incarnation is the one active when the lock was made; a manual swap never changes it.
    // The newly live incarnation may have image bindings for the open chat.
    if (getActiveId() === id) { try { await applyBoundImageInner(id); } catch (e) { console.warn('[PersonaLibrary] bound image apply failed', e); } }
}

/*
 * Locks and incarnations.
 *
 * SillyTavern's locks only name a PERSONA: a chat lock is chat_metadata.persona,
 * and a character/group lock is an entry {type:'character'|'group', id} in the
 * persona's `connections`. They know nothing of incarnations, so on their own
 * they can't bring the right one back. So, only while a persona is actually
 * locked in the open chat (or to the open character/group), we remember which
 * incarnation was live there and restore it when you come back. Unlocked use
 * is never touched. Chat lock wins over character lock, as in SillyTavern.
 *
 *   extensionSettings[MEMORY_KEY] = { chat: { chatId: {personaId: key} },
 *                                     character: { 'char:avatar'|'group:id': {personaId: key} } }
 */
const MEMORY_KEY = 'personaLibraryIncarnationMemory';

function memoryStore() {
    const c = ctx();
    if (!c?.extensionSettings) return { chat: {}, character: {} };
    const cur = c.extensionSettings[MEMORY_KEY];
    if (!cur || typeof cur !== 'object') c.extensionSettings[MEMORY_KEY] = { chat: {}, character: {} };
    const m = c.extensionSettings[MEMORY_KEY];
    m.chat = m.chat ?? {};
    m.character = m.character ?? {};
    return m;
}

/** Which of SillyTavern's locks hold for this persona right now, and under what keys. */
function lockContext(id) {
    const c = ctx();
    if (!c || !id) return { chatKey: null, charKey: null };
    const chatId = c.getCurrentChatId?.() ?? null;
    const chatLocked = !!chatId && c.chatMetadata?.persona == id;
    const inGroup = !!c.groupId;
    const avatar = c.characters?.[c.characterId]?.avatar;
    const conns = powerUser().persona_descriptions?.[id]?.connections;
    const charLocked = Array.isArray(conns) && conns.some((x) => (inGroup
        ? x?.type === 'group' && x.id === c.groupId
        : !!avatar && x?.type === 'character' && x.id === avatar));
    return {
        chatKey: chatLocked ? String(chatId) : null,
        charKey: charLocked ? (inGroup ? `group:${c.groupId}` : `char:${avatar}`) : null,
    };
}

/** Writes `key` as the remembered incarnation for the most specific lock in force. */
function rememberIncarnation(id, key) {
    try {
        const { chatKey, charKey } = lockContext(id);
        const m = memoryStore();
        if (chatKey) (m.chat[chatKey] ??= {})[id] = key;
        else if (charKey) (m.character[charKey] ??= {})[id] = key;
        else return;
        ctx()?.saveSettingsDebounced?.();
    } catch (e) { console.warn('[PersonaLibrary] could not remember the incarnation for this lock', e); }
}

let incMemoryHandler = null;
let incMemoryTimer = null;
let incMemoryPoll = null;
// True from the moment the chat/persona changes until the restore has settled,
// so the periodic capture below can't record the OLD chat's incarnation as the new chat's.
let incMemoryBusy = false;

/**
 * SillyTavern fires no event when you lock a chat or character while already
 * inside it, so a lock made AFTER choosing an incarnation would never be seen.
 * A cheap periodic check keeps the remembered incarnation in step with what is
 * live whenever a lock is in force (it does nothing for unlocked personas or
 * personas with a single incarnation).
 */
let incSeen = '';
function captureLockedIncarnation() {
    if (incMemoryBusy || document.hidden) return;
    const id = getActiveId();
    const rec = id ? incStore()[id] : null;
    if (!rec || !Array.isArray(rec.slots) || rec.slots.length < 2) { incSeen = ''; return; }
    const { chatKey, charKey } = lockContext(id);
    if (!chatKey && !charKey) {
        // Not locked here: forget any pin for this chat/character so re-locking pins whatever is active then.
        const c = ctx(); const chatId = c?.getCurrentChatId?.();
        const av = c?.characters?.[c.characterId]?.avatar;
        const ck = c?.groupId ? `group:${c.groupId}` : (av ? `char:${av}` : null);
        const sig0 = `${id}|u|${chatId}|${ck}`;
        if (sig0 !== incSeen) { incSeen = sig0; return; }
        const m0 = memoryStore(); let dirty = false;
        if (chatId && m0.chat[chatId]?.[id]) { delete m0.chat[chatId][id]; dirty = true; }
        if (ck && m0.character[ck]?.[id]) { delete m0.character[ck][id]; dirty = true; }
        if (dirty) c?.saveSettingsDebounced?.();
        return;
    }
    // SillyTavern swaps its chat id/metadata a moment BEFORE it announces the chat change, so a single
    // look can catch the NEW chat with the OLD chat's incarnation live. Only trust a state seen twice in a row.
    const sig = `${id}|${chatKey}|${charKey}|${rec.activeKey}`;
    if (sig !== incSeen) { incSeen = sig; return; }
    const m = memoryStore();
    // Only FILL a missing memory. Explicit switches already update it; never overwrite a remembered
    // incarnation here, or "whatever was live last" would replace the one that was locked.
    const stored = chatKey ? m.chat[chatKey]?.[id] : m.character[charKey]?.[id];
    if (!stored || !incSlot(rec, stored)) rememberIncarnation(id, rec.activeKey);
}

async function restoreRememberedIncarnation(attempt = 0) {
    let retry = false;
    try {
        const id = getActiveId();
        const rec = id ? incStore()[id] : null;
        if (!rec || !Array.isArray(rec.slots) || rec.slots.length < 2) return;
        const { chatKey, charKey } = lockContext(id);
        if (!chatKey && !charKey) return; // not locked here: leave the persona exactly as it is
        const m = memoryStore();
        const wanted = [chatKey && m.chat[chatKey]?.[id], charKey && m.character[charKey]?.[id]]
            .find((k) => k && incSlot(rec, k));
        console.log('[PersonaLibrary] lock memory', { persona: id, chatKey, charKey, remembered: wanted ?? null, live: rec.activeKey });
        if (!wanted) { rememberIncarnation(id, rec.activeKey); return; } // first visit: remember what's live
        if (wanted === rec.activeKey) return;
        try {
            await galleryEnqueue(id, () => switchIncarnationInner(id, wanted, { record: false }));
            try { globalThis.toastr?.info?.(`Switched to \u201c${incSlot(rec, wanted)?.name ?? 'incarnation'}\u201d for this chat.`, 'Persona Library'); } catch { /* cosmetic */ }
        } catch (e) {
            console.warn('[PersonaLibrary] could not restore the remembered incarnation', e);
            retry = attempt < 5; // e.g. a message was generating: try again shortly
        }
    } finally {
        if (retry) incMemoryTimer = setTimeout(() => { restoreRememberedIncarnation(attempt + 1); }, 3000);
        else incMemoryBusy = false;
    }
}

/** Call once at boot; restores the remembered incarnation when the chat or persona changes. Returns an unregister fn. */
export function registerIncarnationMemoryHook() {
    if (incMemoryHandler) return () => {};
    const c = ctx();
    const es = c?.eventSource;
    const types = c?.eventTypes ?? c?.event_types ?? {};
    const names = [types.CHAT_CHANGED, types.PERSONA_CHANGED].filter(Boolean);
    if (!es?.on || !names.length) return () => {};
    incMemoryHandler = () => {
        // A chat switch fires CHAT_CHANGED and then (through the locks) PERSONA_CHANGED; settle on the final state once.
        incMemoryBusy = true;
        incSeen = '';
        clearTimeout(incMemoryTimer);
        incMemoryTimer = setTimeout(() => { restoreRememberedIncarnation(); }, 450);
    };
    for (const n of names) es.on(n, incMemoryHandler);
    incMemoryPoll = setInterval(captureLockedIncarnation, 700);
    incMemoryHandler();
    return () => {
        for (const n of names) { try { es.removeListener?.(n, incMemoryHandler); } catch { /* ignore */ } }
        clearTimeout(incMemoryTimer);
        clearInterval(incMemoryPoll);
        incMemoryPoll = null;
        incMemoryBusy = false;
        incMemoryHandler = null;
    };
}

export function switchPersonaIncarnation(id, key) {
    return galleryEnqueue(id, () => switchIncarnationInner(id, key));
}

const MAX_INC_TAG = 40;
const cleanIncTag = (t) => String(t ?? '').replace(/[()]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_INC_TAG);

/**
 * Sets (or clears, with '') an incarnation's tag \u2014 a short free-text label
 * shown as "Name (tag)" wherever incarnations are listed. Display-only: it is
 * never part of the persona's name, so it is never sent anywhere. Works on any
 * incarnation, the original included (which has no tag unless the user gives it one).
 */
export function setPersonaIncarnationTag(id, key, tag) {
    const rec = incStore()[id];
    const slot = incSlot(rec, key);
    if (!slot) throw new Error('Incarnation not found.');
    const t = cleanIncTag(tag);
    if (t) slot.tag = t; else delete slot.tag;
    ctx()?.saveSettingsDebounced?.();
    notifyPersonaUpdated(id);
}

/**
 * Builds a brand-new incarnation snapshot — either blank, or a ONE-TIME copy
 * of selected parts of `srcSnap`. After this nothing links it to its source.
 * `copy` = { core, sections, variants, images, settings } (all booleans).
 */
async function buildIncarnation(id, { srcSnap, srcPortraitBlob, newKey, name, copy }) {
    const c = copy ?? {};
    const srcSections = srcSnap.sections ?? { core: srcSnap.desc?.description ?? '', sections: [] };
    const core = c.core ? (srcSections.core ?? '') : '';
    const sections = c.sections ? structuredClone(srcSections.sections ?? []) : [];
    const keep = c.settings ? srcSnap.desc ?? {} : {};
    const desc = {
        position: keep.position ?? 0, depth: keep.depth ?? 2, role: keep.role ?? 0, lorebook: keep.lorebook ?? '',
        description: composeDescription(core, sections),
    };
    let variants = null;
    if (c.variants && srcSnap.variants) {
        variants = normalizeVariants(srcSnap.variants);
        variants.nodes = variants.nodes.map(cloneNode); // fresh ids, independent copies
    }
    // Portrait first (one upload), then the gallery; undo the portrait if the gallery blows up.
    const portraitBlob = c.images ? await srcPortraitBlob() : await (await fetch(default_user_avatar)).blob();
    const portraitPath = await galleryUploadBlob(`pl-inc_${safeBase(id)}`, portraitBlob, id);
    let gallery = null;
    try {
        if (c.images && srcSnap.gallery) gallery = await copyGalleryRecord(srcSnap.gallery, galleryFolderFor(id, `_${newKey}`));
    } catch (e) {
        await galleryDeletePath(portraitPath);
        throw e;
    }
    return {
        snapshot: { name, desc, sections: { core, sections }, variants, gallery },
        portrait: { path: portraitPath },
    };
}

/**
 * Creates a new incarnation and switches to it.
 * @param {string} id persona id
 * @param {{ name: string, tag?: string, sourceKey?: string, sourcePersonaId?: string, copy?: null | { core?: boolean, sections?: boolean, variants?: boolean, images?: boolean, settings?: boolean } }} opts
 *   copy = null \u2192 blank slate; otherwise a one-time copy of the ticked parts
 *   from `sourceKey` (default: that persona's currently live incarnation).
 *   sourcePersonaId = copy from a DIFFERENT persona entirely (e.g. someone who
 *   kept "Steve (Fighter)" and "Steve (Ranger)" as separate personas and wants
 *   to fold them together). `sourceKey` then refers to one of THAT persona's
 *   incarnations. The source persona is only read, never changed.
 */
export function createPersonaIncarnation(id, { name, tag, sourceKey, sourcePersonaId, copy = null } = {}) {
    return galleryEnqueue(id, async () => {
        guardNoGeneration(id);
        const trimmed = (name ?? '').trim();
        if (!trimmed) throw new Error('A name is required.');
        const store = incStore();
        let rec = store[id];
        const firstTime = !rec;
        if (!rec) {
            rec = { activeKey: MAIN_INC, slots: [{ key: MAIN_INC, name: personaNameOf(id), snapshot: null, portrait: null }] };
            store[id] = rec;
        }
        const newKey = incUid();
        let built = null;
        try {
            // Resolve the copy source: this persona or another one; its live data or a parked slot.
            const srcId = sourcePersonaId && sourcePersonaId !== id ? sourcePersonaId : id;
            if (srcId !== id && !(srcId in (powerUser().personas ?? {}))) throw new Error('The persona to copy from no longer exists.');
            const srcRec = srcId === id ? rec : store[srcId];
            const srcLiveKey = srcRec?.activeKey ?? MAIN_INC;
            const srcKey = sourceKey && (srcRec ? incSlot(srcRec, sourceKey) : sourceKey === MAIN_INC) ? sourceKey : srcLiveKey;
            const srcIsLive = srcKey === srcLiveKey;
            const srcSlot = srcRec ? incSlot(srcRec, srcKey) : null;
            const srcSnap = srcIsLive ? captureLive(srcId) : srcSlot?.snapshot;
            if (!srcSnap) throw new Error('The copy source\u2019s data is missing.');
            const srcPortraitBlob = srcIsLive
                ? () => fetchAvatarBlob(srcId)
                : async () => {
                    const res = await fetch(galleryUrl(srcSlot.portrait.path), { cache: 'no-cache' });
                    if (!res.ok) throw new Error('The copy source\u2019s portrait file is missing.');
                    return await res.blob();
                };
            built = await buildIncarnation(id, { srcSnap, srcPortraitBlob, newKey, name: trimmed, copy });
            const newSlot = { key: newKey, name: trimmed, snapshot: built.snapshot, portrait: built.portrait };
            const t = cleanIncTag(tag);
            if (t) newSlot.tag = t;
            rec.slots.push(newSlot);
            await switchIncarnationInner(id, newKey);
        } catch (e) {
            // Roll back a brand-new record entirely; otherwise keep any slot that did get created (it is a valid, parked incarnation).
            if (firstTime) {
                delete store[id];
                if (built) { await deleteSlotFiles({ snapshot: built.snapshot, portrait: built.portrait }); }
            }
            throw e;
        }
        return newKey;
    });
}

/** Deletes one incarnation (never the original). Deleting the live one returns to the original first. */
export function deletePersonaIncarnation(id, key) {
    return galleryEnqueue(id, async () => {
        const store = incStore();
        const rec = store[id];
        if (!rec) return;
        if (key === MAIN_INC) throw new Error('The original incarnation cannot be deleted.');
        const slot = incSlot(rec, key);
        if (!slot) return;
        if (rec.activeKey === key) await switchIncarnationInner(id, MAIN_INC);
        await deleteSlotFiles(slot);
        rec.slots = rec.slots.filter((x) => x !== slot);
        if (rec.slots.length < 2) {
            // Only the original is left — the persona is an ordinary one again.
            const main = incSlot(rec, MAIN_INC);
            if (main?.portrait?.path) await galleryDeletePath(main.portrait.path);
            delete store[id];
            portraitClean.delete(id);
        }
        ctx()?.saveSettingsDebounced?.();
        notifyPersonaUpdated(id);
    });
}

/** Rewrites the remembered incarnation (chat/character lock memory) for one persona. */
function remapIncarnationMemory(id, mapFn) {
    try {
        const m = memoryStore();
        for (const scope of [m.chat, m.character]) {
            for (const k of Object.keys(scope)) {
                const entry = scope[k];
                if (!entry || typeof entry !== 'object' || !(id in entry)) continue;
                const v = mapFn(entry[id]);
                if (v == null) delete entry[id]; else entry[id] = v;
            }
        }
    } catch (e) { console.warn('[PersonaLibrary] could not remap the lock memory', e); }
}

/**
 * Swap to base: the chosen incarnation becomes the persona's base (key 'main',
 * the one that can't be deleted) and the old base takes the incarnation's
 * place in the list as an ordinary, deletable incarnation. Nothing is copied
 * or moved on the server: the two slots simply trade keys and positions, and
 * whichever one was live stays live. Lock memory is re-pointed so a chat or
 * character locked to one of them still gets the same content back.
 */
export function makePersonaIncarnationBase(id, key) {
    return galleryEnqueue(id, async () => {
        guardNoGeneration(id);
        const rec = incStore()[id];
        if (!rec || !Array.isArray(rec.slots)) throw new Error('This persona has no incarnations.');
        if (key === MAIN_INC) return;
        const xi = rec.slots.findIndex((s) => s.key === key);
        const mi = rec.slots.findIndex((s) => s.key === MAIN_INC);
        if (xi < 0 || mi < 0) throw new Error('Incarnation not found.');
        const X = rec.slots[xi];
        const M = rec.slots[mi];
        X.key = MAIN_INC;
        M.key = key;
        rec.slots[mi] = X;
        rec.slots[xi] = M;
        if (rec.activeKey === MAIN_INC) rec.activeKey = key;
        else if (rec.activeKey === key) rec.activeKey = MAIN_INC;
        remapIncarnationMemory(id, (v) => (v === MAIN_INC ? key : v === key ? MAIN_INC : v));
        ctx()?.saveSettingsDebounced?.();
        notifyPersonaUpdated(id);
    });
}

const mergeNorm = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
const nodeSig = (n) => JSON.stringify(n, (k, v) => (k === 'id' || k === 'collapsed' ? undefined : v));

/**
 * Folds `incText` into `baseText` WITHOUT repeating what's already there.
 *  - the incarnation's text already contained in the base's -> base unchanged
 *  - the incarnation's text contains all of the base's (the usual "same text,
 *    plus more" case) -> the incarnation's text, which is base + the extra
 *  - otherwise only the paragraphs/sentences the base lacks are appended
 * Returns the merged text (the base's own text when there is nothing new).
 */
function mergeProse(baseText, incText) {
    const base = String(baseText ?? '');
    const inc = String(incText ?? '');
    const nb = mergeNorm(base);
    const ni = mergeNorm(inc);
    if (!ni || nb.includes(ni)) return base;
    if (!nb) return inc;
    if (ni.includes(nb)) return inc.trim();
    const added = [];
    for (const para of inc.split(/\n\s*\n/)) {
        const np = mergeNorm(para);
        if (!np || nb.includes(np)) continue;
        const sentences = para.trim().split(/(?<=[.!?])\s+/).filter((s) => mergeNorm(s));
        const fresh = sentences.filter((s) => !nb.includes(mergeNorm(s)));
        added.push(fresh.length === sentences.length ? para.trim() : fresh.join(' '));
    }
    return added.length ? `${base.trimEnd()}\n\n${added.join('\n\n')}`.trim() : base;
}

/**
 * Pure: folds everything the incarnation has and the base lacks into the base.
 * The description text is merged into the base's own description (only the new
 * text is added, never a duplicate); a section with the same title as one the
 * base has is merged the same way, otherwise it is added. Name and injection
 * position/depth/role stay the base's; the lorebook is only taken when the
 * base has none. Returns { snap, report }.
 */
function mergeIncarnationText(base, inc, incName) {
    void incName;
    const bs = base.sections ?? { core: base.desc?.description ?? '', sections: [] };
    const is = inc.sections ?? { core: inc.desc?.description ?? '', sections: [] };
    const report = { core: false, sections: 0, variants: 0 };
    const baseCore = bs.core ?? '';
    const core = mergeProse(baseCore, is.core);
    if (core !== baseCore) report.core = true;
    const sections = structuredClone(bs.sections ?? []);
    const have = new Set(sections.map((s) => `${mergeNorm(s.title)}\u0000${mergeNorm(s.content)}`));
    for (const s of is.sections ?? []) {
        const sig = `${mergeNorm(s.title)}\u0000${mergeNorm(s.content)}`;
        if (have.has(sig)) continue;
        // Same-titled free-text section: fold the new text into it instead of adding a second one.
        const same = !Array.isArray(s.fields) ? sections.find((x) => !Array.isArray(x.fields) && mergeNorm(x.title) === mergeNorm(s.title)) : null;
        if (same) {
            const merged = mergeProse(same.content, s.content);
            if (merged !== same.content) { same.content = merged; report.sections += 1; }
            have.add(sig);
            continue;
        }
        sections.push(structuredClone(s));
        have.add(sig);
        report.sections += 1;
    }
    let variants = base.variants ?? null;
    if (inc.variants && Array.isArray(inc.variants.nodes) && inc.variants.nodes.length) {
        const bv = normalizeVariants(variants ?? defaultVariants());
        const haveV = new Set(bv.nodes.map(nodeSig));
        for (const n of normalizeVariants(inc.variants).nodes) {
            if (haveV.has(nodeSig(n))) continue;
            bv.nodes.push(cloneNode(n));
            haveV.add(nodeSig(n));
            report.variants += 1;
        }
        variants = report.variants ? bv : variants;
    }
    const desc = { ...(base.desc ?? {}) };
    if (!String(desc.lorebook ?? '').trim() && String(inc.desc?.lorebook ?? '').trim()) desc.lorebook = inc.desc.lorebook;
    const changed = report.core || report.sections > 0;
    if (changed || base.sections) desc.description = composeDescription(core, sections);
    return {
        snap: { ...base, desc, sections: (changed || base.sections) ? { core, sections } : base.sections, variants },
        report,
    };
}

/**
 * Merge into base: folds an incarnation's information into the base persona
 * and removes the incarnation.
 *   images: 'merge'   keep the base's gallery and portrait, add the incarnation's
 *                     gallery images (and its portrait, as one more image)
 *           'replace' the base's gallery and portrait are replaced outright
 *           'keep'    the base's gallery and portrait are left alone; the
 *                     incarnation's own images are discarded
 * The base is made live first (the merge happens there), so you end up on the base.
 */
export function mergePersonaIncarnationIntoBase(id, key, { images = 'merge' } = {}) {
    return galleryEnqueue(id, async () => {
        guardNoGeneration(id);
        if (!['merge', 'replace', 'keep'].includes(images)) throw new Error('Unknown image option.');
        const store = incStore();
        const rec = store[id];
        if (!rec || !Array.isArray(rec.slots)) throw new Error('This persona has no incarnations.');
        if (key === MAIN_INC) throw new Error('The base persona can\u2019t be merged into itself.');
        const X = incSlot(rec, key);
        if (!X) throw new Error('Incarnation not found.');
        if (rec.activeKey !== MAIN_INC) await switchIncarnationInner(id, MAIN_INC);
        const xs = X.snapshot;
        if (!xs) throw new Error('That incarnation\u2019s data is missing.');

        const base = captureLive(id);
        const incName = X.name || xs.name || 'Incarnation';
        const { snap, report } = mergeIncarnationText(base, xs, incName);
        const oldBaseGallery = base.gallery;
        const doomed = []; // server paths to delete once everything has been committed
        let gallery = base.gallery;
        let imagesAdded = 0;

        if (images === 'replace') {
            // The one step that can fail (missing portrait file) goes first, before anything is changed.
            if (X.portrait?.path) await loadSlotPortrait(id, X);
            portraitClean.delete(id); // the live avatar is no longer the stored copy
            gallery = xs.gallery ?? null;
            for (const im of oldBaseGallery?.images ?? []) doomed.push(im.path);
            if (X.portrait?.path) doomed.push(X.portrait.path);
            imagesAdded = gallery?.images?.length ?? 0;
        } else if (images === 'merge') {
            const added = [];
            for (const im of xs.gallery?.images ?? []) added.push({ ...structuredClone(im) });
            if (X.portrait?.path) added.push({ key: galleryUid(), path: X.portrait.path, name: incName });
            if (added.length) {
                if (!gallery) gallery = structuredClone((await ensureGalleryInner(id)) ?? { folder: galleryFolderFor(id), images: [] });
                gallery.images = [...(gallery.images ?? []), ...added];
                imagesAdded = added.length;
            }
        } else {
            for (const im of xs.gallery?.images ?? []) doomed.push(im.path);
            if (X.portrait?.path) doomed.push(X.portrait.path);
        }

        // Commit (synchronous from here on).
        writeLive(id, { ...snap, gallery });
        rec.slots = rec.slots.filter((s) => s !== X);
        remapIncarnationMemory(id, (v) => (v === key ? MAIN_INC : v));
        if (rec.slots.length < 2) {
            // Only the base is left — the persona is an ordinary one again.
            const main = incSlot(rec, MAIN_INC);
            if (main?.portrait?.path) doomed.push(main.portrait.path);
            delete store[id];
            portraitClean.delete(id);
        }
        ctx()?.saveSettingsDebounced?.();
        for (const p of doomed) await galleryDeletePath(p);
        notifyPersonaUpdated(id);
        if (getActiveId() === id) { try { await applyBoundImageInner(id); } catch (e) { console.warn('[PersonaLibrary] bound image apply failed', e); } }
        return { ...report, images: imagesAdded };
    });
}

/** Removes every incarnation's stored data for a persona that is itself being deleted. */
export function deletePersonaIncarnations(id) {
    return galleryEnqueue(id, async () => {
        const store = incStore();
        const rec = store[id];
        if (!rec) return;
        delete store[id];
        portraitClean.delete(id);
        for (const slot of rec.slots ?? []) {
            // The live incarnation's gallery is removed by deletePersonaGallery().
            await deleteSlotFiles(slot, { keepGallery: slot.key === rec.activeKey });
        }
        ctx()?.saveSettingsDebounced?.();
    });
}

export async function duplicatePersona(id) {
    const pu = powerUser();
    const blob = await (await fetch(`/User Avatars/${encodeURIComponent(id)}`)).blob();
    const newId = `${Date.now()}-${id}`.replace(/[^\w.\-]/g, '_');
    const form = new FormData();
    form.append('avatar', new File([blob], newId, { type: blob.type || 'image/png' }));
    form.append('overwrite_name', newId); // must be a form field, not a query param
    const res = await fetch('/api/avatars/upload', {
        method: 'POST',
        headers: await headers(false),
        cache: 'no-cache',
        body: form,
    });
    if (!res.ok) throw new Error(`Duplicate failed: ${res.status}`);
    const savedName = (await res.json().catch(() => ({})))?.path ?? newId;
    pu.personas[savedName] = `${pu.personas[id] ?? id} (copy)`;
    pu.persona_descriptions = pu.persona_descriptions ?? {};
    pu.persona_descriptions[savedName] = { ...(pu.persona_descriptions[id] ?? {}), date_added: Date.now() };
    touchModified(savedName);
    ctx()?.saveSettingsDebounced?.();
    // Copy the gallery too (independent files, never shared references), so
    // deleting either persona later can't break the other's images. A failure
    // here must never undo or block the duplicate itself.
    try { await copyPersonaGallery(id, savedName); } catch (e) { console.warn('[PersonaLibrary] gallery copy failed', e); }
    notifyPersonaUpdated(savedName);
    refreshNativePersonaList(savedName);
}

/*
 * Folders: user-made groups of personas (e.g. "everyone from one universe"),
 * with a name, a short synopsis, a longer description and an optional
 * thumbnail. A folder only REFERENCES personas by id — nothing about a
 * persona changes, a persona can be in any number of folders, and removing
 * one from a folder (or deleting the folder) never touches the persona.
 *
 *   extensionSettings[FOLDERS_KEY] = { list: [{ id, name, synopsis,
 *     description, thumb: {path}|null, members: [personaId] }] }
 *
 * Members that no longer exist as personas are filtered out on read, so a
 * persona deleted anywhere (even outside this extension) just disappears
 * from its folders without any cleanup pass.
 */
const FOLDER_THUMB_DIR = 'pl-folder-thumbnails';
const clampText = (v, max) => String(v ?? '').slice(0, max);

function folderStore() {
    const c = ctx();
    if (!c?.extensionSettings) return { list: [] };
    const cur = c.extensionSettings[FOLDERS_KEY];
    if (!cur || !Array.isArray(cur.list)) c.extensionSettings[FOLDERS_KEY] = { list: [] };
    return c.extensionSettings[FOLDERS_KEY];
}

function folderView(f, valid) {
    return {
        id: f.id,
        name: f.name,
        synopsis: f.synopsis ?? '',
        description: f.description ?? '',
        thumb: f.thumb?.path ? galleryUrl(f.thumb.path) : null,
        manual: !!f.manual, // true = members are shown in the order the person dragged them into
        members: (f.members ?? []).filter((id) => valid.has(id)),
    };
}

export function getFolders() {
    const valid = new Set(Object.keys(powerUser().personas ?? {}));
    return folderStore().list.map((f) => folderView(f, valid));
}

/** Creates (no id) or updates a folder's text. Returns the folder id. */
export function saveFolder({ id, name, synopsis, description }) {
    const store = folderStore();
    let f = id ? store.list.find((x) => x.id === id) : null;
    if (!f) {
        f = { id: `fld-${galleryUid().replace(/[^a-z0-9]/gi, '').slice(0, 10)}`, name: '', synopsis: '', description: '', thumb: null, members: [] };
        store.list.push(f);
    }
    f.name = clampText(name, 80).trim() || 'Untitled folder';
    f.synopsis = clampText(synopsis, 280).trim();
    f.description = clampText(description, 8000);
    ctx()?.saveSettingsDebounced?.();
    return f.id;
}

export async function deleteFolder(id) {
    const store = folderStore();
    const f = store.list.find((x) => x.id === id);
    if (!f) return;
    store.list = store.list.filter((x) => x !== f);
    ctx()?.saveSettingsDebounced?.();
    if (f.thumb?.path) await galleryDeletePath(f.thumb.path);
}

/** Replaces the folder's thumbnail with an uploaded image file. */
export async function setFolderThumbnail(id, file) {
    const f = folderStore().list.find((x) => x.id === id);
    if (!f) throw new Error('That folder no longer exists');
    if (!file || !(file.type || '').startsWith('image/')) throw new Error('Pick an image file');
    const path = await galleryUploadBlob(FOLDER_THUMB_DIR, file, file.name);
    const old = f.thumb?.path;
    f.thumb = { path };
    ctx()?.saveSettingsDebounced?.();
    if (old) await galleryDeletePath(old);
}

export async function clearFolderThumbnail(id) {
    const f = folderStore().list.find((x) => x.id === id);
    if (!f?.thumb?.path) return;
    const old = f.thumb.path;
    f.thumb = null;
    ctx()?.saveSettingsDebounced?.();
    await galleryDeletePath(old);
}

export function setFolderSortManual(folderId, on) {
    const f = folderStore().list.find((x) => x.id === folderId);
    if (!f) return;
    f.manual = !!on;
    ctx()?.saveSettingsDebounced?.();
}

/**
 * Stores a manual order. `orderedIds` may be only the personas currently
 * shown (a search or favorites filter can hide others); those fill the slots
 * the shown ones already occupied, so hidden members keep their places.
 */
export function setFolderOrder(folderId, orderedIds) {
    const f = folderStore().list.find((x) => x.id === folderId);
    if (!f || !Array.isArray(orderedIds)) return;
    const shown = new Set(orderedIds.filter((id) => f.members.includes(id)));
    const queue = orderedIds.filter((id) => shown.has(id));
    let k = 0;
    f.members = f.members.map((m) => (shown.has(m) ? queue[k++] : m));
    ctx()?.saveSettingsDebounced?.();
}

export function addPersonaToFolder(folderId, personaId) {
    const f = folderStore().list.find((x) => x.id === folderId);
    if (!f || !personaId) return;
    if (!f.members.includes(personaId)) { f.members.push(personaId); ctx()?.saveSettingsDebounced?.(); }
}

export function removePersonaFromFolder(folderId, personaId) {
    const f = folderStore().list.find((x) => x.id === folderId);
    if (!f) return;
    const n = f.members.length;
    f.members = f.members.filter((x) => x !== personaId);
    if (f.members.length !== n) ctx()?.saveSettingsDebounced?.();
}


export async function deletePersona(id) {
    const pu = powerUser();
    const name = pu.personas?.[id];
    const c = ctx();

    // The actual root cause of the "ghost persona reappears after refresh"
    // bug: confirmed directly against SillyTavern's own personas.js source.
    // On every load, migrateNonPersonaUser() checks whether `user_avatar`
    // (the currently-ACTIVE persona id) has a matching power_user.personas
    // entry — if not, it silently CREATES a fresh blank one at that same
    // id. We were correctly deleting the file and both settings entries,
    // but never updating anything that still POINTS at the deleted id —
    // so if the deleted persona was the active one, `user_avatar` still
    // referenced it going into the next reload, and ST's own self-healing
    // machinery resurrected it as a blank ghost. Same category of gap for
    // power_user.default_persona (the "Default" lock) and this chat's own
    // chat_metadata.persona (the "Chat" lock) — both are pointer fields
    // that needed clearing too, not just the two entries the pointer
    // resolves to.
    if (id === activeUserAvatar) {
        const otherIds = Object.keys(pu.personas ?? {}).filter((pid) => pid !== id);
        if (otherIds.length) {
            try { await stSetUserAvatar(otherIds[0], { toastPersonaNameChange: false }); } catch (e) { console.warn('[PersonaLibrary] could not switch away from the persona being deleted', e); }
        }
        // If this WAS the only persona, there's nothing sensible to switch
        // to — leaving user_avatar pointing at the (about to be deleted)
        // id is fine here: ST's own migrateNonPersonaUser will create a
        // fresh blank persona for it on next load, which is the correct,
        // expected fallback when your only persona is gone, not a bug.
    }

    const res = await fetch('/api/avatars/delete', {
        method: 'POST',
        headers: await headers(true),
        body: JSON.stringify({ avatar: id }),
    });
    // 404 specifically means the file was already gone (confirmed against
    // ST's own /api/avatars/delete handler) — treat that as fine and keep
    // going rather than aborting the rest of the cleanup. Without this, a
    // persona whose file is already missing for any reason could never be
    // fully removed through this function at all: the settings-side entries
    // (pu.personas/pu.persona_descriptions) would be stuck forever, since
    // the throw below would abort before ever reaching them.
    if (!res.ok && res.status !== 404) throw new Error(`Delete failed: ${res.status}`);
    // Parked incarnations' galleries/portraits are separate files nothing else
    // would ever clean up. Never lets a failure here block the delete itself.
    try { await deletePersonaIncarnations(id); } catch (e) { console.warn('[PersonaLibrary] incarnation cleanup failed', e); }
    delete pu.personas?.[id];
    delete pu.persona_descriptions?.[id];
    delete modifiedStore()[id];
    if (pu.default_persona === id) pu.default_persona = null;
    if (c?.chatMetadata?.persona === id) {
        delete c.chatMetadata.persona;
        try { await c?.saveMetadata?.(); } catch (e) { console.warn('[PersonaLibrary] could not save chat metadata after clearing a deleted persona\u2019s chat lock', e); }
    }
    ctx()?.saveSettingsDebounced?.();
    try {
        ctx()?.eventSource?.emit?.(ctx()?.event_types?.PERSONA_DELETED, { avatarId: id, name });
    } catch (e) {
        console.warn('[PersonaLibrary] could not emit PERSONA_DELETED', e);
    }
    refreshNativePersonaList();
}

export async function confirmDialog(message) {
    const c = ctx();
    if (typeof c?.callGenericPopup === 'function' && c?.POPUP_TYPE?.CONFIRM !== undefined) {
        return Boolean(await c.callGenericPopup(message, c.POPUP_TYPE.CONFIRM));
    }
    return window.confirm(message);
}

export async function promptText(message, defaultValue = '') {
    const c = ctx();
    if (typeof c?.callGenericPopup === 'function' && c?.POPUP_TYPE?.INPUT !== undefined) {
        const result = await c.callGenericPopup(message, c.POPUP_TYPE.INPUT, defaultValue);
        return typeof result === 'string' ? result : null;
    }
    return window.prompt(message, defaultValue);
}

export async function createPersona(name) {
    const trimmed = (name ?? '').trim();
    if (!trimmed) throw new Error('A name is required.');
    // Mirror the native "New Persona" id scheme: timestamp + sanitized name.
    const avatarId = `${Date.now()}-${trimmed.replace(/[^a-zA-Z0-9]/g, '')}.png`;
    await initPersona(avatarId, trimmed, '', '');
    // Seed a real backing image (a copy of ST's own default persona avatar)
    // so the new entry isn't a broken image until the user replaces it.
    try {
        const blob = await (await fetch(default_user_avatar)).blob();
        const form = new FormData();
        form.append('avatar', new File([blob], avatarId, { type: blob.type || 'image/png' }));
        form.append('overwrite_name', avatarId);
        await fetch('/api/avatars/upload', {
            method: 'POST',
            headers: await headers(false),
            cache: 'no-cache',
            body: form,
        });
    } catch (e) {
        console.warn('[PersonaLibrary] could not seed a default avatar image for the new persona', e);
    }
    touchModified(avatarId);
    ctx()?.saveSettingsDebounced?.();
    // Without this, the persona was created correctly — power_user had the
    // right data — but the native Persona Management panel's own list
    // never found out, and stayed stale until a full page reload (which
    // happens to call this same native function itself on startup). This
    // is the one call site of refreshNativePersonaList() that matters most:
    // a brand new persona wasn't just showing stale info, it wasn't in the
    // native list AT ALL until that reload. Passing avatarId jumps the
    // native list's pagination straight to it too, same as native's own
    // "Create" button flow does.
    refreshNativePersonaList(avatarId);
    return avatarId;
}

/**
 * Native ST persona locks (default / character / chat) — see personas.js's
 * own isPersonaLocked/setPersonaLockState. These are NOT a Persona Library
 * concept, unlike Variants' character/chat bindings above: they're ST's own
 * three-tier persona-selection mechanism (chat lock > character lock >
 * default persona), confirmed directly against ST's exported
 * isPersonaLocked() switch statement and PersonaLockType ('chat' | 'character'
 * | 'default'). This file only exposes them, it doesn't reimplement any of
 * the resolution logic — that stays entirely native.
 *
 * IMPORTANT constraint, also confirmed from source: both native functions
 * operate on ST's currently-ACTIVE persona (the module-level `user_avatar`
 * inside personas.js), not on an arbitrary persona id passed as an argument.
 * There is no native way to query or change a lock for a persona that isn't
 * the one currently selected — exactly like the native Persona Management
 * panel, where you have to select a persona before its lock buttons do
 * anything. So isPersonaLockable() below is what gates the UI: only the
 * currently-active persona's card should show live, clickable lock buttons.
 */

/** Whether persona `id` is the one ST's native lock functions would act on. */
export function isPersonaLockable(id) {
    return id === activeUserAvatar;
}

/**
 * @param {string} id
 * @param {'default'|'character'|'chat'} type
 * @returns {boolean}
 */
export function isPersonaLocked(id, type) {
    if (!isPersonaLockable(id)) return false;
    try {
        return stIsPersonaLocked(type);
    } catch (e) {
        console.warn('[PersonaLibrary] isPersonaLocked failed', e);
        return false;
    }
}

/**
 * @param {string} id
 * @param {'default'|'character'|'chat'} type
 * @param {boolean} state
 */
export async function setPersonaLockState(id, type, state) {
    if (!isPersonaLockable(id)) {
        throw new Error('Select this persona as active before changing its locks.');
    }
    await stSetPersonaLockState(state, type);
    // ST's own lock functions already toast/update the native panel; this
    // just makes sure Persona Library's own gallery card re-renders too.
    notifyPersonaUpdated(id);
}

/*
 * Export / Import — backs up personas (description, Sections, Variants,
 * injection settings, name, tags) and their Incarnations to ONE .json file,
 * and brings them back on this or another install.
 *
 * What travels: for every incarnation — name, tag, description + settings,
 * Sections, Variants — plus ONE downscaled portrait per incarnation, so an
 * imported persona isn't a blank face. What does NOT travel: the image
 * galleries (their files live on the server, and would make the file huge),
 * per-image bindings, SillyTavern's own character/chat locks (those point at
 * characters and chats that may not exist on the other install), and
 * Folders/favorites.
 *
 * Importing never overwrites anything. A persona that already exists (matched
 * by id, then by name) can have the file's versions added to it as new
 * Incarnations, be imported as a separate copy, or be skipped.
 */
const TRANSFER_FORMAT = 'persona-library-export';
const TRANSFER_VERSION = 1;
const TRANSFER_MAX_CHARS = 480 * 1000 * 1000; // browsers can't hold much more text than this in one string
const TRANSFER_GALLERY_IMG_MAX_CHARS = 60 * 1000 * 1000;
const TRANSFER_PORTRAIT_MAX_CHARS = 6 * 1024 * 1024;

const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Could not read the image'));
    r.readAsDataURL(blob);
});

function dataUrlToBlob(url) {
    const comma = url.indexOf(',');
    const m = comma > 0 ? /^data:([^;,]+);base64$/.exec(url.slice(0, comma)) : null;
    if (!m) throw new Error('Bad image data');
    const bin = atob(url.slice(comma + 1));
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: m[1] });
}

const MIME_BY_EXT = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', bmp: 'image/bmp' };

/** A gallery image as exported: original bytes (no shrinking), as a data URL. */
async function galleryForExport(rec) {
    const out = { gallery: null, ok: 0, failed: 0 };
    if (!rec?.images?.length) return out;
    const images = [];
    const index = new Map();
    for (const im of rec.images) {
        try {
            const res = await fetch(galleryUrl(im.path), { cache: 'no-cache' });
            if (!res.ok) { out.failed += 1; continue; }
            let blob = await res.blob();
            if (!/^image\//.test(blob.type)) {
                const ext = String(im.path).split('.').pop().toLowerCase();
                blob = new Blob([blob], { type: MIME_BY_EXT[ext] ?? 'image/png' });
            }
            images.push({ name: String(im.name ?? 'Image').slice(0, 200), data: await blobToDataUrl(blob) });
            index.set(im.key, images.length - 1);
        } catch (e) {
            console.warn('[PersonaLibrary] gallery image skipped in export', e);
            out.failed += 1;
        }
    }
    if (!images.length) return out;
    out.gallery = { images, current: index.get(rec.currentKey) ?? null, default: index.get(rec.defaultKey) ?? null, base: index.get(rec.baseKey) ?? null };
    out.ok = images.length;
    return out;
}

/** Validates an exported gallery from untrusted file data. */
function cleanImportedGallery(g) {
    if (!g || typeof g !== 'object' || !Array.isArray(g.images)) return null;
    const images = [];
    const map = new Map();
    g.images.slice(0, 500).forEach((im, i) => {
        if (typeof im?.data === 'string' && im.data.length < TRANSFER_GALLERY_IMG_MAX_CHARS && /^data:image\/(png|jpeg|webp|gif|avif|bmp);base64,/.test(im.data)) {
            map.set(i, images.length);
            images.push({ name: clampStr(im.name, 200).trim() || 'Image', data: im.data });
        }
    });
    if (!images.length) return null;
    const at = (v) => (Number.isInteger(v) && map.has(v) ? map.get(v) : null);
    return { images, current: at(g.current), default: at(g.default), base: at(g.base) };
}

/** Uploads an imported gallery into `folder` and returns the new gallery record (or null). */
async function galleryFromImport(g, folder) {
    if (!g?.images?.length) return null;
    const images = [];
    let currentKey = null;
    let defaultKey = null;
    let baseKey = null;
    for (let i = 0; i < g.images.length; i++) {
        const im = g.images[i];
        try {
            const path = await galleryUploadBlob(folder, dataUrlToBlob(im.data), im.name);
            const key = galleryUid();
            images.push({ key, path, name: im.name });
            if (i === g.current) currentKey = key;
            if (i === g.default) defaultKey = key;
            if (i === g.base) baseKey = key;
        } catch (e) { console.warn('[PersonaLibrary] a gallery image could not be imported', e); }
    }
    return images.length ? { folder, currentKey, defaultKey, ...(baseKey ? { baseKey } : {}), images } : null;
}

/** Shrinks a portrait so a whole library stays a reasonable file size. */
async function portraitToDataUrl(blob, max = 640) {
    try {
        const bmp = await createImageBitmap(blob);
        const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bmp.width * scale));
        canvas.height = Math.max(1, Math.round(bmp.height * scale));
        canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
        bmp.close?.();
        const out = await new Promise((res) => canvas.toBlob(res, 'image/webp', 0.88));
        return await blobToDataUrl(out ?? blob);
    } catch (e) {
        console.warn('[PersonaLibrary] could not shrink a portrait for export', e);
        return null;
    }
}

async function slotPortraitForExport(id, rec, slot) {
    try {
        const live = !rec || slot.key === rec.activeKey;
        let blob;
        if (live) blob = await fetchAvatarBlob(id);
        else if (slot.portrait?.path) {
            const res = await fetch(galleryUrl(slot.portrait.path), { cache: 'no-cache' });
            if (!res.ok) return null;
            blob = await res.blob();
        } else return null;
        return await portraitToDataUrl(blob);
    } catch (e) {
        console.warn('[PersonaLibrary] portrait skipped in export', e);
        return null;
    }
}

/**
 * Builds the export object for the given persona ids.
 * allIncarnations=false exports only each persona's original incarnation.
 */
export async function exportPersonas(ids, { allIncarnations = true, includeGalleries = false, onProgress = null } = {}) {
    const pu = powerUser();
    const store = incStore();
    const personas = [];
    let galleryImages = 0;
    let galleryFailed = 0;
    let done = 0;
    for (const id of ids ?? []) {
        done += 1;
        if (!(id in (pu.personas ?? {}))) continue;
        try { onProgress?.(done, ids.length, personaNameOf(id)); } catch { /* cosmetic */ }
        const rec = store[id];
        const multi = !!rec && Array.isArray(rec.slots) && rec.slots.length >= 2;
        const slots = multi ? rec.slots : [{ key: MAIN_INC }];
        const wanted = allIncarnations ? slots : slots.filter((s) => s.key === MAIN_INC);
        const out = [];
        for (const sl of wanted) {
            const live = !multi || sl.key === rec.activeKey;
            const snap = live ? captureLive(id) : sl.snapshot;
            if (!snap) continue;
            const snapshot = structuredClone(snap);
            // Gallery image files are only included on request (they make the file much larger).
            if (includeGalleries) {
                const g = await galleryForExport(snap.gallery);
                snapshot.gallery = g.gallery;
                galleryImages += g.ok;
                galleryFailed += g.failed;
            } else snapshot.gallery = null;
            const entry = {
                key: sl.key,
                isOriginal: sl.key === MAIN_INC,
                name: live ? personaNameOf(id) : sl.name,
                snapshot,
                portrait: await slotPortraitForExport(id, multi ? rec : null, sl),
            };
            if (sl.tag) entry.tag = sl.tag;
            out.push(entry);
        }
        if (!out.length) continue;
        personas.push({ id, name: (out.find((o) => o.isOriginal) ?? out[0]).name, incarnations: out });
    }
    return {
        format: TRANSFER_FORMAT,
        version: TRANSFER_VERSION,
        exportedAt: new Date().toISOString(),
        allIncarnations: !!allIncarnations,
        includesGalleries: !!includeGalleries,
        galleryImages,
        galleryFailed,
        personas,
    };
}

const dropUnsafeKeys = (k, v) => ((k === '__proto__' || k === 'constructor' || k === 'prototype') ? undefined : v);
const clampStr = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const finiteOr = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);

/** Validates and rebuilds one incarnation from untrusted file data. Returns null if unusable. */
function cleanImportedIncarnation(raw) {
    const s = raw?.snapshot;
    if (!s || typeof s !== 'object') return null;
    const d = s.desc && typeof s.desc === 'object' ? s.desc : {};
    const desc = {
        description: clampStr(d.description, 200000),
        position: finiteOr(d.position, 0),
        depth: finiteOr(d.depth, 2),
        role: finiteOr(d.role, 0),
        lorebook: clampStr(d.lorebook, 300),
    };
    if (typeof d.title === 'string') desc.title = clampStr(d.title, 300);
    let sections = null;
    if (s.sections && typeof s.sections === 'object') {
        sections = {
            core: clampStr(s.sections.core, 200000),
            sections: (Array.isArray(s.sections.sections) ? s.sections.sections : [])
                .filter((x) => x && typeof x === 'object' && !Array.isArray(x))
                .slice(0, 500)
                .map((x) => {
                    const o = Object.fromEntries(Object.entries(x).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v)).map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 200000) : v]));
                    // Template sections keep their fields (arrays of plain objects).
                    if (Array.isArray(x.fields)) {
                        o.fields = x.fields.slice(0, 200).filter((f) => f && typeof f === 'object' && !Array.isArray(f))
                            .map((f) => Object.fromEntries(Object.entries(f).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v)).map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 200000) : v])));
                    }
                    return o;
                }),
        };
    }
    const variants = s.variants && typeof s.variants === 'object' ? normalizeVariants(s.variants) : null;
    const name = clampStr(s.name || raw.name, 200).trim() || 'Imported persona';
    const portrait = typeof raw.portrait === 'string'
        && raw.portrait.length < TRANSFER_PORTRAIT_MAX_CHARS
        && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(raw.portrait) ? raw.portrait : null;
    const gallery = cleanImportedGallery(s.gallery);
    const inc = { name, desc, sections, variants, portrait, gallery, isOriginal: raw.isOriginal === true || raw.key === MAIN_INC };
    const tag = cleanIncTag(raw.tag);
    if (tag) inc.tag = tag;
    return inc;
}

/**
 * Parses an export file's text. Throws a readable Error if it isn't one.
 * Returns { exportedAt, personas: [{ name, incarnations, match }] } where
 * `match` is the existing persona it would merge into ({ id, name }) or null.
 */
export function parseImportFile(text) {
    if (typeof text !== 'string' || text.length > TRANSFER_MAX_CHARS) throw new Error('That file is too large to import.');
    let data;
    try { data = JSON.parse(text, dropUnsafeKeys); } catch { throw new Error('That file is not valid JSON.'); }
    if (data?.format !== TRANSFER_FORMAT) throw new Error('That is not a Persona Library export file.');
    if (!Number.isInteger(data.version) || data.version < 1) throw new Error('That export file is damaged (no version).');
    if (data.version > TRANSFER_VERSION) throw new Error('That file was made by a newer version of Persona Library. Update the extension and try again.');
    const pu = powerUser();
    const existing = Object.entries(pu.personas ?? {}).map(([id, n]) => ({ id, name: String(typeof n === 'string' ? n : (n?.name ?? id)) }));
    const personas = [];
    for (const raw of Array.isArray(data.personas) ? data.personas : []) {
        const incs = (Array.isArray(raw?.incarnations) ? raw.incarnations : []).map(cleanImportedIncarnation).filter(Boolean).slice(0, 100);
        if (!incs.length) continue;
        if (!incs.some((i) => i.isOriginal)) incs[0].isOriginal = true;
        else { let seen = false; for (const i of incs) { if (i.isOriginal && seen) i.isOriginal = false; else if (i.isOriginal) seen = true; } }
        const name = incs.find((i) => i.isOriginal).name;
        const lower = name.trim().toLowerCase();
        const hit = existing.find((e) => e.id === raw.id) ?? existing.find((e) => e.name.trim().toLowerCase() === lower) ?? null;
        const galleryImages = incs.reduce((n, i) => n + (i.gallery?.images?.length ?? 0), 0);
        personas.push({ name, incarnations: incs, galleryImages, match: hit ? { id: hit.id, name: hit.name } : null });
    }
    if (!personas.length) throw new Error('That file doesn\u2019t contain any personas.');
    return { exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt.slice(0, 40) : '', personas };
}

const snapshotFromImport = (inc, name) => ({
    name,
    desc: structuredClone(inc.desc),
    sections: inc.sections ? structuredClone(inc.sections) : null,
    variants: inc.variants ? structuredClone(inc.variants) : null,
    gallery: null,
});

/** Adds the given imported incarnations to `rec` as parked slots. Rolls back its own files on failure. */
async function addImportedSlots(id, rec, incs) {
    const added = [];
    try {
        for (const inc of incs) {
            // Keep the incarnation's own name exactly as exported \u2014 no "(imported)" or numbering.
            const name = inc.name;
            let portrait = null;
            if (inc.portrait) {
                try {
                    let blob = dataUrlToBlob(inc.portrait);
                    if (!/^image\/(png|jpeg|gif)$/.test(blob.type)) blob = await toPngBlob(blob);
                    portrait = { path: await galleryUploadBlob(`pl-inc_${safeBase(id)}`, blob, id) };
                } catch (e) { console.warn('[PersonaLibrary] imported portrait skipped', e); }
            }
            const key = incUid();
            const snapshot = snapshotFromImport(inc, name);
            if (inc.gallery) snapshot.gallery = await galleryFromImport(inc.gallery, galleryFolderFor(id, `_${key}`));
            const slot = { key, name, snapshot, portrait };
            if (inc.tag) slot.tag = inc.tag;
            rec.slots.push(slot);
            added.push(slot);
        }
    } catch (e) {
        rec.slots = rec.slots.filter((s) => !added.includes(s));
        for (const s of added) await deleteSlotFiles(s);
        throw e;
    }
    return added.length;
}

async function mergeImportedInto(id, p) {
    return galleryEnqueue(id, async () => {
        guardNoGeneration(id);
        const store = incStore();
        let rec = store[id];
        const fresh = !rec;
        if (!rec) {
            rec = { activeKey: MAIN_INC, slots: [{ key: MAIN_INC, name: personaNameOf(id), snapshot: null, portrait: null }] };
            store[id] = rec;
        }
        try {
            const count = await addImportedSlots(id, rec, p.incarnations);
            ctx()?.saveSettingsDebounced?.();
            notifyPersonaUpdated(id);
            return count;
        } catch (e) {
            if (fresh) delete store[id];
            throw e;
        }
    });
}

async function createImportedPersona(p) {
    const original = p.incarnations.find((i) => i.isOriginal) ?? p.incarnations[0];
    const others = p.incarnations.filter((i) => i !== original);
    const id = await createPersona(original.name);
    try {
        await galleryEnqueue(id, async () => {
            writeLive(id, snapshotFromImport(original, original.name));
            // Gallery first: its "current" image, when present, is the best avatar (full quality).
            let avatarBlob = null;
            if (original.gallery) {
                const rec = await galleryFromImport(original.gallery, galleryFolderFor(id));
                if (rec) {
                    galleryStore()[id] = rec;
                    const cur = rec.images.find((x) => x.key === rec.currentKey);
                    if (cur) {
                        try {
                            const r = await fetch(galleryUrl(cur.path), { cache: 'no-cache' });
                            if (r.ok) avatarBlob = await r.blob();
                        } catch (e) { console.warn('[PersonaLibrary] could not read the imported current image', e); }
                    }
                }
            }
            if (!avatarBlob && original.portrait) {
                try { avatarBlob = dataUrlToBlob(original.portrait); } catch (e) { console.warn('[PersonaLibrary] imported portrait skipped', e); }
            }
            if (avatarBlob) {
                try {
                    let blob = avatarBlob;
                    if (!/^image\/(png|jpeg)$/.test(blob.type)) blob = await toPngBlob(blob);
                    await replaceAvatar(id, new File([blob], id, { type: blob.type }));
                } catch (e) { console.warn('[PersonaLibrary] imported portrait skipped', e); }
            }
            if (others.length) {
                const rec = { activeKey: MAIN_INC, slots: [{ key: MAIN_INC, name: original.name, snapshot: null, portrait: null }] };
                if (original.tag) rec.slots[0].tag = original.tag;
                incStore()[id] = rec;
                try {
                    await addImportedSlots(id, rec, others);
                } catch (e) { delete incStore()[id]; throw e; }
            }
            ctx()?.saveSettingsDebounced?.();
        });
    } catch (e) {
        try { await deletePersona(id); } catch (e2) { console.warn('[PersonaLibrary] could not clean up a failed import', e2); }
        throw e;
    }
    return id;
}

/**
 * Applies a parsed file. decisions[i] is 'merge' | 'new' | 'skip' for
 * parsed.personas[i]. Returns { created, merged, added, skipped, failed: [string] }.
 */
export async function importPersonas(parsed, decisions) {
    const res = { created: 0, merged: 0, added: 0, skipped: 0, failed: [] };
    for (let i = 0; i < parsed.personas.length; i++) {
        const p = parsed.personas[i];
        let d = decisions?.[i] ?? 'skip';
        try {
            if (d === 'merge' && (!p.match || !(p.match.id in (powerUser().personas ?? {})))) d = 'new';
            if (d === 'merge') { res.added += await mergeImportedInto(p.match.id, p); res.merged += 1; }
            else if (d === 'new') { await createImportedPersona(p); res.created += 1; }
            else res.skipped += 1;
        } catch (e) {
            console.error('[PersonaLibrary] import failed for', p.name, e);
            res.failed.push(`${p.name}: ${e?.message ?? e}`);
        }
    }
    ctx()?.saveSettingsDebounced?.();
    return res;
}

export const stAdapter = {
    getPersonas,
    getActiveId,
    getSettings,
    saveSettings,
    subscribe,
    setActive,
    updatePersona,
    replaceAvatar,
    duplicatePersona,
    deletePersona,
    getFolders,
    saveFolder,
    deleteFolder,
    setFolderThumbnail,
    clearFolderThumbnail,
    setFolderSortManual,
    setFolderOrder,
    addPersonaToFolder,
    removePersonaFromFolder,
    getPersonaGalleryImages,
    ensurePersonaGallery,
    addPersonaGalleryImages,
    setPersonaGalleryCurrent,
    stepPersonaGallery,
    removePersonaGalleryImage,
    reorderPersonaGalleryImages,
    deletePersonaGallery,
    setPersonaImageBindings,
    setPersonaDefaultImage,
    applyBoundImageForActivePersona,
    getPersonaIncarnations,
    createPersonaIncarnation,
    setPersonaIncarnationTag,
    switchPersonaIncarnation,
    deletePersonaIncarnation,
    createPersona,
    confirm: confirmDialog,
    promptText,
    // Exposed directly (not just via getPersonas()' per-item `image` field)
    // so callers can resolve an avatar URL straight from a raw active-avatar
    // id, the same way SillyTavern's own Extension-QuickPersona always
    // derives its button's image from the live `user_avatar` id itself,
    // independent of whether that avatar has been "named" as a persona.
    // getPersonas() only enumerates power_user.personas (NAMED personas) —
    // the active avatar frequently isn't in there at all for most users, so
    // anything keying off "found in getPersonas()" to decide whether to
    // show an image (quick-switcher.js used to) silently fails for them.
    avatarUrl,
    fallbackImage: avatarThumbFallback,
    getPersonaSections,
    savePersonaSections,
    composeDescription,
    getPersonaVariants,
    savePersonaVariants,
    getReliableCharacterBindings,
    getCurrentCharacterInfo,
    getCharacterBindingId,
    ensureCharacterBindingId,
    getChatBindingId,
    isPersonaLockable,
    isPersonaLocked,
    setPersonaLockState,
    ensureChatBindingId,
    getCurrentChatLabel,
    composeVariants,
    getTokenCount,
    exportPersonas,
    revealInNativeList: (id) => refreshNativePersonaList(id),
    makePersonaIncarnationBase,
    mergePersonaIncarnationIntoBase,
    parseImportFile,
    importPersonas,
};

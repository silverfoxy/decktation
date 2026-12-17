import React, { useEffect, useRef, useState } from "react";
import { DialogButton, Dropdown, Focusable, Navigation, TextField, TextFieldProps, findModuleChild } from "decky-frontend-lib";
import { callable } from "@decky/api";
import { t } from "./i18n";
import { moveEditorFocus, moveEditorKeyFocus } from "./profileEditorNavigation";
import channelLanguages from "../defaults/channel_languages.json";
import languageNames from "./locales/language-names.json";

export const PROFILE_EDITOR_ROUTE = "/decktation/profiles";
export function openProfileEditor() {
    Navigation.Navigate(PROFILE_EDITOR_ROUTE);
    Navigation.CloseSideMenus();
}
type ChatOpenKey = "enter" | "ctrl_enter" | "shift_enter" | "ctrl_shift_enter";
const chatOpenKeyLabels: Record<ChatOpenKey, string> = {
    enter: "Enter",
    ctrl_enter: "Ctrl+Enter",
    shift_enter: "Shift+Enter",
    ctrl_shift_enter: "Ctrl+Shift+Enter",
};
type Profile = {
    hotwords: string[];
    channels: Record<string, string>;
    chat_open_key?: ChatOpenKey | null;
    channel_open_keys?: Record<string, ChatOpenKey | null>;
    channel_triggers: Record<string, string>;
    channel_trigger_language?: string;
    default_channel: string;
    casual_case: boolean;
    chat_send_key?: "enter" | "controller_a" | null;
};
type Preset = { id: string; name: string };
const loadProfile = callable<[game: string], any>("get_profile_editor");
const saveProfile = callable<[game: string, profile: Profile], any>("save_profile_editor");
const getPresets = callable<[], any>("get_presets");
const getActivePreset = callable<[], any>("get_active_preset");
const createProfile = callable<[name: string], any>("create_profile");
const deleteProfile = callable<[game: string], any>("delete_profile");
const title = (channel: string) => channel.replace(/_/g, " ");
const spokenLanguages = Object.entries(languageNames).map(([data, label]) => ({ data, label }));
const localizedChannels: Record<string, Record<string, string[]>> = channelLanguages.localized_channels;
const legacyLanguages: Record<string, { channels: Record<string, string[]> }> = channelLanguages.languages;
// Use raw full-screen controls, rather than Steam's tall quick-access form rows.
function EditorTextField({ label, description, ...props }: TextFieldProps) {
    return <div className="editor-field">
        <div className="editor-label">{label}</div>
        <TextField {...props} aria-label={String(label)} style={{ height: 32, minHeight: 32, padding: "5px 8px", fontSize: 14, lineHeight: "20px", margin: 0 }} />
        {description && <div className="hint">{description}</div>}
    </div>;
}
// Resolve Steam's keyboard styles rather than relying on version-specific hashes.
const keyboardStyles: Record<string, string> = findModuleChild((module: any) =>
    module?.VirtualKeyboardContainer && module?.Keyboard ? module : undefined) || {};
const useSteamKeyboardManager: (() => any) | undefined = findModuleChild((module: any) => {
    if (!module || typeof module !== 'object') return undefined;
    return Object.values(module).find(value => typeof value === 'function' &&
        value.toString().length < 180 && value.toString().includes('?.VirtualKeyboardManager'));
});
const styles = `
.decktation-editor { position:fixed; inset:0; z-index:1; box-sizing:border-box; height:100vh; padding:44px 20px calc(56px + env(safe-area-inset-bottom,0px)); background:#101923; color:#ecf1f6; display:flex; flex-direction:column; gap:10px; font-size:14px; line-height:1.35; overflow:hidden; }
.decktation-editor * { box-sizing:border-box; }
.decktation-editor h1 { font-size:20px; line-height:1.2; margin:0; white-space:nowrap; }
.decktation-editor h2 { font-size:17px; line-height:1.25; margin:0; text-transform:capitalize; }
.decktation-editor .editor-header,.decktation-editor .editor-footer,.decktation-editor .tabs,.decktation-editor .inline { display:flex; align-items:center; gap:8px; min-width:0; }
.decktation-editor .editor-header { flex-shrink:0; justify-content:space-between; background:transparent; padding:0; min-height:36px; }
.decktation-editor .tabs { flex-shrink:0; }
.decktation-editor .profile-picker { display:flex; align-items:center; gap:8px; min-width:0; }
.decktation-editor .profile-picker > span { font-size:12px; color:#aab8c7; white-space:nowrap; }
.decktation-editor .profile-picker > :last-child { width:210px; min-width:0; }
.decktation-editor .profile-picker button,.decktation-editor .profile-picker [role="button"],.decktation-editor .profile-picker select { min-height:32px !important; height:32px !important; padding:4px 8px !important; font-size:14px !important; margin:0 !important; }
.decktation-editor .editor-button { display:block; min-height:32px !important; height:32px; min-width:0 !important; width:auto; margin:0 !important; padding:5px 10px !important; font-size:14px !important; line-height:20px !important; flex-shrink:0; white-space:nowrap; }
.decktation-editor .tabs .editor-button { width:100px; }
.decktation-editor .workspace { display:grid; grid-template-columns:minmax(210px,30%) minmax(0,1fr); gap:12px; min-height:0; flex:1; }
.decktation-editor .channel-list,.decktation-editor .details { min-height:0; min-width:0; padding:12px; border-radius:6px; background:#1b2836; }
.decktation-editor .channel-list { display:flex; flex-direction:column; gap:8px; overflow:hidden; }
.decktation-editor .channel-list > :not(.channel-rows) { flex-shrink:0; }
.decktation-editor .channel-rows { flex:1; overflow-y:auto; min-height:0; }
.decktation-editor .channel-row { margin:0 0 3px; border-left:3px solid transparent; }
.decktation-editor .channel-row.selected { border-color:#66c0f4; background:#263f53; }
.decktation-editor .channel-row .editor-button { width:100%; text-align:left; border-radius:3px; }
.decktation-editor .channel-label { display:flex; justify-content:space-between; align-items:center; gap:10px; width:100%; text-transform:capitalize; }
.decktation-editor .channel-label > span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.decktation-editor code { color:#9cc7e3; text-transform:none; font-size:13px; }
.decktation-editor .details { overflow-y:auto; }
.decktation-editor .details,.decktation-editor .keywords { scrollbar-gutter:stable; }
.decktation-editor .details[data-editor-editing="true"],.decktation-editor .keywords[data-editor-editing="true"] { padding-bottom:var(--editor-keyboard-padding,0px); scroll-padding-top:10px; }
.decktation-editor .details::-webkit-scrollbar,.decktation-editor .keywords::-webkit-scrollbar { width:8px; }
.decktation-editor .details::-webkit-scrollbar-thumb,.decktation-editor .keywords::-webkit-scrollbar-thumb { background:#60788a; border-radius:4px; }
.decktation-editor .details-body { display:flex; flex-direction:column; gap:12px; }
.decktation-editor .editor-field { display:flex; flex-direction:column; gap:4px; min-width:0; }
.decktation-editor .editor-label { font-size:13px; color:#cdd7e2; line-height:18px; }
.decktation-editor .editor-field input { width:100%; min-width:0; height:32px !important; min-height:32px !important; margin:0 !important; padding:5px 8px !important; font-size:14px !important; line-height:20px !important; background:#101923 !important; color:#ecf1f6 !important; border:1px solid #53687c !important; border-radius:4px; }
.decktation-editor .field { margin:0; }
.decktation-editor .trigger-section { display:flex; flex-direction:column; gap:8px; }
.decktation-editor .trigger-section .inline { align-items:flex-end; }
.decktation-editor .inline .editor-field { flex:1; }
.decktation-editor .chat-open-key { flex:1; min-width:0; max-width:240px; }
.decktation-editor .chat-open-key > * { width:100%; min-width:0; }
.decktation-editor .editor-button.chat-modifier { background:#374250 !important; color:#e3e8ee !important; border:1px solid #637286; }
.decktation-editor .editor-button.chat-modifier.is-active { background:#66c0f4 !important; color:#102334 !important; border-color:#9ddcff; font-weight:700; }
.decktation-editor .editor-button.chat-modifier:focus-visible { outline:2px solid #fff; outline-offset:2px; }
.decktation-editor .editor-button.chat-modifier:disabled { opacity:.45; }
.decktation-editor .chips { display:flex; flex-wrap:wrap; gap:6px; margin:0; }
.decktation-editor .hint { color:#aab8c7; font-size:12px; line-height:1.4; margin:0; }
.decktation-editor .editor-footer { flex-shrink:0; border-top:1px solid #344659; padding-top:8px; justify-content:space-between; min-height:40px; }
.decktation-editor .editor-footer [role="alert"],.decktation-editor .editor-footer [role="status"] { flex:1; min-width:0; text-align:center; }
.decktation-editor .keywords { flex:1; min-height:0; overflow-y:auto; background:#1b2836; padding:16px; border-radius:6px; display:flex; flex-direction:column; gap:12px; }
.decktation-editor .notice { padding:10px; background:#354557; border-radius:6px; flex-shrink:0; }
.decktation-editor .error { color:#ffb7b7; font-size:12px; }
@media (max-width:850px) { .decktation-editor { padding:36px 12px calc(56px + env(safe-area-inset-bottom,0px)); gap:8px; } .decktation-editor h1 { font-size:18px; } .decktation-editor .profile-picker > span { display:none; } .decktation-editor .profile-picker > :last-child { width:190px; } .decktation-editor .tabs .editor-button { width:88px; } .decktation-editor .channel-list,.decktation-editor .details { padding:10px; } }
`;

export function ProfileEditor() {
    const [game, setGame] = useState("");
    const [presets, setPresets] = useState<Preset[]>([]);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [transcriptionLanguage, setTranscriptionLanguage] = useState("auto");
    const [selected, setSelected] = useState("");
    const [tab, setTab] = useState<"channels" | "keywords" | "sending">("channels");
    const [canDelete, setCanDelete] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [activeGame, setActiveGame] = useState("");
    const [creatingProfile, setCreatingProfile] = useState(false);
    const [profileName, setProfileName] = useState("");
    const [search, setSearch] = useState("");
    const [newChannel, setNewChannel] = useState("");
    const [addingChannel, setAddingChannel] = useState(false);
    const [trigger, setTrigger] = useState("");
    const [keyword, setKeyword] = useState("");
    const [busy, setBusy] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [pendingAction, setPendingAction] = useState<{ game?: string } | null>(null);
    const keyboardManager = useSteamKeyboardManager?.();
    const details = useRef<HTMLDivElement>(null);
    const editor = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const root = editor.current;
        if (!root) return;
        const document = root.ownerDocument;
        const window = document.defaultView!;
        let frame = 0;
        let input: HTMLElement | null = null;
        let keyboardVisible = !!keyboardManager?.IsShowingVirtualKeyboard?.Value;
        const initialViewportHeight = window.visualViewport?.height ?? window.innerHeight;
        let adjustedPane: HTMLElement | null = null;
        let originalScroll = 0;
        const restore = () => {
            if (!adjustedPane) return;
            adjustedPane.removeAttribute('data-editor-editing');
            adjustedPane.style.removeProperty('--editor-keyboard-padding');
            adjustedPane.scrollTop = originalScroll;
            adjustedPane = null;
        };
        const revealInput = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                if (!input || !root.contains(input)) { restore(); return; }
                const pane = input.closest<HTMLElement>('.details, .keywords');
                if (!pane) { restore(); return; }
                let visibleBottom = window.innerHeight;
                let measuredKeyboard = false;
                for (const className of [keyboardStyles.Keyboard]) {
                    if (!className) continue;
                    for (const keyboard of Array.from(document.getElementsByClassName(className))) {
                        const bounds = keyboard.getBoundingClientRect();
                        if (bounds.height > 0 && bounds.width > 0 && bounds.bottom > 0 && bounds.top < window.innerHeight &&
                            getComputedStyle(keyboard).visibility !== 'hidden') {
                            visibleBottom = Math.min(visibleBottom, Math.max(0, bounds.top)); measuredKeyboard = true;
                        }
                    }
                }
                // Steam may render the keyboard in another window. Only reserve
                // fallback space when its own manager confirms it is open.
                if (keyboardVisible && !measuredKeyboard) visibleBottom = Math.min(visibleBottom, window.innerHeight * 0.45);
                // Use a viewport reduction only after mount; Steam's initial
                // visual viewport can describe an unrelated overlay.
                const viewport = window.visualViewport;
                const viewportReduced = !!viewport && initialViewportHeight - viewport.height > 100;
                if (viewportReduced && viewport)
                    visibleBottom = Math.min(visibleBottom, viewport.offsetTop + viewport.height);
                if (visibleBottom >= window.innerHeight && !viewportReduced) { restore(); return; }
                const bottom = input.getBoundingClientRect().bottom;
                const limit = Math.min(visibleBottom, pane.getBoundingClientRect().bottom) - 40;
                if (bottom <= limit) return;
                if (adjustedPane !== pane) { restore(); adjustedPane = pane; originalScroll = pane.scrollTop; }
                const padding = `${Math.ceil(window.innerHeight - visibleBottom + input.offsetHeight + 80)}px`;
                if (pane.style.getPropertyValue('--editor-keyboard-padding') !== padding)
                    pane.style.setProperty('--editor-keyboard-padding', padding);
                if (!pane.hasAttribute('data-editor-editing')) pane.setAttribute('data-editor-editing', 'true');
                pane.scrollTop += Math.ceil(bottom - limit);
            });
        };
        const keyboardSubscription = keyboardManager?.IsShowingVirtualKeyboard?.Subscribe((visible: boolean) => {
            keyboardVisible = visible;
            revealInput();
        });
        const resize = revealInput;
        const observer = new MutationObserver(revealInput);
        observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
        const onFocus = (event: FocusEvent) => {
            const target = event.target as HTMLElement;
            restore();
            input = target.matches('input, textarea') ? target : null;
            revealInput();
        };
        const onDirection = (event: Event) => {
            if (moveEditorFocus(root, (event as CustomEvent).detail.button, event.target)) {
                event.preventDefault(); event.stopPropagation();
            }
        };
        const onKey = (event: KeyboardEvent) => {
            if (moveEditorKeyFocus(root, event)) { event.preventDefault(); event.stopPropagation(); }
        };
        root.addEventListener('vgp_ondirection', onDirection, true);
        root.addEventListener('keydown', onKey, true);
        root.addEventListener('focusin', onFocus);
        window.addEventListener('resize', resize);
        window.visualViewport?.addEventListener('resize', resize);
        window.visualViewport?.addEventListener('scroll', resize);
        return () => {
            keyboardSubscription?.Unsubscribe?.();
            observer.disconnect();
            cancelAnimationFrame(frame);
            restore();
            root.removeEventListener('vgp_ondirection', onDirection, true);
            root.removeEventListener('keydown', onKey, true);
            root.removeEventListener('focusin', onFocus);
            window.removeEventListener('resize', resize);
            window.visualViewport?.removeEventListener('resize', resize);
            window.visualViewport?.removeEventListener('scroll', resize);
        };
    }, [keyboardManager]);
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        Promise.all([getPresets(), getActivePreset()]).then(([result, active]) => {
            if (!mounted.current) return;
            if (!result.success || !active.success) { setError(result.error || active.error); return; }
            setPresets(result.presets);
            setGame(active.game); setActiveGame(active.game);
        }).catch(error => { if (mounted.current) setError(String(error)); });
        return () => { mounted.current = false; };
    }, []);
    useEffect(() => {
        if (!game) return;
        let active = true;
        setCanDelete(false);
        setProfile(null); setError(""); setMessage(""); setDirty(false); setSearch("");
        setTrigger(""); setKeyword(""); setNewChannel(""); setAddingChannel(false);
        loadProfile(game).then(result => {
            if (!active) return;
            if (!result.success) { setError(result.error); return; }
            setCanDelete(!!result.can_delete);
            setTranscriptionLanguage(result.transcription_language || "auto");
            const loaded = result.profile;
            setProfile({ ...loaded, hotwords: Array.isArray(loaded.hotwords) ? loaded.hotwords : loaded.hotwords ? [loaded.hotwords] : [] });
            setSelected(loaded.default_channel);
        }).catch(error => { if (active) setError(String(error)); });
        return () => { active = false; };
    }, [game]);
    function update(next: Profile) { setProfile(next); setDirty(true); setMessage(""); setError(""); }
    const channelOpenKey = profile?.channel_open_keys?.[selected];
    const effectiveOpenKey = channelOpenKey === undefined
        ? (profile?.chat_open_key === undefined ? "enter" : profile.chat_open_key)
        : channelOpenKey;
    const hasCtrl = effectiveOpenKey === "ctrl_enter" || effectiveOpenKey === "ctrl_shift_enter";
    const hasShift = effectiveOpenKey === "shift_enter" || effectiveOpenKey === "ctrl_shift_enter";
    function setChannelOpenKey(key: ChatOpenKey | null | undefined) {
        if (!profile) return;
        const keys = { ...profile.channel_open_keys };
        if (key === undefined) delete keys[selected];
        else keys[selected] = key;
        update({ ...profile, channel_open_keys:keys });
    }
    function setChatModifiers(ctrl: boolean, shift: boolean) {
        const key: ChatOpenKey = ctrl ? (shift ? "ctrl_shift_enter" : "ctrl_enter")
            : (shift ? "shift_enter" : "enter");
        setChannelOpenKey(key);
    }
    function leave(nextGame?: string) {
        if (busy) return;
        if (dirty || trigger.trim() || keyword.trim() || newChannel.trim()) { setPendingAction(nextGame ? { game: nextGame } : {}); return; }
        if (nextGame) setGame(nextGame); else Navigation.NavigateBack();
    }
    async function save() {
        if (!profile) return;
        if (trigger.trim() || keyword.trim() || newChannel.trim()) { setError(t("Add or clear the text you entered before saving.")); return; }
        setBusy(true); setError("");
        try {
            const channels = Object.fromEntries(Object.entries(profile.channels as Profile["channels"]).map(([key, command]) => {
                const prefix = command.trim();
                return [key, prefix && !/^[@$#%&]$/.test(prefix) ? prefix + " " : prefix];
            }));
            const result = await saveProfile(game, { ...profile, channels });
            if (!mounted.current) return;
            if (!result.success) throw new Error(result.error);
            setProfile({ ...profile, channels }); setDirty(false); setMessage(t("Saved"));
        } catch (error) { if (mounted.current) setError(String(error)); }
        finally { if (mounted.current) setBusy(false); }
    }
    const pending = pendingAction !== null;
    const disabled = busy || pending || creatingProfile || confirmDelete;
    const filtered = profile ? Object.keys(profile.channels).filter(channel =>
        `${title(channel)} ${profile.channels[channel]} ${Object.entries(profile.channel_triggers).filter(([, value]) => value === channel).map(([key]) => key).join(" ")}`.toLowerCase().includes(search.toLowerCase())) : [];
    const aliases = profile ? Object.entries(profile.channel_triggers).filter(([, channel]) => channel === selected).map(([phrase]) => phrase) : [];
    const triggerLanguage = profile?.channel_trigger_language || "auto";
    const effectiveLanguage = triggerLanguage === "auto" ? transcriptionLanguage : triggerLanguage;
    const builtInTriggers = localizedChannels[effectiveLanguage]?.[selected]
        ?? channelLanguages.enabled_languages.flatMap(language => legacyLanguages[language]?.channels[selected] || []);
    const navigate = (event: any) => {
        if (!busy && editor.current && moveEditorFocus(editor.current, event.detail.button, event.target)) {
            event.preventDefault(); event.stopPropagation();
        }
    };
    return <Focusable ref={editor} className="decktation-editor" flow-children="column" onGamepadDirection={navigate} onCancel={(event: any) => { event.stopPropagation(); event.preventDefault(); if (busy) return; if (confirmDelete) setConfirmDelete(false); else if (pending) setPendingAction(null); else if (creatingProfile) setCreatingProfile(false); else leave(); }} onCancelActionDescription={t("Back")}>
        <style>{styles}</style>
        <Focusable className="editor-header" role="banner" flow-children="row" data-nav-row><h1>{t("Game profiles")}</h1>
            <Focusable className="tabs" flow-children="row" data-nav-row><DialogButton className="editor-button" disabled={disabled} onClick={() => setTab("channels")}>{tab === "channels" ? "● " : ""}{t("Channels")}</DialogButton>
                <DialogButton className="editor-button" disabled={disabled} onClick={() => setTab("keywords")}>{tab === "keywords" ? "● " : ""}{t("Keywords")}</DialogButton>
                <DialogButton className="editor-button" disabled={disabled} onClick={() => setTab("sending")}>{tab === "sending" ? "● " : ""}{t("Sending")}</DialogButton></Focusable>
            <div className="profile-picker"><span>{t("Game profile")}</span><Dropdown menuLabel={t("Game profile")} rgOptions={presets.map(preset => ({ data:preset.id, label:t(preset.name) }))} selectedOption={game} disabled={disabled}
                onChange={option => { if (String(option.data) !== game) leave(String(option.data)); }} /></div></Focusable>
        {confirmDelete && <Focusable className="notice" role="alertdialog" aria-label={t("Delete profile")}>
            <div>{t('Delete profile "{name}" and all its settings? Unsaved changes will also be lost.', { name: presets.find(preset => preset.id === game)?.name || game })}</div>
            <Focusable className="inline" flow-children="row" data-nav-row>
                <DialogButton className="editor-button" autoFocus disabled={busy} onClick={() => setConfirmDelete(false)}>{t("Cancel")}</DialogButton>
                <DialogButton className="editor-button" disabled={busy} onClick={async () => {
                    setBusy(true); setError("");
                    try {
                        const result = await deleteProfile(game);
                        if (!result.success) { setError(t(result.error)); return; }
                        setPresets(current => current.filter(preset => preset.id !== game));
                        setGame(result.active_game); setActiveGame(result.active_game); setConfirmDelete(false);
                    } catch (error) { setError(String(error)); } finally { setBusy(false); }
                }}>{t("Delete profile")}</DialogButton>
            </Focusable>
        </Focusable>}
        {creatingProfile && <Focusable className="notice" flow-children="column">
            <EditorTextField label={t("New profile name")} autoFocus value={profileName} disabled={busy} onChange={event => setProfileName(event.target.value)} />
            <Focusable className="inline" flow-children="row" data-nav-row>
                <DialogButton className="editor-button" disabled={busy || !profileName.trim()} onClick={async () => {
                    setBusy(true); setError("");
                    try {
                        const result = await createProfile(profileName.trim());
                        if (!result.success) { setError(result.error); return; }
                        setPresets(current => [...current, { id: result.id, name: result.name }]);
                        setGame(result.id); setTab("channels"); setCreatingProfile(false); setProfileName("");
                    } catch (error) { setError(String(error)); } finally { setBusy(false); }
                }}>{t("Create profile")}</DialogButton>
                <DialogButton className="editor-button" disabled={busy} onClick={() => setCreatingProfile(false)}>{t("Cancel")}</DialogButton>
            </Focusable>
        </Focusable>}
        {pending && <Focusable className="notice" role="alertdialog" aria-label={t("Unsaved changes")}>
            <div>{t("Discard unsaved changes?")}</div><Focusable className="inline" flow-children="row" data-nav-row>
                <DialogButton className="editor-button" onClick={() => setPendingAction(null)}>{t("Keep editing")}</DialogButton>
                <DialogButton className="editor-button" onClick={() => { const next = pendingAction?.game; setPendingAction(null); if (next) setGame(next); else Navigation.NavigateBack(); }}>{t("Discard changes")}</DialogButton>
            </Focusable></Focusable>}
        {!profile && <div role="status">{error || t("Loading...")}</div>}
        {profile && tab === "sending" && <Focusable className="keywords" flow-children="column">
            <h2>{t("Sending")}</h2>
            <Focusable className="inline" flow-children="row" data-nav-row>
                <span>{t("Spoken channel language")}</span>
                <Dropdown menuLabel={t("Spoken channel language")} disabled={disabled}
                    rgOptions={[{ data:"auto", label:t("Follow transcription language") }, ...spokenLanguages]}
                    selectedOption={triggerLanguage}
                    onChange={option => update({ ...profile, channel_trigger_language: String(option.data) })} />
            </Focusable>
            {effectiveLanguage === "auto" && <p className="hint">{t("Auto Detect matches channel phrases across all supported languages.")}</p>}
            <Focusable className="inline" flow-children="row" data-nav-row>
            <span>{t("Submit chat with")}</span>
            <Dropdown menuLabel={t("Submit chat with")} disabled={disabled}
                selectedOption={profile.chat_send_key === null ? "none" : profile.chat_send_key || "enter"}
                rgOptions={[{ data:"enter", label:t("Enter") }, { data:"controller_a", label:t("Controller A") }, { data:"none", label:t("Do not submit") }]}
                onChange={option => update({ ...profile, chat_send_key:option.data === "none" ? null : option.data as "enter" | "controller_a" })} />
            </Focusable>
            <p className="hint">{t("Applies to this profile. Manual send still leaves chat unsent.")}</p>
            <Focusable className="inline" flow-children="row" data-nav-row>
                <span>{t("Casual chat formatting")}</span>
                <Dropdown menuLabel={t("Casual chat formatting")} disabled={disabled}
                    selectedOption={profile.casual_case ? "on" : "off"}
                    rgOptions={[{ data:"on", label:t("On") }, { data:"off", label:t("Off") }]}
                    onChange={option => update({ ...profile, casual_case:option.data === "on" })} />
            </Focusable>
            <p className="hint">{t("Lowercase the first letter and remove automatic trailing periods. Turn off to preserve transcription capitalization and punctuation.")}</p>
        </Focusable>}
        {profile && tab === "channels" && <Focusable className="workspace" flow-children="row">
            <Focusable className="channel-list" flow-children="column" onGamepadDirection={navigate}><EditorTextField label={t("Search channels")} value={search} disabled={disabled} onChange={event => setSearch(event.target.value)} />
                <Focusable flow-children="column" onGamepadDirection={navigate} className="channel-rows" aria-label={t("Channel list")}>
                    {filtered.map(channel => <div key={channel} className={`channel-row ${selected === channel ? "selected" : ""}`}>
                        <DialogButton className="editor-button" disabled={disabled} onClick={() => {
                            if (trigger.trim()) { setError(t("Add or clear the spoken trigger before selecting another channel.")); return; }
                            setSelected(channel); setError("");
                            (details.current?.querySelector('input, button, [role="button"]') as HTMLElement | null)?.focus();
                        }}><span className="channel-label"><span>{title(channel)}{profile.default_channel === channel ? " ★" : ""}</span><code>{profile.channels[channel].trim() || t("Text only")}</code></span></DialogButton>
                    </div>)}
                    {!filtered.length && <p className="hint">{t("No matching channels")}</p>}
                </Focusable>
                {!addingChannel && <DialogButton className="editor-button" disabled={disabled} onClick={() => setAddingChannel(true)}>{t("Add channel")}</DialogButton>}
                {addingChannel && <><EditorTextField label={t("New channel name")} value={newChannel} disabled={disabled} onChange={event => setNewChannel(event.target.value)} />
                <DialogButton className="editor-button" disabled={disabled || !/^[a-z][a-z0-9_]{0,39}$/.test(newChannel) || newChannel in profile.channels || Object.keys(profile.channels).length >= 40}
                    onClick={() => {
                        if (trigger.trim()) { setError(t("Add or clear the spoken trigger before adding a channel.")); return; }
                        if (profile.channel_triggers[title(newChannel)]) { setError(t("This name is already a spoken trigger for another channel.")); return; }
                        update({ ...profile, channels:{ ...profile.channels, [newChannel]:"" }, channel_triggers:{ ...profile.channel_triggers, [title(newChannel)]:newChannel } });
                        setSelected(newChannel); setSearch(""); setNewChannel(""); setAddingChannel(false);
                    }}>{t("Add channel")}</DialogButton>
                <div className="hint">{t("Use lowercase letters, numbers, or underscores. Start with a letter.")}</div>
                <DialogButton className="editor-button" disabled={disabled} onClick={() => { setAddingChannel(false); setNewChannel(""); }}>{t("Cancel")}</DialogButton></>}
            </Focusable>
            <Focusable className="details" flow-children="column" onGamepadDirection={navigate}><Focusable ref={details} className="details-body" flow-children="column"><h2>{title(selected)}</h2>
                <div className="field"><EditorTextField label={t("Chat command")} value={profile.channels[selected] || ""} disabled={disabled}
                    description={t('Include a space after the chat command, for example "/p ". Leave empty to type without a channel command.')}
                    onChange={event => update({ ...profile, channels:{ ...profile.channels, [selected]:event.target.value } })} /></div>
                <Focusable className="inline" flow-children="row" data-nav-row>
                    <span>{t("Open chat with")}</span>
                    <div className="chat-open-key">
                        <Dropdown menuLabel={t("Open chat with")} disabled={disabled}
                            selectedOption={channelOpenKey === undefined ? "default" : channelOpenKey === null ? "none" : "enter"}
                            rgOptions={[
                                { data:"default", label:`${t("Profile default")} (${t(profile.chat_open_key === null
                                    ? "None (chat already open)" : chatOpenKeyLabels[profile.chat_open_key ?? "enter"] ?? profile.chat_open_key)})` },
                                { data:"enter", label:t("Enter") },
                                { data:"none", label:t("None (chat already open)") },
                            ]}
                            onChange={option => {
                                if (option.data === "default") setChannelOpenKey(undefined);
                                else if (option.data === "none") setChannelOpenKey(null);
                                else setChatModifiers(hasCtrl, hasShift);
                            }} />
                    </div>
                    <DialogButton className={`editor-button chat-modifier${hasCtrl ? " is-active" : ""}`} aria-pressed={hasCtrl}
                        disabled={disabled || effectiveOpenKey === null}
                        onClick={() => setChatModifiers(!hasCtrl, hasShift)}>
                        {hasCtrl ? "✓ " : ""}{t("Ctrl")}
                    </DialogButton>
                    <DialogButton className={`editor-button chat-modifier${hasShift ? " is-active" : ""}`} aria-pressed={hasShift}
                        disabled={disabled || effectiveOpenKey === null}
                        onClick={() => setChatModifiers(hasCtrl, !hasShift)}>
                        {hasShift ? "✓ " : ""}{t("Shift")}
                    </DialogButton>
                </Focusable>
                <div className="field"><DialogButton className="editor-button" disabled={disabled || profile.default_channel === selected}
                    onClick={() => update({ ...profile, default_channel:selected })}>{profile.default_channel === selected ? "★ " : "☆ "}{t("Use as default channel")}</DialogButton></div>
                <div className="trigger-section"><h2>{t("Additional spoken triggers")}</h2>
                <p className="hint">{builtInTriggers.length
                    ? t("Trigger examples: {triggers}", {triggers: builtInTriggers.join(" · ")})
                    : t("Say a trigger before your message to select this channel. Built-in language triggers remain available.")}</p>
                <Focusable className="chips" flow-children="row" data-nav-row>{aliases.map(phrase => <DialogButton className="editor-button" key={phrase} disabled={disabled} onClick={() => {
                    const next = { ...profile.channel_triggers }; delete next[phrase]; update({ ...profile, channel_triggers:next });
                }}>{t("Remove trigger")}: {phrase} ×</DialogButton>)}</Focusable>
                <Focusable className="inline" flow-children="row" data-nav-row><EditorTextField label={t("New spoken trigger")} value={trigger} disabled={disabled} onChange={event => setTrigger(event.target.value)} />
                <DialogButton className="editor-button" disabled={disabled || !trigger.trim()} onClick={() => {
                    const phrase = trigger.trim().toLowerCase();
                    if (phrase in profile.channel_triggers && profile.channel_triggers[phrase] !== selected) { setError(t("Each spoken trigger must belong to one channel.")); return; }
                    update({ ...profile, channel_triggers:{ ...profile.channel_triggers, [phrase]:selected } }); setTrigger("");
                }}>{t("Add trigger")}</DialogButton></Focusable></div>
            </Focusable></Focusable>
        </Focusable>}
        {profile && tab === "keywords" && <Focusable className="keywords" flow-children="column"><h2>{t("Recognition keywords")}</h2>
            <p className="hint">{t("Names and game terms that help Whisper recognize speech. These hints apply to every channel in this game profile.")}</p>
            <Focusable className="inline" flow-children="row" data-nav-row><EditorTextField label={t("New keyword")} value={keyword} disabled={disabled} onChange={event => setKeyword(event.target.value)} />
                <DialogButton className="editor-button" disabled={disabled || !keyword.trim() || profile.hotwords.length >= 100} onClick={() => {
                    const word = keyword.trim(); if (!profile.hotwords.includes(word)) update({ ...profile, hotwords:[...profile.hotwords, word] }); setKeyword("");
                }}>{t("Add keyword")}</DialogButton></Focusable>
            <Focusable className="chips" flow-children="row" data-nav-row>{profile.hotwords.map((word, index) => <DialogButton className="editor-button" key={`${index}-${word}`} disabled={disabled}
                onClick={() => update({ ...profile, hotwords:profile.hotwords.filter((_, position) => position !== index) })}>{t("Remove keyword")}: {word} ×</DialogButton>)}</Focusable>
            {!profile.hotwords.length && <p className="hint">{t("No custom keywords yet. Add character names, places, or unusual game terms.")}</p>}
        </Focusable>}
        <Focusable className="editor-footer" role="contentinfo" flow-children="row" data-nav-row><DialogButton className="editor-button" disabled={disabled || !profile} onClick={() => {
            if (dirty) { setError(t("Save or discard your changes before creating a profile.")); return; }
            setCreatingProfile(true); setError("");
        }}>{t("New profile")}</DialogButton>
            {canDelete && <DialogButton className="editor-button" disabled={disabled} onClick={() => {
                if (game === activeGame) { setError(t("Switch to another active profile in Mode before deleting this profile.")); return; }
                setConfirmDelete(true); setError("");
            }}>{t("Delete profile")}</DialogButton>}
            <DialogButton className="editor-button" disabled={busy || confirmDelete} onClick={() => leave()}>{t("Back")}</DialogButton>
            <div role={error ? "alert" : "status"} className={error ? "error" : "hint"}>{error || (dirty ? t("Unsaved changes") : message)}</div>
            <DialogButton className="editor-button" disabled={disabled || !profile || !dirty} onClick={save}>{busy ? t("Saving...") : t("Save changes")}</DialogButton></Focusable>
    </Focusable>;
}

// Full-app backup: zips all conversations + settings into a .zip download via JSZip,
// and restore parsing back through storage/importConversation helpers.
import { listConversations, loadSettings, saveSettings, getConversation, saveConversation } from "./storage";
import { safeName } from "./exportMd";
import { conversationFrom } from "./importConversation";
import type { Settings } from "./storage";
import JSZip from "jszip";

function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => void URL.revokeObjectURL(url), 3000);
}

function applySettingsObject(data: unknown): boolean {
  if (typeof data !== "object" || data === null) {
    return false;
  }
  const obj = data as Record<string, unknown>;
  const current: Record<string, unknown> = { ...loadSettings() };
  let changed = false;
  for (const key of Object.keys(current)) {
    const value = obj[key];
    if (value !== undefined && typeof value === typeof current[key]) {
      current[key] = value;
      changed = true;
    }
  }
  if (changed) {
    void saveSettings(current as unknown as Settings);
  }
  return changed;
}

type RestoreResult = {
  message: string;
  chatsChanged: boolean;
  settingsRestored: boolean;
};

async function importSingleJson(raw: string): Promise<RestoreResult> {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { message: "That file isn't valid JSON.", chatsChanged: false, settingsRestored: false };
  }
  const record = conversationFrom(data);
  if (record != null) {
    const existing = await getConversation(record.id);
    if (existing != null) {
      return { message: "A conversation with this id already exists - not imported.", chatsChanged: false, settingsRestored: false };
    }
    const saved = await saveConversation(record);
    return {
      message: saved ? "Conversation imported." : "Could not save the imported conversation.",
      chatsChanged: saved,
      settingsRestored: false,
    };
  }
  if (applySettingsObject(data)) {
    return { message: "Settings restored.", chatsChanged: false, settingsRestored: true };
  }
  return { message: "That JSON wasn't a conversation or settings.", chatsChanged: false, settingsRestored: false };
}

export async function downloadChatsZip(): Promise<boolean> {
  const all = await listConversations();
  if (all.length === 0) {
    return false;
  }
  const zip = JSZip();
  for (const record of all) {
    void zip.file(`${safeName(record.title)}_${record.id}.json`, JSON.stringify(record, null, 2));
  }
  void zip.generateAsync({ type: "blob" }).then(
    (blob) => {
      downloadBlob(blob as Blob, "thy-local-chat-conversations.zip");
    },
    () => void 0,
  );
  return true;
}

export function downloadSettingsJson(): void {
  const blob = new Blob([JSON.stringify(loadSettings(), null, 2)], { type: "application/json" });
  downloadBlob(blob, "thy-local-chat-settings.json");
}

export async function downloadBundleZip(): Promise<void> {
  const all = await listConversations();
  const zip = JSZip();
  for (const record of all) {
    void zip.file(`${safeName(record.title)}_${record.id}.json`, JSON.stringify(record, null, 2));
  }
  zip.file("settings.json", JSON.stringify(loadSettings(), null, 2));
  void zip.generateAsync({ type: "blob" }).then(
    (blob) => {
      downloadBlob(blob as Blob, "thy-local-chat-backup.zip");
    },
    () => void 0,
  );
}

export async function restoreBackupFile(file: File): Promise<RestoreResult> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".zip")) {
    let zip = JSZip();
    try {
      zip = await JSZip.loadAsync(await file.arrayBuffer());
    } catch {
      return { message: "That zip could not be read.", chatsChanged: false, settingsRestored: false };
    }
    let settingsRestored = false;
    let imported = 0;
    let duplicates = 0;
    for (const key of Object.keys(zip.files)) {
      const entry = zip.files[key];
      if (entry.dir) {
        continue;
      }
      const text = await entry.async("string");
      if (key === "settings.json") {
        try {
          if (applySettingsObject(JSON.parse(text))) {
            settingsRestored = true;
          }
        } catch {
          void 0;
        }
        continue;
      }
      let data: unknown;
      try {
        data = JSON.parse(text);
      } catch {
        continue;
      }
      const record = conversationFrom(data);
      if (record === null) {
        continue;
      }
      const existing = await getConversation(record.id);
      if (existing != null) {
        duplicates = duplicates + 1;
        continue;
      }
      const saved = await saveConversation(record);
      if (saved) {
        imported = imported + 1;
      }
    }
    const parts: string[] = [];
    if (settingsRestored) {
      parts.push("Settings restored");
    }
    if (imported > 0) {
      parts.push(`Imported ${imported} conversation(s)`);
    }
    if (duplicates > 0) {
      parts.push(`${duplicates} skipped (id already exists)`);
    }
    if (parts.length === 0) {
      parts.push("Nothing usable found in that zip");
    }
    return { message: parts.join(" · "), chatsChanged: imported > 0, settingsRestored: settingsRestored };
  }
  if (name.endsWith(".json")) {
    return await importSingleJson(await file.text());
  }
  return { message: "That file type isn't supported.", chatsChanged: false, settingsRestored: false };
}

// Settings card for backup: triggers lib/backup.ts zip download of all data with
// progress/result reporting via callbacks.
import { FileDown } from "lucide-react";
import type { ReactNode } from "react";
import { DropFile } from "../../components/global/DropFile";
import { downloadChatsZip, downloadSettingsJson, downloadBundleZip } from "../../lib/backup";
import { Section, secondaryButton } from "./SettingsPrimitives";

export function SettingsBackupCard(props: {
  notify: (text: string, icon: ReactNode, tone: string) => void;
  restore: (file: File) => void;
}) {
  return (
    <Section id="backup" title="Backup & restore" description="Download your chats and settings, or restore them from a file.">
      <div className="flex flex-wrap gap-2">
        <button
          className={secondaryButton}
          type="button"
          onClick={() => {
            void downloadChatsZip().then(
              (exported) => {
                if (exported) {
                  props.notify("Chats exported (.zip)", <FileDown className="size-4" />, "ok");
                }
              },
              () => void 0,
            );
          }}
        >
          <FileDown className="size-4" />
          Download chats (.zip)
        </button>
        <button
          className={secondaryButton}
          type="button"
          onClick={() => {
            downloadSettingsJson();
            props.notify("Settings exported (.json)", <FileDown className="size-4" />, "ok");
          }}
        >
          <FileDown className="size-4" />
          Download settings (.json)
        </button>
        <button
          className={secondaryButton}
          type="button"
          onClick={() => {
            void downloadBundleZip().then(
              () => {
                props.notify("Everything exported (.zip)", <FileDown className="size-4" />, "ok");
              },
              () => void 0,
            );
          }}
        >
          <FileDown className="size-4" />
          Download everything (.zip)
        </button>
      </div>
      <DropFile label="Drop a backup file here" onFile={props.restore} />
      <p className="text-xs text-muted">
        Accepts thy-local-chat-settings.json, a single chat .json, or thy-local-chat-backup.zip. Chats whose id already exists are skipped.
      </p>
    </Section>
  );
}

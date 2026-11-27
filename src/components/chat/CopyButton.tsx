// Click-to-copy button: copies given text via clipboard and flashes a check icon
// for COPIED_FLASH_MS after a successful copy. Used by MessageRenderer for answers.
import { useState } from "react";
import { Check, Copy } from "lucide-react";

const COPIED_FLASH_MS = 2000;

export function CopyButton(props: { text: string; className?: string; iconClassName?: string; ariaLabel?: string }) {
  const [copied, setCopied] = useState(false);
  const className =
    props.className ??
    "flex w-fit cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs text-muted transition-colors hover:bg-hover hover:text-foreground";
  const iconClassName = props.iconClassName ?? "size-3.5";
  const ariaLabel = props.ariaLabel ?? "Copy message";

  return (
    <button
      className={className}
      type="button"
      aria-label={ariaLabel}
      onClick={() => {
        navigator.clipboard.writeText(props.text).then(
          () => {
            setCopied(true);
            void setTimeout(() => {
              setCopied(false);
            }, COPIED_FLASH_MS);
          },
          () => undefined,
        );
      }}
    >
      {copied ? <Check className={iconClassName} /> : <Copy className={iconClassName} />}
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}

// Streaming-text smoother: reveals received markdown char-by-char at a readable
// speed (accelerating/catch-up), never mid-```-fence, driving the animated answer.
// Persisted per-key so switching chats doesn't restart the reveal from scratch.
import { useState, useRef, useEffect } from "react";

const MIN_SPEED = 65;
const CATCHUP_SECONDS = 0.5;
const FLUSH_SECONDS = 0.3;
const COMMIT_MS = 50;

// Global map: key -> committed text. Survives component unmount/remount (chat switches).
const committedTexts = new Map<string, string>();

function countFences(prefix: string): number {
  let count = 0;
  let index = 0;
  while (true) {
    const at = prefix.indexOf("```", index);
    if (at === -1) {
      return count;
    }
    count += 1;
    index = at + 3;
  }
}

export function useSmoothText(target: string, streaming: boolean, key?: string): string {
  const [displayed, setDisplayed] = useState("");
  const committed = useRef("");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      committed.current = target;
      setDisplayed(target);
      if (key !== undefined) {
        committedTexts.set(key, target);
      }
      return;
    }

    // Restore committed text from global map if we have a key (chat switch scenario)
    let base = committed.current;
    if (key !== undefined) {
      const stored = committedTexts.get(key);
      if (stored !== undefined && target.indexOf(stored) === 0) {
        base = stored;
      }
    }
    
    if (target.indexOf(base) !== 0) {
      base = "";
    }
    let committedText = base;
    committed.current = base;
    if (base !== displayed) {
      setDisplayed(base);
    }

    let cancelled = false;
    let raf = 0;
    let virtual = base.length;
    const start = performance.now();
    let prev = start;
    let lastCommit = 0;

    const boundary = (pos: number): number => {
      if (pos >= target.length) {
        return target.length;
      }
      let end = pos;
      while (end < target.length && !/\s/.test(target.charAt(end))) {
        end += 1;
      }
      if (streaming) {
        const prefix = target.slice(0, end);
        if (countFences(prefix) % 2 === 1) {
          const last = prefix.lastIndexOf("```");
          if (last >= 0 && prefix.slice(last + 3).indexOf("\n") === -1) {
            const nl = target.indexOf("\n", last + 3);
            if (nl === -1) {
              return committedText.length;
            }
            if (end > nl + 1) {
              end = nl + 1;
            }
          }
        }
      }
      return end;
    };

    const step = (): void => {
      if (cancelled) {
        return;
      }
      const now = performance.now();
      const elapsed = now - prev;
      prev = now;
      const backlog = target.length - virtual;
      if (backlog > 0) {
        const windowSeconds = streaming ? CATCHUP_SECONDS : FLUSH_SECONDS;
        const speed = Math.max(MIN_SPEED, backlog / windowSeconds);
        virtual += (speed * elapsed) / 1000;
        if (virtual > target.length) {
          virtual = target.length;
        }
      }
      const cut = boundary(Math.round(virtual));
      if (cut > committedText.length && (now - lastCommit >= COMMIT_MS || virtual >= target.length)) {
        const text = target.slice(0, cut);
        committedText = text;
        committed.current = text;
        lastCommit = now;
        setDisplayed(text);
        // Persist to global map so chat switches don't restart the reveal
        if (key !== undefined) {
          committedTexts.set(key, text);
        }
      }
      if (committedText.length >= target.length) {
        return;
      }
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => {
      cancelled = true;
      if (raf !== 0) {
        cancelAnimationFrame(raf);
      }
    };
  }, [target, streaming]);

  return displayed;
}

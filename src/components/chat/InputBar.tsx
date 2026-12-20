// Composer bar at the top of the chat: textarea + send button; while a stream
// runs it shows the LoaderPinwheel phase spinner and a Stop button (status/statusAt
// props, busy prop blocks sends) instead of the send button. Owns draft text state
// locally. Plan #30: when a voice server is configured, a mic button joins the send
// button - capture raw PCM via getUserMedia + ScriptProcessor, encode a 16-bit mono
// WAV, POST it to the configured STT server, and append the transcript to the textarea.
import { useState, useRef, useEffect } from "react";
import type { ReactNode } from "react";
import { ArrowUp, LoaderPinwheel, Square, Mic, CircleAlert } from "lucide-react";
import { pickModel } from "../../lib/llmClient";
import { transcribeAudio, encodeWav } from "../../lib/voiceTranscription";
import { ThinkingPicker } from "./ThinkingPicker";
import { SearchPicker } from "./SearchPicker";
import { loadSettings } from "../../lib/storage";

// Phones and tablets: no hardware Enter key to rely on, and no point in a shortcut hint.
const isTouch = (): boolean => window.matchMedia("(pointer: coarse)").matches;

// Cap the textarea at 30% of the viewport on small screens so the keyboard never leaves no room for the chat.
const maxTextareaHeight = (): number => Math.min(192, Math.round(window.innerHeight * 0.3));

const INPUT_ANIM_MS = 300;

type VoicePhase = "idle" | "recording" | "transcribing";

const formatElapsed = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${rest < 10 ? "0" : ""}${rest}`;
};

function InputBar(props: {
  onSend: (text: string) => void;
  thinkingLevel: string;
  onThinking: (level: string) => void;
  searchProvider: string;
  onSearch: (provider: string) => void;
  onStop?: () => void;
  busy?: boolean;
  status?: string;
  statusAt?: number;
  fresh?: boolean;
  animAt?: number;
  onboarding?: boolean;
  notify: (text: string, icon: ReactNode, tone: string) => void;
}) {
  const [text, setText] = useState("");
  const [touch] = useState(isTouch);
  const [phase, setPhase] = useState<VoicePhase>("idle");
  const [elapsed, setElapsed] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const chunksRef = useRef<Float32Array[]>([]);
  const startedAtRef = useRef(0);
  const cancelledRef = useRef(false);
  const empty = text.trim() === "";
  const status = props.status ?? "";
  const working = props.busy === true;

  useEffect(() => {
    const node = textareaRef.current;
    if (node === null) {
      return;
    }
    node.style.height = "auto";
    node.style.height = `${Math.min(node.scrollHeight, maxTextareaHeight())}px`;
  }, [text]);

  // Recording timer: refresh the elapsed readout while the mic is live.
  useEffect(() => {
    if (phase !== "recording") {
      return;
    }
    const timer = window.setInterval(() => {
      setElapsed(Math.round((Date.now() - startedAtRef.current) / 1000));
    }, 250);
    return () => {
      window.clearInterval(timer);
    };
  }, [phase]);

  // Stop the mic if the component goes away mid-recording.
  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      stopCapture();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tear down the capture chain and return the recorded WAV, or null when the
  // recording was cancelled or nothing was captured. Reads cancelledRef at call time.
  function stopCapture(): Blob | null {
    const processor = processorRef.current;
    const stream = streamRef.current;
    const ctx = ctxRef.current;
    const sampleRate = ctx === null ? 0 : ctx.sampleRate;
    if (processor !== null) {
      processor.onaudioprocess = null;
      processor.disconnect();
      processorRef.current = null;
    }
    if (stream !== null) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (ctx !== null) {
      void ctx.close();
      ctxRef.current = null;
    }
    const chunks = chunksRef.current;
    chunksRef.current = [];
    if (cancelledRef.current === true || chunks.length === 0) {
      return null;
    }
    let total = 0;
    for (const chunk of chunks) {
      total = total + chunk.length;
    }
    const samples = new Float32Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      samples.set(chunk, offset);
      offset = offset + chunk.length;
    }
    return encodeWav(samples, sampleRate);
  }

  const startRecording = (): void => {
    if (phase !== "idle") {
      return;
    }
    cancelledRef.current = false;
    chunksRef.current = [];
    startedAtRef.current = Date.now();
    setElapsed(0);
    void navigator.mediaDevices.getUserMedia({ audio: true }).then(
      (stream) => {
        try {
          const ctx = new AudioContext();
          // A fresh context can start suspended; the click that started recording
          // is a user gesture, so resume it.
          if (ctx.state === "suspended") {
            void ctx.resume();
          }
          const source = ctx.createMediaStreamSource(stream);
          // ScriptProcessorNode collects raw PCM. A zero-gain node keeps the
          // processor running (some browsers only fire onaudioprocess when the
          // chain reaches the destination) without letting the user hear themselves.
          const processor = ctx.createScriptProcessor(4096, 1, 1);
          processor.onaudioprocess = (event) => {
            chunksRef.current.push(new Float32Array(event.inputBuffer.getChannelData(0)));
          };
          const mute = ctx.createGain();
          mute.gain.value = 0;
          source.connect(processor);
          processor.connect(mute);
          mute.connect(ctx.destination);
          streamRef.current = stream;
          ctxRef.current = ctx;
          processorRef.current = processor;
          setPhase("recording");
        } catch {
          for (const track of stream.getTracks()) {
            track.stop();
          }
          props.notify("Could not start the microphone.", <CircleAlert className="size-4" />, "bad");
        }
      },
      () => {
        props.notify("Microphone access was denied - allow the mic for this page in your browser settings.", <CircleAlert className="size-4" />, "bad");
      },
    );
  };

  const cancelRecording = (): void => {
    if (phase !== "recording") {
      return;
    }
    cancelledRef.current = true;
    stopCapture();
    setPhase("idle");
  };

  const stopRecording = (): void => {
    if (phase !== "recording") {
      return;
    }
    const blob = stopCapture();
    if (blob === null) {
      setPhase("idle");
      return;
    }
    // Read the voice config fresh at transcribe time so a Settings save between
    // record and stop is honoured.
    const settings = loadSettings();
    setPhase("transcribing");
    void transcribeAudio(blob, {
      url: settings.voiceUrl,
      apiKey: settings.voiceApiKey,
      model: settings.voiceModel,
    }).then(
      (result) => {
        setPhase("idle");
        if (result === "") {
          props.notify("Nothing recognized - try speaking louder or closer to the mic.", <CircleAlert className="size-4" />, "bad");
          return;
        }
        // Append (plan #30 D3): never clobber what the user already typed.
        setText((current) => (current === "" ? result : `${current} ${result}`));
        props.notify("Transcript added to your message.", <Mic className="size-4" />, "ok");
        textareaRef.current?.focus();
      },
      (error: unknown) => {
        setPhase("idle");
        const message = error instanceof Error ? error.message : "Transcription failed.";
        props.notify(message, <CircleAlert className="size-4" />, "bad");
      },
    );
  };

  if (props.onboarding === true) {
    return null;
  }

  const settings = loadSettings();
  const activeModel = pickModel(settings.model);
  // The mic button only exists once a voice server is configured (plan #30 D4).
  const voiceEnabled = settings.voiceUrl.trim() !== "";
  const animElapsed = Date.now() - (props.animAt === undefined ? 0 : props.animAt);
  const freshLift = props.fresh === true;
  const liftElapsed = animElapsed;

  const send = (): void => {
    // Send is blocked while transcribing (plan #30 D6) so the inserted text can't
    // race with a message already on its way.
    if (empty || working || phase === "transcribing") {
      return;
    }
    const node = textareaRef.current;
    node?.setAttribute("rows", "1");
    props.onSend(text);
    setText("");
    if (node !== null) {
      node.style.height = "auto";
      node.style.height = `${Math.min(node.scrollHeight, maxTextareaHeight())}px`;
    }
  };

  return (
    <div className={
      (freshLift ? "thy-input-fresh " : animElapsed < INPUT_ANIM_MS ? "thy-input-stow " : "") +
      `shrink-0 px-3 pb-[max(1.5rem,calc(env(safe-area-inset-bottom)+0.75rem))] pt-2 ... sm:px-4 sm:pb-4 ...`
    } style={{ animationDelay: `-${Math.min(Math.max(liftElapsed, 0), INPUT_ANIM_MS)}ms` }}>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-2 rounded-2xl border border-border bg-surface p-2.5 shadow-sm transition-colors focus-within:border-muted sm:p-3">
        <textarea
          ref={textareaRef}
          // text-base (16px) stops iOS Safari from zooming the page on focus.
          className="w-full resize-none bg-transparent px-1 py-1 text-base text-foreground placeholder:text-muted focus:outline-hidden"
          rows={1}
          // Auto-focusing on touch devices opens the keyboard immediately and hides the welcome screen.
          autoFocus={!touch}
          value={text}
          placeholder="Speak thy mind..."
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            // Esc cancels an in-flight recording (plan #30).
            if (event.key === "Escape" && phase === "recording") {
              event.preventDefault();
              cancelRecording();
              return;
            }
            // On touch keyboards Enter inserts a new line; the send button sends.
            if (touch) {
              return;
            }
            if (event.key !== "Enter" || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) {
              return;
            }
            if (event.nativeEvent.isComposing) {
              return;
            }
            event.preventDefault();
            send();
          }}
        />

        <div className="flex items-center justify-between gap-2">
          {/* Plan #27 item 4: the chip cluster wraps on narrow widths instead of
              truncating, so model + thinking + search all stay readable. */}
          <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-muted">
            <span
              className="min-w-0 max-w-28 truncate rounded-md bg-hover px-2 py-1 sm:max-w-48"
              title={activeModel === "" ? "No model selected" : activeModel}
            >
              {activeModel === "" ? "No model selected" : activeModel}
            </span>
            <ThinkingPicker level={props.thinkingLevel} onSet={props.onThinking} />
            <SearchPicker provider={props.searchProvider} onSet={props.onSearch} />
          </div>

          {working ? (
            <div className="flex shrink-0 items-center gap-2">
              {status !== "" ? (
                <span className="flex items-center gap-2 text-xs text-muted">
                  <span
                    aria-hidden="true"
                    className="thy-spinner mr-1 shrink-0 inline-block size-3.5"
                    style={{ animationDelay: `-${(Date.now() - (props.statusAt ?? 0)) % 900}ms` }}
                  >
                    <LoaderPinwheel className="size-3.5 text-muted" />
                  </span>
                  {status}
                </span>
              ) : null}
              {/* Interrupt the in-flight reply: aborts the stream, partial answer is kept. */}
              <button
                className="flex size-11 md:size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors hover:bg-hover hover:text-foreground"
                type="button"
                aria-label="Stop generating"
                title="Stop generating"
                onClick={() => props.onStop?.()}
              >
                <Square className="size-4 fill-current" />
              </button>
            </div>
          ) : (
            <div className="flex shrink-0 items-center gap-2">
              {voiceEnabled && phase === "recording" ? (
                <>
                  <span className="flex items-center gap-1.5 text-xs text-muted">
                    <span aria-hidden="true" className="thy-rec-dot shrink-0" />
                    <span className="tabular-nums">{formatElapsed(elapsed)}</span>
                  </span>
                  <button
                    className="flex size-11 md:size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-rose-400 text-rose-500 transition-colors hover:bg-hover"
                    type="button"
                    aria-label="Stop recording"
                    title="Stop recording"
                    onClick={stopRecording}
                  >
                    <Square className="size-4 fill-current" />
                  </button>
                </>
              ) : null}
              {voiceEnabled && phase === "idle" ? (
                <button
                  className="flex size-11 md:size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors hover:bg-hover hover:text-foreground"
                  type="button"
                  aria-label="Record voice message"
                  title="Speak - the transcript lands in the message box"
                  onClick={startRecording}
                >
                  <Mic className="size-5" />
                </button>
              ) : null}
              {phase === "transcribing" ? (
                <span className="flex items-center gap-2 text-xs text-muted">
                  <span aria-hidden="true" className="thy-spinner shrink-0 inline-block size-3.5">
                    <LoaderPinwheel className="size-3.5 text-muted" />
                  </span>
                  Transcribing...
                </span>
              ) : null}
              <button
                className="flex size-11 md:size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-accent text-primary-foreground transition-opacity hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-30"
                type="button"
                aria-label="Send"
                disabled={empty || phase === "transcribing"}
                onClick={send}
              >
                <ArrowUp className="size-5" />
              </button>
            </div>
          )}
        </div>
      </div>
      {touch ? null : <p className="mt-2 text-center text-xs text-muted">Enter to send · Shift+Enter for a new line</p>}
    </div>
  );
}

export { InputBar };
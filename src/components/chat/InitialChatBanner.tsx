import { Cpu, Keyboard, Lock, Monitor, ShieldCheck } from "lucide-react";

const PRIVACY_FEATURES = [
  {
    icon: <Monitor className="size-4" />,
    title: "Runs in your browser",
    text: "Nothing to install and no account to create.",
  },
  {
    icon: <Cpu className="size-4" />,
    title: "Your own model",
    text: "Messages go straight to the server you configure.",
  },
  {
    icon: <Lock className="size-4" />,
    title: "No tracking",
    text: "No analytics. Chats are saved only in this browser.",
  },
];

const kbdClass = "rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-foreground";

const BANNER_FADE_MS = 300;

function InitialChatBanner(props: { fadingAt?: number; enteredAt?: number }) {
  const fadingElapsed = props.fadingAt === undefined ? BANNER_FADE_MS + 1 : Date.now() - props.fadingAt;
  const fading = fadingElapsed < BANNER_FADE_MS;
  const enterElapsed = props.enteredAt === undefined || props.enteredAt === 0 ? BANNER_FADE_MS + 1 : Date.now() - props.enteredAt;
  const entering = enterElapsed < BANNER_FADE_MS;
  return (
    <section
      aria-label="Privacy and local AI information"
      className={
        "relative isolate w-full overflow-hidden rounded-2xl border border-border bg-linear-to-br from-surface to-hover/40 p-4 shadow-sm sm:p-6 " +
        (fading ? "thy-banner-fade" : entering ? "thy-banner-in" : "")
      }
      style={
        fading
          ? { animationDelay: `-${Math.min(fadingElapsed, BANNER_FADE_MS)}ms` }
          : entering
            ? { animationDelay: `-${Math.min(enterElapsed, BANNER_FADE_MS)}ms` }
            : undefined
      }
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 -z-10 size-64 rounded-full bg-emerald-500/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 -z-10 size-56 rounded-full bg-primary/5 blur-3xl" />

      <div className="relative flex flex-col gap-4 sm:gap-5">
        <div className="flex items-center gap-3 sm:gap-5">
          <div className="relative shrink-0">
            <img
              className="size-12 rounded-2xl border border-border bg-background object-cover p-1 shadow-md sm:size-18"
              src="/thy_local_chat_logo.png"
              alt="Thy Local Chat logo"
            />
            <span className="absolute -bottom-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-emerald-500 text-white shadow-sm sm:size-6">
              <ShieldCheck className="size-3 sm:size-3.5" />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Private by design
            </span>
            <h2 className="mt-1 text-balance text-lg font-semibold leading-tight tracking-tight text-foreground sm:text-2xl">
              Your AI. Your machine. Your conversations.
            </h2>
          </div>
        </div>

        <p className="max-w-xl text-sm leading-relaxed text-muted">
          Chat runs in your browser and connects directly to the model server on your own computer.
        </p>

        <ul className="grid gap-2 sm:grid-cols-3">
          {PRIVACY_FEATURES.map((feature) => {
            return (
              <li key={feature.title} className="flex items-start gap-3 rounded-xl border border-border bg-background/60 p-2.5 sm:p-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-hover text-foreground">{feature.icon}</span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{feature.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{feature.text}</p>
                </div>
              </li>
            );
          })}
        </ul>

        <p className="hidden flex-wrap items-center gap-1.5 text-xs text-muted sm:flex">
          <Keyboard className="size-3.5" />
          New chat:
          <kbd className={kbdClass}>Ctrl</kbd>+<kbd className={kbdClass}>Alt</kbd>+<kbd className={kbdClass}>N</kbd>
        </p>
      </div>
    </section>
  );
}

export { InitialChatBanner };

// Sidebar footer: author credit, portfolio/GitHub links, app version string.
import { Globe } from "lucide-react";
import { FaGithub } from "react-icons/fa";
// Single source of truth for the app version (semver, shown in Footer). Keep package.json in sync.
const APP_VERSION = "1.0.0";

const iconLinkClass =
  "flex size-9 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 sm:size-8";

function Footer() {
  return (
    <footer className="pl-10 flex items-center gap-1 border-t border-border text-xs text-muted">
      <span className="mr-1">
        Made by <span className="font-medium text-foreground">Yem</span>
      </span>

      <a className={iconLinkClass} href="https://preyem.me" rel="noopener noreferrer" target="_blank" aria-label="Yem's portfolio" title="Portfolio">
        <Globe className="size-4" aria-hidden="true" />
      </a>

      <a
        className={iconLinkClass}
        href="https://github.com/PreYem/thy-local-chat"
        rel="noopener noreferrer"
        target="_blank"
        aria-label="Source code on GitHub"
        title="Source code on GitHub"
      >
        <FaGithub className="size-4" aria-hidden="true" />
      </a>

      <span className="ml-1 text-[10px] tracking-wide">v{APP_VERSION}</span>
    </footer>
  );
}

export { Footer };

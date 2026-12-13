import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { explorer } from "../config";
import { friendlyError } from "../lib/errors";
import { shortAddress } from "../lib/format";
import { BOUNTY_LABEL, CLAIM_LABEL } from "../lib/insights";
import type { BountyStatus, ClaimStatus } from "../lib/types";

const LABELS: Record<string, string> = { ...BOUNTY_LABEL, ...CLAIM_LABEL };

export function StatusBadge({ status }: { status: BountyStatus | ClaimStatus }) {
  return (
    <span className={`badge badge-${status.toLowerCase()}`}>
      <span className="badge-dot" aria-hidden />
      {LABELS[status] ?? status}
    </span>
  );
}

/** Deterministic two-tone avatar for a Stellar address. */
export function Identicon({ address, size = 28 }: { address: string; size?: number }) {
  let h = 0;
  for (const ch of address) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = h % 360;
  return (
    <span
      className="identicon"
      aria-hidden
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, hsl(${hue} 70% 55%), hsl(${(hue + 60) % 360} 70% 35%))`,
      }}
    />
  );
}

export function AddressLink({
  address,
  avatar = false,
  copy = false,
}: {
  address: string;
  avatar?: boolean;
  /** Adds a button that copies the full address. */
  copy?: boolean;
}) {
  const isContract = address.startsWith("C");
  const explorerHref = isContract ? explorer.contract(address) : explorer.account(address);
  const content = (
    <>
      {avatar && <Identicon address={address} size={20} />}
      <span className="mono">{shortAddress(address)}</span>
    </>
  );

  // Contract addresses (e.g. tokens) have no profile page, so they link straight to the explorer.
  if (isContract) {
    return (
      <a className="address" href={explorerHref} target="_blank" rel="noreferrer" title={address}>
        {content}
      </a>
    );
  }

  const link = (
    <span className="address-link">
      <Link className="address" to={`/address/${address}`} title={address}>
        {content}
      </Link>
      <a
        className="address-explorer"
        href={explorerHref}
        target="_blank"
        rel="noreferrer"
        aria-label="View on Stellar Expert"
        title="View on Stellar Expert"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M14 3h7v7M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" />
        </svg>
      </a>
    </span>
  );

  if (!copy) return link;
  // The copy button sits beside the link, not inside it: a button inside an <a> is invalid HTML.
  return (
    <span className="address-copy">
      {link}
      <CopyButton value={address} label="Copy address" />
    </span>
  );
}

/** How long the copy result stays on the button before it returns to the idle label. */
const COPIED_MS = 1_500;
const COPY_FAILED_MS = 2_500;

type CopyStatus = "idle" | "copied" | "failed";

/**
 * Writes to the clipboard and reports the outcome as a short-lived label. The
 * timer is cleared on unmount and before every new copy, so a second click is
 * never overwritten by the first attempt's timer.
 */
function useClipboardLabel() {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function flash(next: CopyStatus, holdMs: number) {
    clearTimeout(timer.current);
    setStatus(next);
    timer.current = setTimeout(() => setStatus("idle"), holdMs);
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      flash("copied", COPIED_MS);
    } catch {
      flash("failed", COPY_FAILED_MS);
    }
  }

  return { status, copy };
}

function copyLabel(status: CopyStatus, idle: string): string {
  if (status === "copied") return "Copied";
  if (status === "failed") return "Copy failed";
  return idle;
}

export function CopyButton({ value, label = "Copy to clipboard" }: { value: string; label?: string }) {
  const { status, copy } = useClipboardLabel();
  return (
    <button type="button" className="copy" aria-label={label} onClick={() => copy(value)}>
      {copyLabel(status, "Copy")}
    </button>
  );
}

/**
 * Copies the page URL. It reads `window.location.href` in the click handler, not
 * during render, so the button always copies the URL the browser is on now.
 * A missing or rejecting clipboard shows "Copy failed" rather than pretending
 * the copy worked.
 */
export function CopyLinkButton() {
  const { status, copy } = useClipboardLabel();
  return (
    <button type="button" className="copy" aria-label="Copy link" onClick={() => copy(window.location.href)}>
      {copyLabel(status, "Copy link")}
    </button>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <span className={`skeleton ${className}`} aria-hidden />;
}

export function Loading({ label = "Scanning testnet…" }: { label?: string }) {
  return (
    <div className="state" role="status">
      <span className="spinner" aria-hidden /> {label}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  const { title, detail } = friendlyError(error);
  return (
    <div className="state state-error" role="alert">
      <strong>{title}</strong>
      <span className="muted">{detail}</span>
      {onRetry && (
        <button type="button" className="btn" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="state muted">{children}</div>;
}

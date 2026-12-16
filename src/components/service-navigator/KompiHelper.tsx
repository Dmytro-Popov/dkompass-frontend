import { useTranslation } from "react-i18next";

import { KompiAvatar } from "../settings/KompiAvatar";

interface KompiHelperProps {
  /** true: the right panel is open, so Kompi looks right (towards it). */
  isPanelOpen: boolean;
  /**
   * "field": on the tree field, bottom right (panel open, looks right).
   * "rail": in the empty space under the collapsed panel (looks left).
   */
  placement: "field" | "rail";
  onOpen: () => void;
}

// Kompi sits on the tree field (bottom right). The hint shows on hover or focus.
export function KompiHelper({ isPanelOpen, placement, onOpen }: KompiHelperProps) {
  const { t } = useTranslation();
  const label = `${t("help.hint.title")} ${t("help.hint.action")}`;

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={label}
      className={`group absolute z-30 cursor-pointer ${
        placement === "rail" ? "bottom-0 right-0" : "bottom-3 right-3"
      } rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1/2 right-full mr-1 w-max max-w-[14rem] translate-x-1 rounded-2xl rounded-br-sm border border-teal-ink/15 bg-surface px-3.5 py-2 text-left leading-snug opacity-0 shadow-sm transition duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 motion-reduce:transition-none"
      >
        <span className="block text-sm font-semibold text-emerald-ink">
          {t("help.hint.title")}
        </span>
        <span className="block text-xs text-foreground/70">
          {t("help.hint.action")}
        </span>
      </span>
      <KompiAvatar
        size={96}
        src={isPanelOpen ? "/kompi-ai-right.webp" : "/kompi-ai-left.webp"}
      />
    </button>
  );
}

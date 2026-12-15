import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export const MIN_PANEL_WIDTH = 320;
export const MAX_PANEL_WIDTH = 760;
const WIDTH_KEY_STEP = 24;

export function clampPanelWidth(value: number): number {
  // Never wider than 60% of the window, so the tree keeps some room.
  const maxWidth = Math.min(
    MAX_PANEL_WIDTH,
    Math.round(window.innerWidth * 0.6),
  );
  return Math.round(Math.min(maxWidth, Math.max(MIN_PANEL_WIDTH, value)));
}

interface PanelResizeHandleProps {
  /** Current width in px, or null for the default one (then it is measured). */
  width: number | null;
  /** null = back to the default width. */
  onWidthChange: (width: number | null) => void;
  onResizingChange?: (isResizing: boolean) => void;
}

// The strip between the tree field and a right panel: drag it to change the
// width of the panel (double click or Home = default). Put it inside the
// panel's wrapper (the wrapper must be `relative`).
export function PanelResizeHandle({
  width,
  onWidthChange,
  onResizingChange,
}: PanelResizeHandleProps) {
  const { t } = useTranslation();
  const [isResizing, setIsResizing] = useState(false);
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null);

  const setResizing = (value: boolean) => {
    setIsResizing(value);
    onResizingChange?.(value);
  };

  const measuredWidth = (element: HTMLElement) =>
    width ?? element.parentElement?.offsetWidth ?? MIN_PANEL_WIDTH;

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={t("map.details.resizeSidebar")}
      title={t("map.details.resizeSidebar")}
      aria-valuenow={width ?? undefined}
      aria-valuemin={MIN_PANEL_WIDTH}
      aria-valuemax={MAX_PANEL_WIDTH}
      tabIndex={0}
      onPointerDown={(event) => {
        event.preventDefault();
        dragRef.current = {
          startX: event.clientX,
          startWidth: measuredWidth(event.currentTarget),
        };
        event.currentTarget.setPointerCapture(event.pointerId);
        setResizing(true);
      }}
      onPointerMove={(event) => {
        const drag = dragRef.current;
        if (!drag) return;
        // The panel is on the right: dragging left makes it wider.
        onWidthChange(
          clampPanelWidth(drag.startWidth + (drag.startX - event.clientX)),
        );
      }}
      onPointerUp={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
        dragRef.current = null;
        setResizing(false);
      }}
      onPointerCancel={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
        dragRef.current = null;
        setResizing(false);
      }}
      onDoubleClick={() => onWidthChange(null)}
      onKeyDown={(event) => {
        const current = measuredWidth(event.currentTarget);
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          onWidthChange(clampPanelWidth(current + WIDTH_KEY_STEP));
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          onWidthChange(clampPanelWidth(current - WIDTH_KEY_STEP));
        } else if (event.key === "Home" || event.key === "Enter") {
          event.preventDefault();
          onWidthChange(null);
        }
      }}
      style={{ touchAction: "none" }}
      className="group absolute -left-6 bottom-4 top-20 z-20 flex w-5 cursor-col-resize items-center justify-center focus-visible:outline-none"
    >
      <span
        aria-hidden="true"
        className={`h-14 w-1.5 rounded-full transition-colors duration-150 group-focus-visible:ring-2 group-focus-visible:ring-teal-ink group-focus-visible:ring-offset-2 ${
          isResizing
            ? "bg-teal-ink"
            : "bg-teal-ink/20 group-hover:bg-teal-ink/55"
        }`}
      />
    </div>
  );
}

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface InfoTooltipProps {
  label: string;
  text: string;
}

interface PopoverCoords {
  top: number;
  left: number;
}

export function InfoTooltip({ label, text }: InfoTooltipProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  const popoverRef = useRef<HTMLSpanElement | null>(null);
  const tooltipId = useId();

  const updatePosition = useCallback(() => {
    if (!wrapRef.current || typeof window === 'undefined') {
      return;
    }
    const rect = wrapRef.current.getBoundingClientRect();
    const popRect = popoverRef.current?.getBoundingClientRect();
    const popWidth = popRect?.width ?? Math.min(260, window.innerWidth - 24);
    const popHeight = popRect?.height ?? 96;
    const margin = 12;
    const gap = 8;

    const spaceAbove = rect.top;
    const spaceBelow = window.innerHeight - rect.bottom;
    const placeAbove = spaceAbove >= popHeight + gap + margin || spaceAbove > spaceBelow;

    let top = placeAbove ? rect.top - popHeight - gap : rect.bottom + gap;
    top = Math.max(margin, Math.min(top, window.innerHeight - popHeight - margin));

    let left = rect.left + rect.width / 2 - popWidth / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - popWidth - margin));

    setCoords({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        !wrapRef.current?.contains(target) &&
        !popoverRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onViewportChange = () => {
      updatePosition();
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('resize', onViewportChange, { passive: true });
    window.addEventListener('scroll', onViewportChange, { capture: true, passive: true });
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, { capture: true });
    };
  }, [open, updatePosition]);

  const popover =
    open && typeof document !== 'undefined'
      ? createPortal(
          <span
            ref={popoverRef}
            id={tooltipId}
            role="tooltip"
            className="info-tooltip-popover"
            style={
              coords
                ? { top: `${coords.top}px`, left: `${coords.left}px`, visibility: 'visible' }
                : { top: '-9999px', left: '-9999px', visibility: 'hidden' }
            }
          >
            {text}
          </span>,
          document.body,
        )
      : null;

  return (
    <span
      ref={wrapRef}
      className="info-tooltip-wrap"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="info-tooltip-btn"
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        onFocus={() => setOpen(true)}
        onBlur={(e) => {
          const next = e.relatedTarget as Node | null;
          if (!wrapRef.current?.contains(next) && !popoverRef.current?.contains(next)) {
            setOpen(false);
          }
        }}
      >
        ?
      </button>
      {popover}
    </span>
  );
}

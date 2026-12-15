"use client";
import { useRef, useState, type PointerEvent, type MouseEvent, type KeyboardEvent } from "react";

/** One gesture owner prevents a drag from also triggering a click or a second page. */
export function useSwipeNavigation(onNavigate: (direction: number) => void, enabled = true) {
  const start = useRef<{ x: number; y: number; id: number; moved: boolean; vertical: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [offset, setOffset] = useState(0);
  const interactive = (target: EventTarget) => target instanceof Element && target.closest('button:not(:disabled),a,input,textarea,select,audio,[contenteditable="true"]') && !target.closest('[data-swipe-target]');
  const cancel = () => { start.current = null; setOffset(0); };
  return {
    offset,
    handlers: {
      onPointerDownCapture(e: PointerEvent<HTMLElement>) {
        if (!e.isPrimary || e.button !== 0) return;
        suppressClick.current = false;
        if (!enabled || interactive(e.target)) return;
        start.current = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, vertical: false };
      },
      onPointerMoveCapture(e: PointerEvent<HTMLElement>) {
        const p = start.current;
        if (!p || p.id !== e.pointerId) return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        if (!p.moved && Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) p.vertical = true;
        if (p.vertical) return;
        if (Math.abs(dx) > 8) {
          p.moved = true;
          suppressClick.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          setOffset(dx);
        }
      },
      onPointerUpCapture(e: PointerEvent<HTMLElement>) {
        const p = start.current;
        if (!p || p.id !== e.pointerId) return;
        const dx = e.clientX - p.x;
        cancel();
        if (p.vertical) return;
        if (p.moved) {
          e.preventDefault();
          e.stopPropagation();
          if (Math.abs(dx) >= 48) onNavigate(dx < 0 ? 1 : -1);
        } else if (!interactive(e.target) && !(e.target instanceof Element && e.target.closest('[data-swipe-target]'))) {
          const box = e.currentTarget.getBoundingClientRect();
          onNavigate(e.clientX < box.x + box.width / 2 ? -1 : 1);
        }
      },
      onClickCapture(e: MouseEvent<HTMLElement>) {
        if (suppressClick.current) { e.preventDefault(); e.stopPropagation(); suppressClick.current = false; }
      },
      onPointerCancelCapture: cancel,
      onLostPointerCapture: cancel,
      onKeyDown(e: KeyboardEvent<HTMLElement>) {
        if (!enabled || (e.target instanceof Element && e.target.closest('input,textarea,select,audio,[contenteditable="true"]'))) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); onNavigate(e.key === 'ArrowRight' ? 1 : -1); }
      },
    },
  };
}

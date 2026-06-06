'use client';

import { useEffect, useRef, useState } from 'react';

// Pointer-based dragging for floating panels. Spread `dragHandleProps` on the
// element that should act as the drag handle; `pos` is the panel's top-left.
export function useDraggable(initial: { x: number; y: number }) {
  const [pos, setPos] = useState(initial);
  const offset = useRef<{ dx: number; dy: number } | null>(null);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (!offset.current) return;
      setPos({ x: e.clientX - offset.current.dx, y: e.clientY - offset.current.dy });
    };
    const up = () => {
      offset.current = null;
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, []);

  const dragHandleProps = {
    onPointerDown: (e: React.PointerEvent) => {
      offset.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
      e.preventDefault();
    },
    style: { cursor: 'move' as const, touchAction: 'none' as const },
  };

  return { pos, setPos, dragHandleProps };
}

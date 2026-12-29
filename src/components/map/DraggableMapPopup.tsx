"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import { GripHorizontal } from "lucide-react";

interface DraggableMapPopupProps {
  /** Key that resets position when a different camera/route is selected */
  resetKey: string;
  children: ReactNode;
}

export default function DraggableMapPopup({
  resetKey,
  children,
}: DraggableMapPopupProps) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    originX: number;
    originY: number;
  } | null>(null);

  // Reset position beside the selected pin whenever a new item is selected
  useEffect(() => {
    setOffset({ x: 0, y: 0 });
  }, [resetKey]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    e.stopPropagation();
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setOffset({
      x: dragStartRef.current.originX + dx,
      y: dragStartRef.current.originY + dy,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStartRef.current = null;
    setDragging(false);
  };

  return (
    /* Anchor beside the centered pin:
       - Desktop (sm+): right side of pin (28px gap) so pin is never covered
       - Mobile (<sm): just below pin tip (14px gap) so full pin above stays visible */
    <div
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      className="absolute z-30 pointer-events-auto max-w-[calc(100vw-24px)] left-1/2 top-[calc(50%+14px)] -translate-x-1/2 sm:left-[calc(50%+28px)] sm:top-1/2 sm:translate-x-0 sm:-translate-y-1/2"
    >
      <div
        style={{
          transform: `translate(${offset.x}px, ${offset.y}px)`,
        }}
        className="relative flex flex-col items-center"
      >
        {/* Draggable Handle Pill */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          title="ลากเพื่อย้ายตำแหน่ง Popup"
          className={`mb-1 px-3 py-1 rounded-full bg-slate-900/85 dark:bg-slate-800/95 text-white text-[10px] font-medium flex items-center gap-1.5 shadow-md select-none touch-none ${
            dragging ? "cursor-grabbing scale-105" : "cursor-grab"
          } transition-transform`}
        >
          <GripHorizontal className="w-3.5 h-3.5 text-slate-300" />
          <span>ลากเพื่อย้าย</span>
        </div>

        {/* Popup Content Card */}
        {children}
      </div>
    </div>
  );
}

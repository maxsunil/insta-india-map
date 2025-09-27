import React from "react";
export function AnimatedTooltip({ open, children, x = 0, y = 0, width = 20, height = 100 }) {
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width,
        height,
        zIndex: 1000,
        pointerEvents: open ? "auto" : "none",
        opacity: open ? 1 : 0,
        transform: open ? "scale(1)" : "scale(0.95)",
        transition: "opacity 0.18s cubic-bezier(0.4,0,0.2,1), transform 0.18s cubic-bezier(0.4,0,0.2,1)",
        display: open ? "flex" : "none",
      }}
      className="bg-white rounded-lg shadow-xl border border-gray-200 p-4 flex items-center gap-3"
    >
      {children}
    </div>
  );
}

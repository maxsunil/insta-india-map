import React, { useState } from "react";
import IndiaMap from "./IndiaMap";
import "./App.css";

function App() {
  const [hovered, setHovered] = useState(null);

  return (
    <>
      <IndiaMap
        onStateHover={setHovered}
      />

      {hovered && (
        <div
          className="absolute z-50 bg-white shadow-lg border rounded-md px-3 py-2 text-sm"
          style={{
            top: hovered.mouseY + 10,
            left: hovered.mouseX + 10,
            pointerEvents: "none",
          }}
        >
          <strong>{hovered.stateName || hovered.stateCode}</strong>
        </div>
      )}
    </>
  );
}

export default App;

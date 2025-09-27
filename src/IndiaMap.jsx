import React, { useState, useRef } from "react";
import {
  ComposableMap,
  Geographies,
  Geography,
  Marker,
  ZoomableGroup,
} from "react-simple-maps";
import { geoCentroid } from "d3-geo";
import { MapPin } from "lucide-react";

const INDIA_GEO_JSON = "/india-states.json";

const EAST_INDIA_STATES = [
  "West Bengal", "Odisha", "Jharkhand", "Bihar", "Assam", 
  "Meghalaya", "Tripura", "Manipur", "Mizoram", "Nagaland", "Arunachal Pradesh"
];

const WEST_INDIA_STATES = [
  "Maharashtra", "Gujarat", "Rajasthan", "Goa", "Dadra and Nagar Haveli and Daman and Diu"
];

const NORTH_INDIA_STATES = [
  "Jammu and Kashmir", "Ladakh", "Himachal Pradesh", "Punjab", "Haryana", 
  "Delhi", "Uttarakhand", "Uttar Pradesh"
];

const SOUTH_INDIA_STATES = [
  "Karnataka", "Tamil Nadu", "Kerala", "Andhra Pradesh", "Telangana", 
  "Puducherry", "Lakshadweep"
];

const CENTRAL_INDIA_STATES = [
  "Madhya Pradesh", "Chhattisgarh"
];

const statePins = [
  { name: "Maharashtra", coordinates: [75.7139, 19.7515] },
  { name: "Karnataka", coordinates: [76.6413, 15.3173] },
  { name: "Tamil Nadu", coordinates: [78.6569, 11.1271] },
  { name: "Kerala", coordinates: [76.2711, 10.8505] },
  { name: "Gujarat", coordinates: [71.1924, 22.2587] },
  { name: "Uttar Pradesh", coordinates: [80.9462, 26.8467] },
];

// Enhanced AnimatedTooltip component with better positioning
const AnimatedTooltip = ({ children, open, direction, stateName, stemOffset, tooltipWidth = 180, tooltipHeight = 80 }) => {
  return (
    <div
      className={`relative transition-all duration-500 ease-out transform ${
        open 
          ? 'scale-100 opacity-100 translate-y-0' 
          : 'scale-0 opacity-0 translate-y-2'
      }`}
      style={{
        transformOrigin: getTransformOrigin(direction),
        width: tooltipWidth,
        height: tooltipHeight,
      }}
    >
      {/* Connection stem from pin to tooltip */}
      <div 
        className={`absolute w-1 bg-gradient-to-t from-red-500 to-transparent transition-all duration-300 ${
          open ? 'h-6 opacity-70' : 'h-0 opacity-0'
        }`}
        style={{
          ...getStemPosition(direction, tooltipWidth, tooltipHeight),
          transformOrigin: getStemOrigin(direction),
        }}
      />
      
      {/* Tooltip bubble with tail */}
      <div className="relative bg-white shadow-xl rounded-lg border border-gray-200 backdrop-blur-sm overflow-hidden">
        {/* Tooltip tail/pointer */}
        <div 
          className="absolute w-3 h-3 bg-white border border-gray-200 transform rotate-45"
          style={getTailPosition(direction, tooltipWidth, tooltipHeight)}
        />
        
        {/* Content */}
        <div className="relative z-10 bg-white rounded-lg">
          {children}
        </div>
      </div>
    </div>
  );
};

// Helper functions for tooltip positioning
const getTransformOrigin = (direction) => {
  switch (direction) {
    case 'top': return 'bottom center';
    case 'bottom': return 'top center';
    case 'left': return 'center right';
    case 'right': return 'center left';
    default: return 'center';
  }
};

const getStemPosition = (direction, width, height) => {
  switch (direction) {
    case 'top':
      return { bottom: -6, left: `${width / 2}px` };
    case 'bottom':
      return { top: -6, left: `${width / 2}px` };
    case 'left':
      return { top: `${height / 2}px`, right: -6 };
    case 'right':
      return { top: `${height / 2}px`, left: -6 };
    default:
      return { bottom: -6, left: `${width / 2}px` };
  }
};

const getStemOrigin = (direction) => {
  switch (direction) {
    case 'top':
    case 'bottom':
      return 'bottom';
    case 'left':
    case 'right':
      return 'left';
    default:
      return 'bottom';
  }
};

const getTailPosition = (direction, width, height) => {
  switch (direction) {
    case 'top':
      return { bottom: -6, left: `${width / 2 - 6}px` };
    case 'bottom':
      return { top: -6, left: `${width / 2 - 6}px` };
    case 'left':
      return { top: `${height / 2 - 6}px`, right: -6 };
    case 'right':
      return { top: `${height / 2 - 6}px`, left: -6 };
    default:
      return { bottom: -6, left: `${width / 2 - 6}px` };
  }
};

const IndiaMap = () => {
  const [tooltip, setTooltip] = useState(null);
  const [selectedState, setSelectedState] = useState(null);
  const [hoveredState, setHoveredState] = useState(null);
  const [isTooltipActive, setIsTooltipActive] = useState(false);
  const [showBurstEffect, setShowBurstEffect] = useState(false);
  const hideTooltipTimeout = useRef(null);
  const isTooltipHovered = useRef(false);

  const getTooltipPosition = (stateName, centroid) => {
    const [longitude, latitude] = centroid;
    // Match tooltip size to iframe size (560x315) plus padding
    const IFRAME_WIDTH = 160;
    const IFRAME_HEIGHT = 115;
    const TOOLTIP_WIDTH = IFRAME_WIDTH + 32;
    const TOOLTIP_HEIGHT = IFRAME_HEIGHT + 48;
    const OFFSET = 20;

    let direction = 'top';
    let x = -TOOLTIP_WIDTH / 2; 
    let y = -TOOLTIP_HEIGHT - OFFSET; 

    // North states - tooltip at bottom
    if (NORTH_INDIA_STATES.includes(stateName) || latitude > 28) {
      direction = 'bottom';
      y = OFFSET;
    }

    // South states - tooltip at top
    else if (SOUTH_INDIA_STATES.includes(stateName) || latitude < 16) {
      direction = 'top';
      y = -TOOLTIP_HEIGHT - OFFSET;
    }

    // East states - tooltip on left
    if (EAST_INDIA_STATES.includes(stateName)) {
      direction = 'left';
      x = -TOOLTIP_WIDTH - OFFSET;
      y = -TOOLTIP_HEIGHT / 2;
    }
    // West states - tooltip on right
    else if (WEST_INDIA_STATES.includes(stateName)) {
      direction = 'right';
      x = OFFSET;
      y = -TOOLTIP_HEIGHT / 2;
    }
    // Longitude-based fallback
    else if (longitude < 75) {
      direction = 'right';
      x = OFFSET;
      y = -TOOLTIP_HEIGHT / 2;
    }
    else if (longitude > 85) {
      direction = 'left';
      x = -TOOLTIP_WIDTH - OFFSET;
      y = -TOOLTIP_HEIGHT / 2;
    }

    // Central states - choose best position based on coordinates
    else {
      if (latitude > 23) {
        direction = 'bottom';
        y = OFFSET;
      } else if (latitude < 18) {
        direction = 'top';
        y = -TOOLTIP_HEIGHT - OFFSET;
      } else {
        if (longitude < 80) {
          direction = 'right';
          x = OFFSET;
          y = -TOOLTIP_HEIGHT / 2;
        } else {
          direction = 'left';
          x = -TOOLTIP_WIDTH - OFFSET;
          y = -TOOLTIP_HEIGHT / 2;
        }
      }
    }

    return {
      x,
      y,
      direction,
      tooltipWidth: TOOLTIP_WIDTH,
      tooltipHeight: TOOLTIP_HEIGHT,
      iframeWidth: IFRAME_WIDTH,
      iframeHeight: IFRAME_HEIGHT
    };
  };

  const allowedStates = new Set(statePins.map((s) => s.name.toLowerCase()));

  const handleMouseEnter = (geo) => {
    const stateName = geo.properties.st_nm || geo.properties.NAME_1;
    if (!stateName) return;
    if (hideTooltipTimeout.current) clearTimeout(hideTooltipTimeout.current);

    const centroid = geoCentroid(geo);
    const positioning = getTooltipPosition(stateName, centroid);

    setHoveredState(stateName);
    
    // Trigger burst effect first
    setShowBurstEffect(true);
    
    // Show tooltip with slight delay for burst effect
    setTimeout(() => {
      setIsTooltipActive(true);
      setTooltip({ 
        name: stateName, 
        coordinates: centroid,
        ...positioning
      });
      setShowBurstEffect(false);
    }, 200);
  };

  const handleMouseLeave = () => {
    setHoveredState(null);
    setShowBurstEffect(false);
    if (!isTooltipHovered.current) {
      hideTooltipTimeout.current = setTimeout(() => {
        if (!isTooltipHovered.current) {
          setTooltip(null);
          setIsTooltipActive(false);
        }
      }, 150);
    }
  };

  const handleTooltipEnter = () => {
    if (hideTooltipTimeout.current) clearTimeout(hideTooltipTimeout.current);
    isTooltipHovered.current = true;
    setIsTooltipActive(true);
  };

  const handleTooltipLeave = () => {
    isTooltipHovered.current = false;
    setIsTooltipActive(false);
    hideTooltipTimeout.current = setTimeout(() => {
      setTooltip(null);
      setHoveredState(null);
    }, 150);
  };

  const handleStateClick = (geo) => {
    const stateName = geo.properties.st_nm || geo.properties.NAME_1;
    if (allowedStates.has(stateName?.toLowerCase())) {
      setSelectedState(stateName);
    }
  };

  const getPinAnimationClass = (pinName) => {
    const isHovered = hoveredState === pinName || isTooltipActive && tooltip?.name === pinName;
    
    if (isHovered) {
      return {
        transform: 'scale(1.3) translateY(-5px)',
        filter: 'drop-shadow(0 10px 20px rgba(239, 68, 68, 0.4))',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      };
    }
    
    return {
      transform: 'scale(1) translateY(0px)',
      filter: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.1))',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    };
  };

  const getDirectionIcon = (direction) => {
    switch (direction) {
      case 'top': return '⬆️';
      case 'bottom': return '⬇️';
      case 'left': return '⬅️';
      case 'right': return '➡️';
      default: return '📍';
    }
  };

  const getRegionBadge = (stateName) => {
    if (NORTH_INDIA_STATES.includes(stateName)) return 'North';
    if (SOUTH_INDIA_STATES.includes(stateName)) return 'South';
    if (EAST_INDIA_STATES.includes(stateName)) return 'East';
    if (WEST_INDIA_STATES.includes(stateName)) return 'West';
    if (CENTRAL_INDIA_STATES.includes(stateName)) return 'Central';
    return 'India';
  };

  return (
    <div className="relative w-full h-screen">
      {/* Custom CSS for enhanced animations */}
      <style jsx>{`
        @keyframes pulse-glow {
          0%, 100% {
            opacity: 0.6;
            transform: scale(1);
          }
          50% {
            opacity: 0.8;
            transform: scale(1.1);
          }
        }
        
        @keyframes emerge-from-pin {
          0% {
            transform: scale(0) translateY(10px);
            opacity: 0;
            filter: blur(2px);
          }
          50% {
            transform: scale(0.8) translateY(5px);
            opacity: 0.7;
            filter: blur(1px);
          }
          100% {
            transform: scale(1) translateY(0);
            opacity: 1;
            filter: blur(0px);
          }
        }
        
        @keyframes pin-burst {
          0% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.6); opacity: 0.4; }
          100% { transform: scale(2); opacity: 0; }
        }
        
        .tooltip-emerge {
          animation: emerge-from-pin 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        
        .pin-burst-effect {
          animation: pin-burst 0.3s ease-out forwards;
        }
        
        .pin-hover {
          animation: pulse-glow 1.2s infinite ease-in-out;
        }
      `}</style>

      <ComposableMap
        projection="geoMercator"
        projectionConfig={{ scale: 1000, center: [80, 22] }}
        style={{ width: "100%", height: "100%" }}
      >
          {/* STATES */}
          <Geographies geography={INDIA_GEO_JSON}>
            {({ geographies }) =>
              geographies.map((geo) => {
                const stateName = geo.properties.st_nm || geo.properties.NAME_1;
                const isClickable = allowedStates.has(stateName?.toLowerCase() || "");
                const isSelected = selectedState === stateName;
                // Remove hover logic for states

                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    onClick={() => isClickable && handleStateClick(geo)}
                    style={{
                      default: {
                        fill: isSelected
                          ? "#42A5F5"
                          : isClickable
                          ? "#E3F2FD"
                          : "#E0E0E0",
                        stroke: "#999",
                        strokeWidth: 0.5,
                        outline: "none",
                        cursor: isClickable ? "pointer" : "default",
                        transition: "all 0.2s ease-in-out",
                      },
                      hover: {
                        fill: isSelected
                          ? "#42A5F5"
                          : isClickable
                          ? "#90CAF9"
                          : "#E0E0E0",
                        outline: "none",
                      },
                    }}
                  />
                );
              })
            }
          </Geographies>

          {/* PINS */}
          {statePins.map(({ name, coordinates }) => {
            const isHovered = hoveredState === name || (isTooltipActive && tooltip?.name === name);
            const pinStyle = getPinAnimationClass(name);
            const isBursting = showBurstEffect && hoveredState === name;

            // Pin hover handlers
            const handlePinMouseEnter = () => {
              if (hideTooltipTimeout.current) clearTimeout(hideTooltipTimeout.current);
              setHoveredState(name);
              setShowBurstEffect(true);
              const centroid = coordinates;
              const positioning = getTooltipPosition(name, centroid);
              setTimeout(() => {
                setIsTooltipActive(true);
                setTooltip({
                  name,
                  coordinates: centroid,
                  ...positioning
                });
                setShowBurstEffect(false);
              }, 200);
            };
            const handlePinMouseLeave = () => {
              setHoveredState(null);
              setShowBurstEffect(false);
              if (!isTooltipHovered.current) {
                hideTooltipTimeout.current = setTimeout(() => {
                  if (!isTooltipHovered.current) {
                    setTooltip(null);
                    setIsTooltipActive(false);
                  }
                }, 150);
              }
            };

            return (
              <Marker key={name} coordinates={coordinates}>
                <g
                  style={{ pointerEvents: "auto", ...pinStyle }}
                  onMouseEnter={handlePinMouseEnter}
                  onMouseLeave={handlePinMouseLeave}
                >
                  {/* Burst effect circle */}
                  {isBursting && (
                    <circle
                      r={8}
                      cy={-20}
                      className="fill-red-400 pin-burst-effect"
                    />
                  )}

                  {/* Enhanced pulsing circle for hovered state */}
                  <circle
                    r={isHovered ? 12 : 8}
                    cy={-3}
                    cx={3}
                    className={`fill-red-400 ${isHovered ? 'pin-hover' : 'opacity-60'}`}
                    style={{
                      animation: isHovered
                        ? "pulse-glow 1s cubic-bezier(0, 0, 0.2, 1) infinite"
                        : "ping 1s cubic-bezier(0, 0, 0.2, 1) infinite",
                      opacity: isHovered ? 0.8 : 0.6,
                    }}
                  />

                  {/* Additional glow effect when hovered */}
                  {isHovered && (
                    <circle
                      r={18}
                      cy={-3}
                      cx={3}
                      className="fill-red-300 opacity-25"
                      style={{
                        animation: "pulse-glow 1.5s ease-in-out infinite",
                      }}
                    />
                  )}

                  <MapPin
                    className={`text-red-600 drop-shadow-lg ${isHovered ? 'text-red-700' : ''}`}
                    style={{
                      width: isHovered ? 20 : 16,
                      height: isHovered ? 20 : 16,
                      transform: `translate(${isHovered ? -10 : -8}px, ${isHovered ? -28 : -24}px)`,
                      transition: 'all 0.3s ease-out',
                    }}
                  />
                </g>
              </Marker>
            );
          })}

          {/* TOOLTIP */}
          {tooltip && tooltip.coordinates && (
            <Marker coordinates={tooltip.coordinates}>
              <foreignObject
                x={tooltip.x}
                y={tooltip.y}
                width={tooltip.tooltipWidth}
                height={tooltip.tooltipHeight}
                style={{ pointerEvents: "none" }}
              >
                <AnimatedTooltip 
                  open={isTooltipActive} 
                  direction={tooltip.direction}
                  stateName={tooltip.name}
                  tooltipWidth={tooltip.tooltipWidth}
                  tooltipHeight={tooltip.tooltipHeight}
                >
                  <div
                    className="tooltip-emerge p-3 h-full"
                    onMouseEnter={handleTooltipEnter}
                    onMouseLeave={handleTooltipLeave}
                    style={{ pointerEvents: "auto" }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-red-500" />
                        <span className="font-semibold text-sm text-gray-800">{tooltip.name}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <iframe width={tooltip.iframeWidth} height={tooltip.iframeHeight} src="https://www.youtube.com/embed/EG4gFxczkH8?si=rlNMGiPi_BRwyUIh" title="YouTube video player" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen></iframe>
                    </div>
                  </div>
                </AnimatedTooltip>
              </foreignObject>
            </Marker>
          )}
  {/* ...existing code... */}
      </ComposableMap>
    </div>
  );
};

export default IndiaMap;
import React, { useId } from "react";

interface MedallionFrameProps {
  fill: string;
  stroke: string;
  isOutline?: boolean;
  /** Optional class applied to the rotating watch-bezel degree tick ring */
  bezelClassName?: string;
}

const DEGREE_TICKS = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330] as const;

/**
 * Shared 120x120 sanctuary medallion housing:
 *  a) Recessed outer chamfered bezel ring with 12 precision watch-bezel degree ticks
 *  b) Darker radial inner cavity plate so sculpted motifs pop cleanly in Light & Dark modes
 */
export function MedallionFrame({
  fill,
  stroke,
  isOutline = false,
  bezelClassName = "",
}: MedallionFrameProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const cavityGradId = `mf-cav-${uid}`;
  const ringGradId = `mf-ring-${uid}`;

  return (
    <g>
      <defs>
        <radialGradient id={cavityGradId} cx="46%" cy="38%" r="62%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.14" />
          <stop offset="72%" stopColor="#000000" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.42" />
        </radialGradient>
        <linearGradient id={ringGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.3" />
        </linearGradient>
      </defs>

      {/* (a) Recessed outer chamfered watch-bezel ring + 12 precision degree ticks */}
      <g className={bezelClassName} style={{ transformOrigin: "60px 60px" }}>
        <circle
          cx="60"
          cy="60"
          r="56"
          fill="none"
          stroke={stroke}
          strokeOpacity={isOutline ? 0.24 : 0.62}
          strokeWidth={isOutline ? "1.6" : "2.4"}
        />
        <circle
          cx="60"
          cy="60"
          r="51"
          fill="none"
          stroke={isOutline ? stroke : `url(#${ringGradId})`}
          strokeOpacity={isOutline ? 0.16 : 0.85}
          strokeWidth="1.2"
        />
        {DEGREE_TICKS.map((deg) => {
          const isCardinal = deg % 90 === 0;
          return (
            <line
              key={deg}
              x1="60"
              y1={isCardinal ? "3" : "5"}
              x2="60"
              y2={isCardinal ? "11" : "9"}
              transform={`rotate(${deg} 60 60)`}
              stroke={isOutline ? stroke : isCardinal ? "#FFFFFF" : stroke}
              strokeOpacity={isOutline ? (isCardinal ? 0.3 : 0.18) : isCardinal ? 0.72 : 0.56}
              strokeWidth={isCardinal ? "2" : "1.2"}
              strokeLinecap="round"
            />
          );
        })}
      </g>

      {/* (b) Darker inner cavity plate so the sculpted central motif pops cleanly */}
      {!isOutline ? (
        <>
          <circle cx="60" cy="60" r="47" fill={fill} fillOpacity="0.16" />
          <circle cx="60" cy="60" r="47" fill={`url(#${cavityGradId})`} />
          <circle
            cx="60"
            cy="60"
            r="47"
            fill="none"
            stroke="#000000"
            strokeOpacity="0.28"
            strokeWidth="1.4"
          />
          <circle
            cx="60"
            cy="60"
            r="45"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.2"
            strokeWidth="0.9"
          />
        </>
      ) : (
        <circle
          cx="60"
          cy="60"
          r="47"
          fill="none"
          stroke={stroke}
          strokeOpacity="0.18"
          strokeWidth="1.1"
          strokeDasharray="3 4"
        />
      )}
    </g>
  );
}

export default MedallionFrame;

"use client";

import React from "react";

const DELAYS = ["1.25s", "1.32s", "1.39s", "1.46s", "1.42s", "1.49s", "1.56s", "1.63s"];

export default function LogoGrid() {
  return (
    <div className="logos" aria-label="Trusted enterprise teams">
      {/* 1. OCEANEX */}
      <div className="cell fade-up" style={{ "--d": DELAYS[0] } as React.CSSProperties}>
        <svg viewBox="0 0 28 20" fill="none" aria-hidden="true">
          <path
            d="M2 7.5c4-3 8-3 12 0s8 3 12 0"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
          />
          <path
            d="M2 13.5c4-3 8-3 12 0s8 3 12 0"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        </svg>
        <span className="mark-lbl">OCEANEX</span>
      </div>

      {/* 2. Nordhavn */}
      <div className="cell fade-up" style={{ "--d": DELAYS[1] } as React.CSSProperties}>
        <span className="nordhavn">Nordhavn</span>
      </div>

      {/* 3. BLUEGATE */}
      <div className="cell fade-up" style={{ "--d": DELAYS[2] } as React.CSSProperties}>
        <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <rect x="2" y="7" width="3.5" height="10" rx="1" />
          <rect x="8.25" y="2" width="3.5" height="15" rx="1" />
          <rect x="14.5" y="5" width="3.5" height="12" rx="1" />
        </svg>
        <span className="mark-lbl">BLUEGATE</span>
      </div>

      {/* 4. KELPWAY */}
      <div className="cell fade-up" style={{ "--d": DELAYS[3] } as React.CSSProperties}>
        <svg viewBox="0 0 22 20" fill="none" aria-hidden="true">
          <path
            d="M11 3 20 17.5H2L11 3Z"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </svg>
        <span className="mark-lbl kelpway">KELPWAY</span>
      </div>

      {/* 5. TIDELINE */}
      <div className="cell fade-up" style={{ "--d": DELAYS[4] } as React.CSSProperties}>
        <span className="tideline-box">TIDELINE</span>
      </div>

      {/* 6. HARBORIX */}
      <div className="cell fade-up" style={{ "--d": DELAYS[5] } as React.CSSProperties}>
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path
            d="M4.5 3v14M15.5 3v14M4.5 10h11"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
          />
        </svg>
        <span className="mark-lbl">HARBORIX</span>
      </div>

      {/* 7. seaflux */}
      <div className="cell fade-up" style={{ "--d": DELAYS[6] } as React.CSSProperties}>
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth={2.2} />
          <circle cx="10" cy="10" r="2.5" fill="currentColor" />
        </svg>
        <span className="mark-lbl seaflux">seaflux</span>
      </div>

      {/* 8. PORTERRA */}
      <div className="cell fade-up" style={{ "--d": DELAYS[7] } as React.CSSProperties}>
        <svg viewBox="0 0 24 20" fill="currentColor" aria-hidden="true">
          <path d="M2 17 8.5 5.5 13 13l3-4.5L22 17H2Z" />
        </svg>
        <span className="mark-lbl porterra">PORTERRA</span>
      </div>
    </div>
  );
}

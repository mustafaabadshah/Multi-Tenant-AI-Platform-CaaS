"use client";

import React from "react";
import Link from "next/link";

interface HaldenButtonProps {
  label: string;
  href?: string;
  size?: "md" | "lg";
  className?: string;
  labelClassName?: string;
  type?: "button" | "submit";
  disabled?: boolean;
  onClick?: () => void;
}

function ChevronSvg() {
  return (
    <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path
        d="M4.5 2.5 8 6l-3.5 3.5"
        stroke="#0b1d3a"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function HaldenButton({
  label,
  href,
  size = "md",
  className = "",
  labelClassName = "",
  type = "button",
  disabled = false,
  onClick,
}: HaldenButtonProps) {
  const classes = `halden-btn ${size === "lg" ? "lg" : ""} ${className}`.trim();

  const inner = (
    <>
      <span className={labelClassName || undefined}>{label}</span>
      <span className="dot" aria-hidden="true">
        <ChevronSvg />
      </span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={classes} style={{ color: "#ffffff" }}>
        {inner}
      </Link>
    );
  }

  return (
    <button type={type} disabled={disabled} onClick={onClick} className={classes} style={{ color: "#ffffff" }}>
      {inner}
    </button>
  );
}

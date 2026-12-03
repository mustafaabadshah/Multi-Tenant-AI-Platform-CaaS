"use client";

import React from "react";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  hoverable?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = "",
  hoverable = false,
  ...props
}) => {
  return (
    <div
      className={`bg-white/95 backdrop-blur-xs border border-[#0b1d3a]/10 rounded-2xl p-6 shadow-[0_12px_32px_-24px_rgba(11,29,58,0.18)] ${
        hoverable
          ? "hover:border-[#5b7cf0]/40 hover:shadow-[0_16px_36px_-22px_rgba(11,29,58,0.24)] transition-all duration-200"
          : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;

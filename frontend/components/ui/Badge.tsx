"use client";

import React from "react";

export interface BadgeProps {
  children: React.ReactNode;
  variant?: "blue" | "green" | "purple" | "amber" | "red" | "gray";
  size?: "xs" | "sm" | "md";
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = "blue",
  size = "sm",
  className = "",
}) => {
  const variantClasses = {
    blue: "bg-[#5b7cf0]/10 text-[#3b5bdb] border-[#5b7cf0]/25",
    green: "bg-[#2fe0d0]/15 text-[#0b5c55] border-[#2fe0d0]/40",
    purple: "bg-purple-50 text-purple-700 border-purple-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    red: "bg-red-50 text-red-700 border-red-200",
    gray: "bg-[#0b1d3a]/5 text-[#1d2f4f] border-[#0b1d3a]/10",
  };

  const sizeClasses = {
    xs: "px-2 py-0.5 text-[10px]",
    sm: "px-2.5 py-0.5 text-xs",
    md: "px-3 py-1 text-xs",
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
    >
      {children}
    </span>
  );
};

export default Badge;

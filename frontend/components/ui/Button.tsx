"use client";

import React from "react";
import Spinner from "./Spinner";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost" | "outline";
  size?: "xs" | "sm" | "md" | "lg";
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  iconPosition?: "left" | "right";
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = "primary",
  size = "md",
  icon: Icon,
  iconPosition = "left",
  isLoading = false,
  disabled,
  className = "",
  ...props
}) => {
  const baseClasses =
    "inline-flex items-center justify-center font-medium rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";

  const sizeClasses = {
    xs: "px-3 py-1 text-xs gap-1.5",
    sm: "px-3.5 py-1.5 text-xs gap-1.5",
    md: "px-4.5 py-2 text-sm gap-2",
    lg: "px-6 py-2.5 text-base gap-2.5",
  };

  const iconSizes = {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
  };

  const variantClasses = {
    primary:
      "bg-[#0b1d3a] hover:bg-[#1d2f4f] text-white focus:ring-[#5b7cf0] shadow-[0_6px_18px_-8px_rgba(11,29,58,0.45)]",
    secondary:
      "bg-white hover:bg-[#f4f7fc] text-[#0b1d3a] border border-[#0b1d3a]/15 focus:ring-[#5b7cf0]/40 shadow-xs",
    danger: "bg-red-600 hover:bg-red-700 text-white focus:ring-red-500 shadow-xs",
    ghost: "bg-transparent hover:bg-[#0b1d3a]/5 text-[#1d2f4f] focus:ring-[#5b7cf0]/30",
    outline:
      "bg-transparent hover:bg-[#5b7cf0]/10 text-[#5b7cf0] border border-[#5b7cf0] focus:ring-[#5b7cf0]",
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <Spinner size="sm" light={variant === "primary" || variant === "danger"} />
      ) : Icon && iconPosition === "left" ? (
        <Icon size={iconSizes[size]} className="shrink-0" />
      ) : null}
      {children}
      {!isLoading && Icon && iconPosition === "right" ? (
        <Icon size={iconSizes[size]} className="shrink-0" />
      ) : null}
    </button>
  );
};

export default Button;

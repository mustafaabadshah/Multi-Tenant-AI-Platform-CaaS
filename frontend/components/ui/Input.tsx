"use client";

import React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, icon: Icon, className = "", id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-medium text-[#1d2f4f] mb-1">
            {label}
          </label>
        )}
        <div className="relative">
          {Icon && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#1d2f4f]/45">
              <Icon size={16} />
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            className={`w-full bg-white border rounded-xl text-sm text-[#0b1d3a] placeholder:text-[#1d2f4f]/35 transition-colors focus:outline-none focus:ring-2 focus:ring-[#5b7cf0]/20 focus:border-[#5b7cf0] disabled:bg-[#f4f7fc] disabled:text-[#1d2f4f]/50 ${
              Icon ? "pl-9" : "pl-3.5"
            } pr-3.5 py-2.5 ${
              error ? "border-red-300 focus:border-red-500 focus:ring-red-500/20" : "border-[#0b1d3a]/15"
            } ${className}`}
            {...props}
          />
        </div>
        {error ? (
          <p className="mt-1 text-xs text-red-600">{error}</p>
        ) : helperText ? (
          <p className="mt-1 text-xs text-[#1d2f4f]/60">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";

export default Input;

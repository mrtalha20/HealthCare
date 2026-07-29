import { ButtonHTMLAttributes, forwardRef } from "react";
import clsx from "clsx";

interface BigButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger";
}

// Single source of truth for button sizing/contrast across the app.
// Minimum 56px height (well above the 44px WCAG target) because the
// primary users include people with tremors or limited dexterity.
export const BigButton = forwardRef<HTMLButtonElement, BigButtonProps>(
  ({ variant = "primary", className, children, ...props }, ref) => {
    const variantClasses = {
      primary: "bg-blue-700 text-white hover:bg-blue-800",
      secondary: "border-2 border-gray-400 text-gray-800 hover:bg-gray-100",
      danger: "bg-red-700 text-white hover:bg-red-800",
    };

    return (
      <button
        ref={ref}
        className={clsx(
          "min-h-[56px] rounded-xl px-6 py-3 text-lg font-semibold transition-colors",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          variantClasses[variant],
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);
BigButton.displayName = "BigButton";

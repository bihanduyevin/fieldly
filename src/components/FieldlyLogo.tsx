import React from "react";

interface FieldlyLogoProps {
  size?: "sm" | "md" | "lg";
  variant?: "full" | "mark";
  surface?: "auto" | "light";
  className?: string;
}

/**
 * Official Fieldly brand mark.
 * - `variant="full"`: Official checklist mark + "Fieldly" wordmark (exact colours, proportions, lettering).
 * - `variant="mark"`: Square symbol-only checklist mark on a crisp light tile for compact mobile nav & badges.
 * - `surface="auto"`: Blends seamlessly on light icy-blue surfaces and adds a clean white plate in `.dark` mode.
 */
export function FieldlyLogo({
  size = "md",
  variant = "full",
  surface = "auto",
  className = "",
}: FieldlyLogoProps) {
  if (variant === "mark") {
    const dimClass =
      size === "lg" ? "h-12 w-12 rounded-2xl" : size === "sm" ? "h-9 w-9 rounded-xl" : "h-10 w-10 rounded-xl";
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden bg-white border border-[#DCE6F3] shadow-2xs ${dimClass} ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/fieldly-mark.png"
          alt="Fieldly"
          width={512}
          height={512}
          className="h-full w-full object-contain select-none"
        />
      </span>
    );
  }

  const heightClass =
    size === "lg" ? "h-10" : size === "sm" ? "h-6" : "h-7 sm:h-8";

  return (
    <span
      className={`fieldly-brand-plate ${
        surface === "auto" ? "fieldly-brand-plate-auto" : ""
      } ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/media/fieldly-logo.png"
        alt="Fieldly"
        width={839}
        height={226}
        className={`${heightClass} w-auto object-contain fieldly-brand-img select-none`}
      />
    </span>
  );
}

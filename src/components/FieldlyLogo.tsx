import React from "react";

interface FieldlyLogoProps {
  size?: "sm" | "md" | "lg";
  variant?: "full" | "mark";
  className?: string;
}

/**
 * Shared transparent, theme-aware official Fieldly logo.
 * Automatically switches via CSS `.dark` class (navy+green in light mode, white+green in dark mode)
 * with identical dimensions for both assets to prevent layout shift or hydration flash.
 */
export function FieldlyLogo({
  size = "md",
  variant = "full",
  className = "",
}: FieldlyLogoProps) {
  if (variant === "mark") {
    const dimClass =
      size === "lg" ? "h-11 w-11" : size === "sm" ? "h-8 w-8" : "h-9 w-9";
    return (
      <span className={`inline-flex shrink-0 items-center justify-center ${dimClass} ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/fieldly-mark-light.png"
          alt="Fieldly"
          width={512}
          height={512}
          className="fieldly-logo-light h-full w-full object-contain select-none"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/fieldly-mark-dark.png"
          alt="Fieldly"
          width={512}
          height={512}
          className="fieldly-logo-dark h-full w-full object-contain select-none"
        />
      </span>
    );
  }

  const heightClass =
    size === "lg" ? "h-10" : size === "sm" ? "h-6" : "h-7 sm:h-8";

  return (
    <span className={`inline-flex shrink-0 items-center leading-none ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/media/fieldly-logo-light.png"
        alt="Fieldly"
        width={880}
        height={232}
        className={`fieldly-logo-light ${heightClass} w-auto object-contain select-none`}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/media/fieldly-logo-dark.png"
        alt="Fieldly"
        width={880}
        height={232}
        className={`fieldly-logo-dark ${heightClass} w-auto object-contain select-none`}
      />
    </span>
  );
}

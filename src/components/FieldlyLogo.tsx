import React from "react";

export function FieldlyLogo({
  size = "md",
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const iconDim = size === "lg" ? 28 : size === "sm" ? 20 : 24;
  const textClass =
    size === "lg"
      ? "text-2xl font-bold tracking-tight"
      : size === "sm"
      ? "text-lg font-bold tracking-tight"
      : "text-xl font-bold tracking-tight";

  return (
    <span className={`inline-flex items-center gap-2 text-[var(--text-primary)] ${className}`}>
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M14 3C9.02944 3 5 7.02944 5 12C5 17.65 12.1 24.15 13.38 25.25C13.74 25.56 14.26 25.56 14.62 25.25C15.9 24.15 23 17.65 23 12C23 7.02944 18.9706 3 14 3Z"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="14" cy="11.8" r="3.4" stroke="currentColor" strokeWidth="2.4" />
      </svg>
      <span className={textClass}>Fieldly</span>
    </span>
  );
}

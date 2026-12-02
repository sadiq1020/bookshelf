"use client";

export default function Button({
  children,
  variant = "primary",
  type = "button",
  className = "",
  ...props
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-[3px] px-4 py-2 font-mono text-xs uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-50";

  const variants = {
    primary:
      "border border-brass text-brass hover:bg-brass hover:text-bg",
    ghost:
      "border border-line bg-transparent text-muted hover:border-brass-dim hover:text-text",
    danger:
      "border border-danger text-danger hover:bg-danger hover:text-text",
  };

  return (
    <button
      type={type}
      className={`${base} ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

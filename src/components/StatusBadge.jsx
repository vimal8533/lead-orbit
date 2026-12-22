const BADGE_VARIANTS = {
  success: "bg-success-container text-on-success-container px-2.5 py-0.5",
  warning: "bg-warning-container text-on-warning-container px-2.5 py-0.5",
  error: "bg-light-error-container text-light-on-error-container px-2.5 py-0.5",
  info: "bg-info-container text-on-info-container px-2.5 py-0.5",
  numeric:
    "justify-center min-w-[22px] px-1.5 py-0.5 bg-light-surface-container-high text-light-on-surface tabular-nums",
};

export default function StatusBadge({ children, variant = "info", className = "", ...props }) {
  const variantClass = BADGE_VARIANTS[variant] || BADGE_VARIANTS.info;

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 rounded-full font-label text-label-sm ${variantClass} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}

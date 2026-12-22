const VARIANT_CLASSES = {
  primary:
    "bg-light-primary-container text-light-on-primary-container hover:bg-light-primary focus-visible:ring-light-primary focus-visible:ring-offset-2",
  secondary:
    "bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low focus-visible:ring-light-primary focus-visible:ring-offset-2",
  destructive:
    "bg-light-error-container border border-light-error text-light-on-error-container hover:bg-light-error hover:text-light-on-error focus-visible:ring-light-error focus-visible:ring-offset-2",
  icon:
    "w-9 h-9 p-0 bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface focus-visible:ring-light-primary",
};

export default function Button({
  children,
  variant = "primary",
  type = "button",
  disabled = false,
  icon = "",
  className = "",
  ...props
}) {
  const isIconOnly = variant === "icon";
  const baseClasses =
    "inline-flex items-center justify-center gap-2 rounded font-label text-label-lg focus-visible:outline-none focus-visible:ring-2 transition-colors duration-state-change ease-state-change";
  const sizeClasses = isIconOnly ? "" : "px-4 py-2";
  const stateClasses = disabled
    ? "bg-light-surface-container-highest text-light-on-surface-variant cursor-not-allowed opacity-70 border border-transparent"
    : VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${baseClasses} ${sizeClasses} ${stateClasses} ${className}`}
      {...props}
    >
      {icon ? (
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {children}
    </button>
  );
}

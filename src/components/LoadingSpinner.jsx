const SIZE_CLASSES = {
  sm: "w-4 h-4 border-2",
  md: "w-5 h-5 border-2",
  lg: "w-7 h-7 border-[3px]",
};

export default function LoadingSpinner({ size = "md", label = "Loading...", className = "" }) {
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <span role="status" aria-live="polite" className={`inline-flex items-center gap-2 ${className}`}>
      <span
        aria-hidden="true"
        className={`${sizeClass} rounded-full border-light-outline-variant border-t-light-primary animate-spin`}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}

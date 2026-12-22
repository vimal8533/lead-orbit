export default function Textarea({
  id,
  label,
  rows = 3,
  hint = "",
  error = "",
  className = "",
  textareaClassName = "",
  ...props
}) {
  const descriptionId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const hasError = Boolean(error);

  const stateClasses = hasError
    ? "border-light-error focus:border-light-error focus:ring-2 focus:ring-light-error"
    : "border-light-outline-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary-container";

  return (
    <label htmlFor={id} className={`flex flex-col gap-1.5 ${className}`}>
      {label ? (
        <span className="font-label text-label-md text-light-on-surface">{label}</span>
      ) : null}

      <textarea
        id={id}
        rows={rows}
        aria-invalid={hasError || undefined}
        aria-describedby={descriptionId}
        className={`w-full px-3 py-2 rounded bg-light-surface-container-lowest border text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:outline-none transition-colors duration-state-change resize-y ${stateClasses} ${textareaClassName}`}
        {...props}
      />

      {hasError ? (
        <span
          id={`${id}-error`}
          role="alert"
          className="font-body text-body-sm text-light-error flex items-center gap-1"
        >
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            error
          </span>
          <span>{error}</span>
        </span>
      ) : hint ? (
        <span id={`${id}-hint`} className="font-body text-body-sm text-light-on-surface-variant">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

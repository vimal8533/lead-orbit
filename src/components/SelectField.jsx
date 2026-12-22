export default function SelectField({
  id,
  label,
  options = [],
  placeholder = "",
  hint = "",
  error = "",
  className = "",
  selectClassName = "",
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

      <select
        id={id}
        aria-invalid={hasError || undefined}
        aria-describedby={descriptionId}
        className={`w-full px-3 py-2 rounded bg-light-surface-container-lowest border text-light-on-surface font-body text-body-md focus:outline-none transition-colors duration-state-change ${stateClasses} ${selectClassName}`}
        {...props}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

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

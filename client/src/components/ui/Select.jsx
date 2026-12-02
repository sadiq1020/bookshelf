export default function Select({
  label,
  id,
  error,
  children,
  className = "",
  ...props
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={id}
          className="font-mono text-[11px] uppercase tracking-widest text-muted"
        >
          {label}
        </label>
      )}
      <select
        id={id}
        className={`w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-sm text-text transition-colors focus:border-brass ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

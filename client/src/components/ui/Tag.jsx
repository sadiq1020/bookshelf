export default function Tag({ children, className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[2px] border border-line bg-surface-2 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-muted ${className}`}
    >
      {children}
    </span>
  );
}

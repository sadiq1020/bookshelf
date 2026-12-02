export default function Skeleton({ className = "h-4 w-full" }) {
  return (
    <div
      className={`animate-pulse rounded-[2px] border border-line/60 bg-surface ${className}`}
    />
  );
}

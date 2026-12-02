const COVER_COLORS = [
  "bg-cover-oxblood",
  "bg-cover-forest",
  "bg-cover-ink",
  "bg-cover-ochre",
  "bg-cover-plum",
  "bg-cover-slate",
  "bg-cover-rust",
];

export function formatPrice(price) {
  if (price === undefined || price === null || Number.isNaN(Number(price))) {
    return "—";
  }
  return `$${Number(price).toFixed(2)}`;
}

export function formatDate(dateString) {
  if (!dateString) return "—";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function coverColorFor(title = "") {
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = (hash * 31 + title.charCodeAt(i)) >>> 0;
  }
  return COVER_COLORS[hash % COVER_COLORS.length];
}

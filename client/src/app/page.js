"use client";

import { toast } from "sonner";
import { BookOpen } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Tag from "@/components/ui/Tag";
import Spinner from "@/components/ui/Spinner";
import Skeleton from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";

const coreSwatches = [
  { name: "bg", hex: "#0F0E0C", cls: "bg-bg" },
  { name: "surface", hex: "#171510", cls: "bg-surface" },
  { name: "surface-2", hex: "#1E1B15", cls: "bg-surface-2" },
  { name: "line", hex: "#2A261E", cls: "bg-line" },
  { name: "brass", hex: "#C9A45C", cls: "bg-brass" },
  { name: "brass-dim", hex: "#8F7440", cls: "bg-brass-dim" },
  { name: "danger", hex: "#A8483C", cls: "bg-danger" },
  { name: "success", hex: "#7C9A6B", cls: "bg-success" },
];

const coverSwatches = [
  { name: "oxblood", hex: "#6E2A2A", cls: "bg-cover-oxblood" },
  { name: "forest", hex: "#26402F", cls: "bg-cover-forest" },
  { name: "ink", hex: "#20304A", cls: "bg-cover-ink" },
  { name: "ochre", hex: "#7A5A22", cls: "bg-cover-ochre" },
  { name: "plum", hex: "#46283F", cls: "bg-cover-plum" },
  { name: "slate", hex: "#2E3A3E", cls: "bg-cover-slate" },
  { name: "rust", hex: "#7B3F22", cls: "bg-cover-rust" },
];

export default function DesignSystemPreviewPage() {
  return (
    <div className="space-y-14">
      {/* Intro */}
      <section className="border-b border-line pb-8">
        <p className="font-mono text-[11px] uppercase tracking-widest text-brass">
          Design System Preview
        </p>
        <h1 className="mt-2 font-serif text-4xl tracking-tight text-text sm:text-5xl">
          A quiet <span className="italic text-brass">private</span> reading room
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
          Temporary showcase of the typography, color tokens, and reusable UI
          components before building the Bookshelf pages.
        </p>
      </section>

      {/* Type scale */}
      <section className="space-y-5">
        <h2 className="font-mono text-[11px] uppercase tracking-widest text-faint">
          01 / Typography
        </h2>
        <div className="space-y-4 rounded-[4px] border border-line bg-surface p-6">
          <div className="font-serif text-3xl text-text">
            Newsreader Heading —{" "}
            <span className="italic text-brass">italic emphasis</span>
          </div>
          <div className="font-serif text-xl text-text">
            Newsreader Subheading — Designing Data-Intensive Applications
          </div>
          <p className="text-sm leading-relaxed text-muted">
            Hanken Grotesk Body — Clean, legible prose for descriptions, form
            help text, and API responses in the reading room.
          </p>
          <p className="font-mono text-[11px] uppercase tracking-widest text-faint">
            IBM Plex Mono — CATALOG NO. 042 · IN STOCK · $32.50
          </p>
        </div>
      </section>

      {/* Colors */}
      <section className="space-y-5">
        <h2 className="font-mono text-[11px] uppercase tracking-widest text-faint">
          02 / Palette &amp; Book Cover Swatches
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {coreSwatches.map((swatch) => (
            <div
              key={swatch.name}
              className="flex items-center gap-3 rounded-[3px] border border-line bg-surface p-3"
            >
              <span
                className={`h-8 w-8 shrink-0 rounded-[2px] border border-line ${swatch.cls}`}
              />
              <div className="min-w-0">
                <p className="font-mono text-xs text-text">{swatch.name}</p>
                <p className="font-mono text-[10px] text-faint">{swatch.hex}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-7">
          {coverSwatches.map((swatch) => (
            <div
              key={swatch.name}
              className="rounded-[3px] border border-line bg-surface p-2.5"
            >
              <div
                className={`h-12 w-full rounded-[2px] border border-line ${swatch.cls}`}
              />
              <p className="mt-2 font-mono text-[11px] text-text">
                {swatch.name}
              </p>
              <p className="font-mono text-[10px] text-faint">{swatch.hex}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Components */}
      <section className="space-y-5">
        <h2 className="font-mono text-[11px] uppercase tracking-widest text-faint">
          03 / UI Components
        </h2>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Buttons, Tags, Spinner, Skeleton */}
          <div className="space-y-6 rounded-[4px] border border-line bg-surface p-6">
            <div className="space-y-2.5">
              <p className="font-mono text-[10px] uppercase tracking-widest text-faint">
                Buttons &amp; Toast
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="primary"
                  onClick={() => toast.success("Book saved to shelf.")}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Primary (Toast)
                </Button>
                <Button variant="ghost">Ghost</Button>
                <Button
                  variant="danger"
                  onClick={() => toast.error("Duplicate title and author.")}
                >
                  Danger (Toast)
                </Button>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="font-mono text-[10px] uppercase tracking-widest text-faint">
                Tags &amp; Loading States
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Tag>Programming</Tag>
                <Tag>Databases</Tag>
                <Tag>Classic</Tag>
                <Spinner />
              </div>
              <div className="space-y-2 pt-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          </div>

          {/* Form controls */}
          <div className="space-y-4 rounded-[4px] border border-line bg-surface p-6">
            <Input
              id="preview-title"
              label="Book Title"
              placeholder="e.g. Clean Code"
            />
            <Select id="preview-genre" label="Genre" defaultValue="Programming">
              <option value="Programming">Programming</option>
              <option value="Databases">Databases</option>
              <option value="Sci-Fi">Sci-Fi</option>
            </Select>
            <Textarea
              id="preview-notes"
              label="Notes"
              rows={2}
              placeholder="Optional catalog notes..."
            />
          </div>
        </div>

        <EmptyState
          title="No books match this filter"
          description="Try clearing your search query or adding a new volume to the shelf."
          action={<Button variant="primary">Reset filters</Button>}
        />
      </section>
    </div>
  );
}

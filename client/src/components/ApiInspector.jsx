"use client";

import { useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import {
  clearApiLogs,
  getApiLogsServerSnapshot,
  getApiLogsSnapshot,
  subscribeApiLogs,
} from "@/lib/api";

function statusColor(status) {
  if (status >= 200 && status < 300) return "text-success";
  if (status >= 400 && status < 500) return "text-brass";
  return "text-danger";
}

export default function ApiInspector() {
  const [open, setOpen] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  const logs = useSyncExternalStore(
    subscribeApiLogs,
    getApiLogsSnapshot,
    getApiLogsServerSnapshot
  );

  return (
    <>
      <footer className="relative z-10 border-t border-line">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5 font-mono text-[11px] uppercase tracking-widest text-faint">
          <span>Built for learning MongoDB</span>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            className="rounded-[3px] border border-line px-2.5 py-1 text-[10px] text-muted transition-colors hover:border-brass-dim hover:text-brass"
          >
            Inspector {logs.length > 0 ? `(${logs.length})` : ""}
          </button>
        </div>
      </footer>

      {open && (
        <aside
          aria-label="API Inspector"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface font-mono text-xs text-text"
        >
          <div className="mx-auto flex max-w-5xl items-center justify-between border-b border-line px-6 py-2.5">
            <span className="text-[11px] uppercase tracking-widest text-muted">
              API Inspector · Last {logs.length} of 10 calls
            </span>
            <div className="flex items-center gap-3">
              {logs.length > 0 && (
                <button
                  type="button"
                  onClick={clearApiLogs}
                  className="text-[10px] uppercase tracking-wider text-faint hover:text-text"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Inspector"
                className="text-muted hover:text-brass"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mx-auto max-h-64 max-w-5xl overflow-y-auto px-6 py-2">
            {logs.length === 0 ? (
              <p className="py-4 text-[11px] text-faint">
                No API calls recorded yet. Interact with the shelf to see requests here.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {logs.map((entry) => {
                  const isExpanded = expandedId === entry.id;
                  return (
                    <li key={entry.id} className="py-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : entry.id)
                        }
                        className="flex w-full flex-wrap items-center justify-between gap-3 text-left hover:text-brass"
                      >
                        <span className="min-w-0 truncate">
                          <span className="text-text">{entry.method}</span>{" "}
                          <span className="text-muted">{entry.url}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-4 text-[11px]">
                          <span className={statusColor(entry.status)}>
                            {entry.status || "ERR"}
                          </span>
                          <span className="text-faint">{entry.durationMs}ms</span>
                          <span className="text-brass-dim">{entry.mongoMethod}</span>
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="mt-2 grid gap-2 rounded-[3px] border border-line bg-bg p-3 text-[11px] sm:grid-cols-2">
                          <div>
                            <p className="mb-1 text-[10px] uppercase tracking-wider text-faint">
                              Request Body
                            </p>
                            <pre className="max-h-36 overflow-auto text-muted">
                              {entry.requestBody !== undefined
                                ? JSON.stringify(entry.requestBody, null, 2)
                                : "—"}
                            </pre>
                          </div>
                          <div>
                            <p className="mb-1 text-[10px] uppercase tracking-wider text-faint">
                              Response JSON
                            </p>
                            <pre className="max-h-36 overflow-auto text-muted">
                              {entry.responseBody !== null
                                ? JSON.stringify(entry.responseBody, null, 2)
                                : "—"}
                            </pre>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      )}
    </>
  );
}

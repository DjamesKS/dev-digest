import type { LogLine } from "@devdigest/ui";
import type { RunTrace } from "@devdigest/shared";

interface RawEvent {
  t: string;
  kind: string;
  msg: string;
}

/** Map run-bus events to the LiveLogStream LogLine shape. */
export function eventsToLog(events: RawEvent[]): LogLine[] {
  return events.map((e) => ({ t: e.t, k: e.kind as LogLine["k"], m: e.msg }));
}

/** Map a persisted trace's log to the LiveLogStream LogLine shape. */
export function traceLog(trace: RunTrace | undefined): LogLine[] {
  return trace?.log.map((l) => ({ t: l.t, k: l.kind as LogLine["k"], m: l.msg })) ?? [];
}

/** Seconds-formatted duration. */
export function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

/** Token in→out summary (e.g. "12k→1.5k"). */
export function formatTokens(tokensIn: number, tokensOut: number): string {
  return `${(tokensIn / 1000).toFixed(0)}k→${(tokensOut / 1000).toFixed(1)}k`;
}

/**
 * USD cost of a run (e.g. "$0.06", "$0.014", "$0.0013"). A run without cost
 * data → "—", never "$0.00". Up to 4 decimals with trailing zeros trimmed, so
 * tiny costs stay legible without padding larger ones.
 */
export function formatCost(costUsd: number | null | undefined): string {
  if (costUsd == null) return "—";
  const s = costUsd.toFixed(4).replace(/\.?0+$/, "");
  return `$${s || "0"}`;
}

/** Rough token estimate for a prompt-assembly block (chars/4) — a client-side
    display aid only, not the real per-slot token accounting (that's server-side
    total tokens_in/out already shown in the Stats section). */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

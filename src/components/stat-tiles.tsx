import { GAME_LABELS, type GameType } from "@/lib/challenges/types";
import type { TypeStats } from "@/lib/stats/types";

export function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <div className="panel border border-line px-3 py-3">
      <p className="display text-2xl leading-none font-semibold tabular-nums text-coral">{value}</p>
      <p className="mt-1.5 text-xs font-medium text-ink/55">{label}</p>
    </div>
  );
}

export function TypeStatsList({ rows }: { rows: TypeStats[] }) {
  if (rows.length === 0) return null;
  return (
    <section className="panel border border-line p-4">
      <h2 className="text-xs font-semibold tracking-[0.16em] text-ink/50 uppercase">
        By quiz type
      </h2>
      <ul className="mt-3 grid gap-3">
        {rows.map((row) => (
          <li key={row.type} className="grid gap-1">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-semibold leading-5">{GAME_LABELS[row.type as GameType]}</span>
              <span className="shrink-0 text-xs tabular-nums text-ink/55">
                {row.plays} play{row.plays === 1 ? "" : "s"}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-line/80">
                <div
                  className="h-full rounded-full bg-coral"
                  style={{ width: `${Math.min(100, row.average)}%` }}
                />
              </div>
              <span className="w-24 shrink-0 text-right text-sm tabular-nums text-ink/80">
                avg {row.average} · best {row.best}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

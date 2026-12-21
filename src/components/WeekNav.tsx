import Link from "next/link";

export default function WeekNav({ base, week, season }: { base: string; week: number; season: number }) {
  return (
    <div className="flex items-center gap-2">
      <Link aria-label="Previous week" className={`btn-quiet ${week <= 1 ? "pointer-events-none opacity-40" : ""}`} href={`${base}?week=${week - 1}`}>
        ‹
      </Link>
      <span className="text-sm font-semibold">
        Week {week} · {season}
      </span>
      <Link aria-label="Next week" className={`btn-quiet ${week >= 18 ? "pointer-events-none opacity-40" : ""}`} href={`${base}?week=${week + 1}`}>
        ›
      </Link>
    </div>
  );
}

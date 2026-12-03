// frontend\src\components\projectdetails\SummaryBar.jsx
import { NOTE, cx, pluralize } from "../../utils";
import { Icon } from "../common";

const SUMMARY_NUMBERS = [
    { key: "todo", label: "To do", icon: "circle" },
    { key: "in_progress", label: "In progress", icon: "clock" },
    { key: "completed", label: "Completed", icon: "checkCircle" },
    { key: "total", label: "Total", icon: "layers" },
];

export default function SummaryBar({ summary }) {
    if (!summary) return null;
    const total = Number(summary.total) || 0;
    const completed = Number(summary.completed) || 0;
    const percent = (n) => (total ? (n / total) * 100 : 0);
    const pct = Math.round(percent(completed));
    const text = total ? `${completed} of ${pluralize(total, "task")} completed` : "No tasks yet. Add one to start tracking progress.";
    const segments = [
        { key: "completed", value: completed, tone: "bg-success" },
        { key: "in_progress", value: Number(summary.in_progress) || 0, tone: "bg-accent" },
        { key: "todo", value: Number(summary.todo) || 0, tone: "bg-muted" },
    ].filter((s) => s.value > 0);

    return (
        <section
            aria-label="Task summary"
            className="panel mb-4 grid min-w-0 items-center gap-4 p-4 sm:mb-5 sm:gap-5 sm:p-6 lg:grid-cols-[1.5fr_1fr] lg:gap-10"
        >
            <dl className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-4 sm:gap-y-5 md:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                {SUMMARY_NUMBERS.map(({ key, label, icon }) => (
                    <div key={key} className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                        <span
                            aria-hidden="true"
                            className="grid size-10 shrink-0 place-items-center rounded-2xl bg-accent/10 text-accent-ink sm:size-12 [&>svg]:size-5 sm:[&>svg]:size-6"
                        >
                            <Icon name={icon} size={24} />
                        </span>
                        {/* dt is first in the DOM for screen readers; flex-col-reverse shows the number on top */}
                        <div className="flex min-w-0 flex-col-reverse gap-1">
                            <dt className={cx(NOTE, "font-medium max-sm:line-clamp-2 max-sm:leading-tight sm:truncate")}>{label}</dt>
                            <dd className="text-2xl font-bold leading-none tracking-tight text-ink tabular-nums sm:text-3xl">
                                {Number(summary[key]) || 0}
                            </dd>
                        </div>
                    </div>
                ))}
            </dl>

            <div className="min-w-0 max-lg:border-t max-lg:border-line max-lg:pt-4 sm:max-lg:pt-5 lg:border-l lg:border-line lg:pl-10">
                <div className="mb-2.5 flex items-end justify-between gap-3">
                    <span className={cx(NOTE, "font-medium")}>Progress</span>
                    <strong
                        className={cx(
                            "text-2xl font-bold leading-none tracking-tight tabular-nums",
                            pct === 100 ? "text-success" : "text-ink"
                        )}
                    >
                        {pct}%
                    </strong>
                </div>
                <div
                    className="flex h-2.5 gap-[3px] overflow-hidden rounded-full bg-hover"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuetext={total ? text : "No tasks yet"}
                    aria-label="Completion"
                >
                    {segments.map((s) => (
                        <div
                            key={s.key}
                            aria-hidden="true"
                            className={cx("h-full rounded-full transition-[width] duration-700 ease-premium motion-reduce:transition-none", s.tone)}
                            style={{ width: `${percent(s.value)}%` }}
                        />
                    ))}
                </div>
                <p className={cx(NOTE, "mt-2.5 text-pretty")}>{text}</p>
            </div>
        </section>
    );
}
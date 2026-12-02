// frontend\src\pages\Home.jsx
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, Badge, PriorityBadge, StatusBadge } from "../components/Card";
import { btn } from "../components/form";
import { Icon } from "../components/Icon";
import { useDocumentTitle } from "../hooks";
import { CONTAINER, CTA } from "../layout/Nav";
import { PRIORITIES, STATUSES, TONES, cx } from "../utils";

const SECTION = "scroll-mt-16 py-10 sm:py-14 2xl:py-16";
const EYEBROW = "text-xs font-semibold uppercase tracking-widest";
const H2 = "text-balance text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl 2xl:text-5xl";
const LEAD = "text-sm leading-relaxed text-muted sm:text-base 2xl:text-lg";
const CARD_TITLE = "heading text-base font-semibold leading-snug";
const CARD_TEXT = "text-sm leading-relaxed text-muted";
const MOBILE_FULL = "w-full justify-center sm:w-auto";
const STEPS = [
    { icon: "folder", tone: "blue", title: "Create a project", text: "Give it a name and a short description. You become the owner." },
    { icon: "users", tone: "green", title: "Invite your team", text: "Add teammates by email so work can be assigned to the right people." },
    { icon: "tasks", tone: "amber", title: "Track it to done", text: "Move tasks from Todo to Completed and watch progress update live." },
];
const ASSURANCES = ["No setup wizard", "Invite teammates by email", "Works on any device"];
const ROLES = [
    { name: "Maya Chen", role: "Owner", tone: "blue" },
    { name: "Liam Ortiz", role: "Editor", tone: "green" },
    { name: "Ava Patel", role: "Viewer", tone: "violet" },
];
const PROJECTS = ["Mobile app", "Marketing", "Customer portal"];
const STATUS_COUNTS = [2, 2, 12];
const STATUS_BARS = ["bg-line-strong", "bg-accent", "bg-success"];

function Reveal({ as: Tag = "div", delay = 0, className, ...props }) {
    const ref = useRef(null);
    const [shown, setShown] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el || typeof IntersectionObserver === "undefined") {
            setShown(true);
            return undefined;
        }
        const io = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            setShown(true);
            io.disconnect();
        }, { rootMargin: "0px 0px -8% 0px" });
        io.observe(el);
        return () => io.disconnect();
    }, []);
    return (
        <Tag
            ref={ref}
            className={cx(shown ? "animate-rise" : "opacity-0", "motion-reduce:animate-none motion-reduce:opacity-100", className)}
            style={{ animationDelay: `${delay}ms` }}
            {...props}
        />
    );
}
const SectionHeading = ({ eyebrow, title, description }) => (
    <Reveal className="mx-auto mb-8 max-w-2xl text-center sm:mb-10 2xl:max-w-3xl">
        <p className={cx(EYEBROW, "mb-3 text-accent-ink")}>{eyebrow}</p>
        <h2 className={H2}>{title}</h2>
        <p className={cx(LEAD, "mt-3")}>{description}</p>
    </Reveal>
);
function Hero({ cta }) {
    return (
        <section className="flex min-h-[calc(100svh-4rem)] items-center py-12 text-center sm:py-20 2xl:py-24">
            <div className={CONTAINER}>
                <a
                    href="#features"
                    className="mx-auto mb-7 inline-row max-w-full animate-rise rounded-full border border-line bg-surface py-1.5 pl-3.5 pr-3 text-xs font-medium leading-5 text-ink-2 transition-colors hover:border-line-strong sm:mb-8 sm:text-sm 2xl:mb-10"
                >
                    <Icon name="sparkles" size={14} className="shrink-0 text-accent-ink" />
                    Simple, focused project management
                    <Icon name="chevronRight" size={14} className="shrink-0 text-muted" />
                </a>
                <h1
                    className="mx-auto max-w-4xl animate-rise text-balance text-5xl font-extrabold leading-[1.02] tracking-tighter text-ink sm:text-7xl lg:text-[5.5rem] 2xl:max-w-6xl 2xl:text-[7.5rem]"
                    style={{ animationDelay: "40ms" }}
                >
                    Project management
                </h1>
                <p className="mx-auto mt-6 max-w-xl animate-rise text-lg leading-relaxed text-muted sm:mt-7 sm:text-xl 2xl:mt-10 2xl:max-w-3xl 2xl:text-2xl" style={{ animationDelay: "80ms" }}>
                    Plan projects, assign tasks and track progress with your team, all in one fast, focused workspace.
                </p>
                <div className="mx-auto mt-9 flex w-full max-w-sm animate-rise flex-col items-stretch justify-center gap-3 sm:mt-10 sm:max-w-none sm:flex-row sm:items-center 2xl:mt-14 2xl:gap-4" style={{ animationDelay: "120ms" }}>
                    <Link to={cta.to} className={btn("primary", "xl", "justify-center")}>
                        {cta.label} <Icon name="arrowRight" size={18} />
                    </Link>
                    <Link to={cta.secondary.to} className={btn("secondary", "xl", "justify-center")}>{cta.secondary.label}</Link>
                </div>
                <ul className="mt-8 flex animate-rise flex-col items-center justify-center gap-x-6 gap-y-2.5 text-sm leading-5 text-muted sm:flex-row sm:flex-wrap 2xl:mt-10 2xl:gap-x-10" style={{ animationDelay: "150ms" }}>
                    {ASSURANCES.map((a) => (
                        <li key={a} className="inline-row"><Icon name="checkCircle" size={15} className="shrink-0 text-success" /> {a}</li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
const FeatureCard = ({ icon, tone, title, text, delay = 0, className, children }) => (
    <Reveal
        as="article" delay={delay}
        className={cx("panel flex min-w-0 flex-col gap-4 p-4 transition duration-200 ease-premium hover:border-line-strong sm:p-5", className)}
    >
        <div className="flex items-start gap-3">
            <span className={cx("grid size-9 shrink-0 place-items-center rounded-control", TONES[tone])}>
                <Icon name={icon} size={18} />
            </span>
            <div className="min-w-0">
                <h3 className={CARD_TITLE}>{title}</h3>
                <p className={cx(CARD_TEXT, "mt-1")}>{text}</p>
            </div>
        </div>
        <div aria-hidden="true" className="mt-auto min-w-0 rounded-control border border-line bg-surface-2 p-3">
            {children}
        </div>
    </Reveal>
);
const Check = ({ children }) => (
    <li className="flex items-center gap-2 text-xs leading-4">
        <Icon name="checkCircle" size={14} className="shrink-0 text-success" />
        <span className="text-ink-2">{children}</span>
    </li>
);
const Features = ({ cta }) => (
    <section id="features" className={SECTION}>
        <div className={cx(CONTAINER, "grid gap-8 lg:grid-cols-12 lg:gap-14")}>
            <Reveal className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
                <p className={cx(EYEBROW, "mb-3 text-accent-ink")}>Features</p>
                <h2 className={H2}>Everything your team needs. Nothing it doesn't.</h2>
                <p className={cx(LEAD, "mt-3 max-w-md")}>
                    A small set of tools, done properly, so you spend your time on the work instead of the tool.
                </p>
                <Link to={cta.to} className={btn("secondary", "sm", cx("mt-6", MOBILE_FULL))}>
                    {cta.label} <Icon name="arrowRight" size={16} />
                </Link>
            </Reveal>
            <div className="grid gap-3 md:grid-cols-2 lg:col-span-8">
                <FeatureCard
                    icon="tasks" tone="blue" title="Tasks with real structure"
                    text="Status, priority, assignee and due date on every task."
                >
                    <div className="space-y-2.5">
                        <div className="flex flex-wrap gap-1.5">{PRIORITIES.map((p) => <PriorityBadge key={p} priority={p} />)}</div>
                        <div className="flex flex-wrap gap-1.5">{STATUSES.map((s) => <StatusBadge key={s} status={s} />)}</div>
                        <ul className="space-y-1.5 pt-0.5">
                            <Check>Task has an assignee</Check>
                            <Check>Description is filled in</Check>
                        </ul>
                    </div>
                </FeatureCard>
                <FeatureCard
                    delay={60} icon="users" tone="green" title="Built for teams"
                    text="Invite teammates by email and control who can edit or manage."
                >
                    <ul className="space-y-1.5">
                        {ROLES.map((m) => (
                            <li key={m.name} className="flex items-center gap-2 text-xs leading-4">
                                <Avatar name={m.name} size={22} />
                                <span className="min-w-0 truncate font-medium text-ink">{m.name}</span>
                                <span className="ml-auto shrink-0"><Badge tone={m.tone}>{m.role}</Badge></span>
                            </li>
                        ))}
                    </ul>
                </FeatureCard>
                <FeatureCard
                    icon="barChart" tone="amber" title="Progress at a glance"
                    text="Completion rate, status breakdown and what is overdue."
                >
                    <div className="flex items-end justify-between">
                        <span className="text-xs font-medium leading-4 text-muted">Complete</span>
                        <strong className="text-2xl font-bold leading-none tracking-tight text-ink tabular-nums">75%</strong>
                    </div>
                    <div className="mt-2.5 flex h-1.5 gap-1 overflow-hidden rounded-full">
                        {STATUS_COUNTS.map((n, i) => (
                            <span key={i} className={cx("h-full rounded-full", STATUS_BARS[i])} style={{ flex: `${n} 1 0%` }} />
                        ))}
                    </div>
                    <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5">
                        {STATUSES.map((s, i) => (
                            <li key={s} className="flex items-center gap-1.5">
                                <StatusBadge status={s} />
                                <span className="text-xs font-medium leading-4 text-ink-2 tabular-nums">{STATUS_COUNTS[i]}</span>
                            </li>
                        ))}
                    </ul>
                </FeatureCard>
                <FeatureCard
                    delay={60} icon="search" tone="violet" title="Find anything fast"
                    text="Search, filter, sort, or show only your tasks. Press / to search."
                >
                    <div className="flex h-8 items-center gap-2 rounded-control border border-control bg-surface px-2.5 text-xs leading-4 text-muted">
                        <Icon name="search" size={14} /> Search tasks…
                        <kbd className="ml-auto rounded border border-line-strong px-1.5 text-xs font-medium">/</kbd>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">{PRIORITIES.map((p) => <PriorityBadge key={p} priority={p} />)}</div>
                </FeatureCard>
                <FeatureCard
                    className="md:col-span-2" delay={120} icon="folder" tone="violet" title="Projects that stay organized"
                    text="Every project has a clear owner, a member list and a live summary."
                >
                    <ul className="flex flex-wrap gap-2">
                        {PROJECTS.map((n) => (
                            <li key={n} className="flex items-center gap-2 rounded-control border border-line bg-surface py-1.5 pl-1.5 pr-3 text-xs font-medium leading-4 text-ink">
                                <Avatar name={n} size={22} square />
                                {n}
                            </li>
                        ))}
                        <li className="flex items-center gap-2 rounded-control border border-dashed border-line-strong px-3 py-1.5 text-xs font-medium leading-4 text-muted">
                            <Icon name="plus" size={14} /> New project
                        </li>
                    </ul>
                </FeatureCard>
            </div>
        </div>
    </section>
);
const HowItWorks = () => (
    <section id="how-it-works" className={SECTION}>
        <div className={CONTAINER}>
            <SectionHeading eyebrow="How it works" title="From idea to done in three steps." description="No learning curve. Start in a minute." />
            <ol className="mx-auto grid max-w-5xl gap-3 md:grid-cols-3 2xl:max-w-6xl">
                {STEPS.map((s, i) => (
                    <Reveal
                        as="li" key={s.title} delay={i * 80}
                        className="panel flex flex-col p-4 transition duration-200 ease-premium hover:border-line-strong sm:p-5"
                    >
                        <div className="mb-4 flex items-center justify-between">
                            <span className={cx("grid size-9 place-items-center rounded-control", TONES[s.tone])}>
                                <Icon name={s.icon} size={18} />
                            </span>
                            <span aria-hidden="true" className="text-2xl font-bold leading-none tracking-tight text-line-strong tabular-nums">
                                0{i + 1}
                            </span>
                        </div>
                        <h3 className={CARD_TITLE}>
                            <span className="sr-only">Step {i + 1}: </span>
                            {s.title}
                        </h3>
                        <p className={cx(CARD_TEXT, "mt-1")}>{s.text}</p>
                    </Reveal>
                ))}
            </ol>
        </div>
    </section>
);
const FinalCta = ({ cta }) => (
    <section className={SECTION}>
        <div className={CONTAINER}>
            <Reveal className="mx-auto flex max-w-5xl flex-col gap-6 rounded-2xl border border-line bg-surface p-5 sm:p-8 md:flex-row md:items-center md:justify-between 2xl:max-w-6xl">
                <div className="flex items-start gap-4">
                    <span className={cx("hidden size-11 shrink-0 place-items-center rounded-control sm:grid", TONES.blue)}>
                        <Icon name="sparkles" size={20} />
                    </span>
                    <div>
                        <h2 className="text-balance text-xl font-bold leading-snug tracking-tight text-ink sm:text-2xl">
                            Bring your team's work into focus.
                        </h2>
                        <p className={cx(CARD_TEXT, "mt-1.5 max-w-md")}>
                            Create your first project in under a minute and see exactly where everything stands.
                        </p>
                    </div>
                </div>
                <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-center">
                    <Link to={cta.to} className={btn("primary", "sm", "justify-center")}>
                        {cta.label} <Icon name="arrowRight" size={16} />
                    </Link>
                    <Link to={cta.secondary.to} className={btn("secondary", "sm", "justify-center")}>{cta.secondary.label}</Link>
                </div>
            </Reveal>
        </div>
    </section>
);
export default function Home() {
    useDocumentTitle("Plan projects, assign tasks, track progress");
    return (
        <main id="main" tabIndex={-1} className="w-full focus:outline-none">
            <Hero cta={CTA} />
            <Features cta={CTA} />
            <HowItWorks />
            <FinalCta cta={CTA} />
        </main>
    );
}
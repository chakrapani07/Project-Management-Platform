// src/components/projectdetails/Tabs.jsx
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export default function Tabs({ value, onChange, items }) {
    const listRef = useRef(null);
    const [pill, setPill] = useState(null);
    const [animate, setAnimate] = useState(false);

    const measure = useCallback(() => {
        const el = listRef.current?.querySelector('[role="tab"][aria-selected="true"]');
        if (!el) return;
        setPill({ x: el.offsetLeft, w: el.offsetWidth });
    }, []);

    useLayoutEffect(() => {
        measure();
    }, [value, items, measure]);

    useEffect(() => {
        const list = listRef.current;
        if (!list) return;
        const ro = new ResizeObserver(measure);
        ro.observe(list);
        document.fonts?.ready.then(measure);
        const raf = requestAnimationFrame(() => setAnimate(true));
        return () => {
            ro.disconnect();
            cancelAnimationFrame(raf);
        };
    }, [measure]);

    useEffect(() => {
        const list = listRef.current;
        const el = list?.querySelector('[role="tab"][aria-selected="true"]');
        if (!list || !el || list.scrollWidth <= list.clientWidth) return;
        list.scrollTo({
            left: el.offsetLeft - (list.clientWidth - el.offsetWidth) / 2,
            behavior: "smooth",
        });
    }, [value]);

    const onKeyDown = (e) => {
        const i = items.findIndex((x) => x.id === value);
        const next = {
            ArrowRight: (i + 1) % items.length,
            ArrowLeft: (i - 1 + items.length) % items.length,
            Home: 0,
            End: items.length - 1,
        }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        onChange(items[next].id);
        document.getElementById(`tab-${items[next].id}`)?.focus();
    };

    return (
        <div
            ref={listRef}
            role="tablist"
            aria-label="Project sections"
            onKeyDown={onKeyDown}
            className="relative mx-auto mb-4 flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-full border border-line bg-hover p-1 [scrollbar-width:none] sm:mx-0 sm:inline-flex sm:gap-1 [&::-webkit-scrollbar]:hidden"
        >
            {pill && (
                <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute bottom-1 left-0 top-1 rounded-full bg-accent shadow-raised ${animate
                        ? "transition-[transform,width] duration-300 ease-premium"
                        : ""
                        }`}
                    style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
                />
            )}

            {items.map((item) => {
                const active = item.id === value;
                const Icon = item.icon;

                return (
                    <button
                        key={item.id}
                        id={`tab-${item.id}`}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-controls={active ? `panel-${item.id}` : undefined}
                        tabIndex={active ? 0 : -1}
                        onClick={() => onChange(item.id)}
                        className="group relative z-10 inline-flex min-h-8 flex-none select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold text-muted transition duration-200 ease-premium hover:text-ink focus-visible:outline-offset-1 active:scale-95 aria-selected:text-white aria-selected:hover:text-white sm:min-h-10 sm:gap-2 sm:px-5 sm:py-1.5"
                    >
                        {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
                        {item.label}
                        {item.count != null && (
                            <span className="min-w-5 rounded-full bg-surface px-1.5 text-center text-xs font-semibold tabular-nums text-muted transition-colors duration-200 ease-premium group-aria-selected:bg-white/20 group-aria-selected:text-white">
                                {item.count}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
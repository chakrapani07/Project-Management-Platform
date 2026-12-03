// frontend\src\layout\dashboard\bottomnav.jsx
import { NavLink } from "react-router-dom";
import { Icon } from "../../components/common";
import { NAV_ITEMS, cx } from "../../utils";
import { warm } from "./sidebar";
export default function BottomNav() {
    return (
        <div
            className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 lg:hidden"
            style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.5rem)" }}
        >
            <nav
                aria-label="Primary"
                className="pointer-events-auto mx-auto max-w-xs rounded-full border border-line bg-surface/90 p-1 shadow-lg backdrop-blur"
            >
                <ul
                    className="grid gap-0.5"
                    style={{ gridTemplateColumns: `repeat(${NAV_ITEMS.length}, minmax(0, 1fr))` }}
                >
                    {NAV_ITEMS.map((item) => (
                        <li key={item.to}>
                            <NavLink
                                to={item.to}
                                end={item.end}
                                onTouchStart={() => warm(item.to)}
                                className={({ isActive }) =>
                                    cx(
                                        "flex min-h-11 flex-col items-center justify-center gap-px rounded-full px-2 py-1 text-[10px] font-medium leading-tight transition-colors duration-200 focus-visible:-outline-offset-2 motion-reduce:transition-none",
                                        isActive ? "bg-accent-soft font-semibold text-accent" : "text-muted hover:bg-hover hover:text-ink"
                                    )
                                }
                            >
                                <Icon name={item.icon} size={18} />
                                <span className="max-w-full truncate">{item.label}</span>
                            </NavLink>
                        </li>
                    ))}
                </ul>
            </nav>
        </div>
    );
}
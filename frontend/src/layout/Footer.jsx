// frontend\src\layout\Footer.jsx
import { Link } from "react-router-dom";
import { btn } from "../components/form";
import { Icon } from "../components/Icon";
import { APP_NAME, cx } from "../utils";
import { BrandLink, CONTAINER, CTA, NAV_LINKS } from "./Nav";

const EYEBROW = "text-xs font-semibold uppercase tracking-widest";
const CARD_TEXT = "text-sm leading-relaxed text-muted";
const MOBILE_FULL = "w-full justify-center sm:w-auto";
const FOOT_LINK = "inline-block py-1 text-sm text-muted transition-colors hover:text-ink";

const COLUMNS = [
    { title: "Product", links: NAV_LINKS },
    { title: "Account", links: [[CTA.to, CTA.label], [CTA.secondary.to, CTA.secondary.label]] },
];

const AnyLink = ({ to, ...props }) => (to.startsWith("#") ? <a href={to} {...props} /> : <Link to={to} {...props} />);

export default function Footer() {
    return (
        <footer className="w-full pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:pb-8">
            <div className={CONTAINER}>
                <div className="grid gap-8 rounded-2xl border border-line bg-surface p-5 sm:gap-10 sm:p-8 lg:grid-cols-12 lg:gap-12 2xl:p-10">
                    <div className="lg:col-span-6">
                        <BrandLink to="/" size={28} />
                        <p className={cx(CARD_TEXT, "mt-4 max-w-sm")}>
                            Plan projects, assign tasks and track progress with your team, all in one fast, focused workspace.
                        </p>
                        <Link to={CTA.to} className={btn("primary", "sm", cx("mt-6", MOBILE_FULL))}>
                            {CTA.label} <Icon name="arrowRight" size={16} />
                        </Link>
                    </div>
                    <nav className="grid grid-cols-2 gap-6 sm:gap-8 lg:col-span-6 lg:w-full lg:max-w-md lg:justify-self-end" aria-label="Footer">
                        {COLUMNS.map((col) => (
                            <div key={col.title}>
                                <h2 className={cx(EYEBROW, "mb-3 text-ink sm:mb-4")}>{col.title}</h2>
                                <ul className="space-y-1.5">
                                    {col.links.map(([to, label]) => (
                                        <li key={label}><AnyLink to={to} className={FOOT_LINK}>{label}</AnyLink></li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </nav>
                </div>
                <div className="mt-4 flex flex-col-reverse items-center justify-between gap-2 px-1 sm:mt-5 sm:flex-row sm:gap-3">
                    <p className="text-xs leading-4 text-muted">© {new Date().getFullYear()} {APP_NAME}. All rights reserved.</p>
                    <button
                        type="button"
                        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                        className="inline-row py-2 text-xs font-medium leading-4 text-muted transition-colors hover:text-ink"
                    >
                        Back to top <Icon name="arrowRight" size={14} className="-rotate-90" />
                    </button>
                </div>
            </div>
        </footer>
    );
}
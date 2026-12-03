// frontend\src\components\common\Modal.jsx
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { cx, iconBtn } from "../../utils";
import { Icon } from "./Icon";

const FOCUSABLE = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function Modal({ title, onClose, children, className }) {
    const dialogRef = useRef(null);
    const onCloseRef = useRef(onClose);
    const titleId = useId();

    useEffect(() => {
        onCloseRef.current = onClose;
    });

    useEffect(() => {
        const dialog = dialogRef.current;
        const previous = document.activeElement;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        if (dialog && !dialog.contains(document.activeElement)) dialog.focus();
        const onKey = (e) => {
            if (e.key === "Escape") return onCloseRef.current();
            if (e.key !== "Tab" || !dialog) return;
            const items = [...dialog.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
            const first = items[0] ?? dialog;
            const last = items[items.length - 1] ?? dialog;
            const active = document.activeElement;
            if (!items.length || (e.shiftKey ? active === first || active === dialog : active === last)) {
                e.preventDefault();
                (e.shiftKey ? last : first).focus();
            }
        };
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = overflow;
            previous?.focus();
        };
    }, []);

    return createPortal(
        <div
            className="fixed inset-0 z-[60] flex animate-fade items-center justify-center bg-black/50 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-sm sm:items-center sm:p-6"
            onMouseDown={(e) => e.target === e.currentTarget && onCloseRef.current()}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                tabIndex={-1}
                className={cx(
                    "flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-line bg-elevated shadow-float focus:outline-none",
                    "max-sm:animate-sheet sm:animate-pop sm:rounded-panel",
                    className
                )}
            >
                <div className="flex items-center justify-between gap-4 px-4 pb-1 pt-4 sm:px-6 sm:pt-5">
                    <h2 id={titleId} className="min-w-0 break-words text-base font-semibold tracking-tight text-ink sm:text-lg">
                        {title}
                    </h2>
                    <button type="button" className={cx(iconBtn(), "-mr-1.5 sm:mr-0")} onClick={() => onCloseRef.current()} aria-label="Close">
                        <Icon name="x" size={18} />
                    </button>
                </div>
                <div className="overflow-y-auto overscroll-contain px-4 pb-4 pt-2 max-sm:scroll-pb-24 sm:px-6 sm:pb-6 sm:pt-3">{children}</div>
            </div>
        </div>,
        document.body
    );
}
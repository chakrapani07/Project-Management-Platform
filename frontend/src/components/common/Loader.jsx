// frontend\src\components\common\Loader.jsx
import { cx } from "../../utils";
export function Spinner({ className }) {
    return (
        <span
            className={cx("inline-block size-6 animate-spin rounded-full border-[3px] border-line-strong border-t-accent motion-reduce:animate-none", className)}
            role="progressbar"
            aria-label="Loading"
        />
    );
}
export default function PageLoader({ label = "Loading…", fullscreen = false }) {
    return (
        <div className={cx("flex flex-col items-center justify-center gap-3 px-4 py-14 text-center", fullscreen && "min-h-dvh bg-bg")} role="status">
            <Spinner />
            <p className="text-sm text-muted">{label}</p>
        </div>
    );
}
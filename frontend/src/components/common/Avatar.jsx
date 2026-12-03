// frontend\src\components\common\Avatar.jsx
import { cx } from "../../utils";
export default function Avatar({ name = "", size = 36, square = false }) {
    const label = String(name || "").trim();
    const hue = [...(label || "?")].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0) % 360;
    return (
        <span
            className={cx("inline-grid shrink-0 select-none place-items-center font-semibold text-white", square ? "rounded-[28%]" : "rounded-full")}
            aria-hidden="true"
            style={{ width: size, height: size, fontSize: Math.round(size * 0.42), backgroundColor: `oklch(0.52 0.13 ${hue})` }}
        >
            {[...label][0]?.toUpperCase() || "?"}
        </span>
    );
}
// frontend\src\components\common\Skeleton.jsx
import { cx } from "../../utils";
export default function Skeleton({ className }) {
    return <div className={cx("animate-pulse rounded-lg bg-hover motion-reduce:animate-none", className)} aria-hidden="true" />;
}
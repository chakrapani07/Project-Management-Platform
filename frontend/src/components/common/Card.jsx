// frontend\src\components\common\Card.jsx
import { cx } from "../../utils";
export const Card = ({ as: Tag = "section", compact = false, className, ...props }) => (
    <Tag className={cx("panel", compact ? "p-5" : "p-5 sm:p-6", className)} {...props} />
);
export const CardHeader = ({ title, children }) => (
    <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="heading">{title}</h2>
        {children}
    </div>
);
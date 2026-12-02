// frontend\src\components\form.jsx
import { cx } from "../utils";
export const btn = (variant = "secondary", size = "md", extra = "") => cx("btn", `btn-${variant}`, `btn-${size}`, extra);
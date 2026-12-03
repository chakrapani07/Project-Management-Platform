// frontend\src\components\common\ErrorState.jsx
import { Link } from "react-router-dom";
import { btn } from "../../utils";
import EmptyState from "./EmptyState";
const TITLES = { 401: "Session expired", 403: "Access denied", 404: "Not found" };
const NO_RETRY = [401, 403, 404];
export default function ErrorState({ error, onRetry, backTo, fullscreen = false }) {
    const status = error?.status;
    const retryable = Boolean(onRetry) && !NO_RETRY.includes(status);
    const description = status >= 500 || !error?.message ? "An unexpected error occurred. Please try again." : error.message;
    return (
        <EmptyState
            danger
            fullscreen={fullscreen}
            role="alert"
            icon="alertCircle"
            title={TITLES[status] ?? "Something went wrong"}
            description={description}
            action={
                (retryable || backTo) && (
                    <>
                        {retryable && (
                            <button type="button" className={btn("secondary")} onClick={onRetry}>
                                Try again
                            </button>
                        )}
                        {backTo && (
                            <Link className={btn("ghost")} to={backTo}>
                                Go back
                            </Link>
                        )}
                    </>
                )
            }
        />
    );
}
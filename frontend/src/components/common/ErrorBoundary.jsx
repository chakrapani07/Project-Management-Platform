// frontend\src\components\common\ErrorBoundary.jsx
import { Component } from "react";
import { btn } from "../../utils";
import EmptyState from "./EmptyState";
export default class ErrorBoundary extends Component {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch(error) {
        if (import.meta.env.DEV) console.error("UI crashed:", error);
    }
    componentDidUpdate(prev) {
        if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false });
    }
    reset = () => this.setState({ failed: false });
    render() {
        const { children, fullscreen = false } = this.props;
        if (!this.state.failed) return children;
        return (
            <EmptyState
                danger
                fullscreen={fullscreen}
                role="alert"
                icon="alertCircle"
                title="Something went wrong"
                description="An unexpected error occurred in the interface."
                action={
                    fullscreen ? (
                        <>
                            <button type="button" className={btn("primary")} onClick={() => window.location.reload()}>
                                Reload app
                            </button>
                            <button type="button" className={btn("secondary")} onClick={() => window.location.assign("/")}>
                                Go home
                            </button>
                        </>
                    ) : (
                        <>
                            <button type="button" className={btn("primary")} onClick={this.reset}>
                                Try again
                            </button>
                            <button type="button" className={btn("secondary")} onClick={() => window.location.reload()}>
                                Reload page
                            </button>
                        </>
                    )
                }
            />
        );
    }
}
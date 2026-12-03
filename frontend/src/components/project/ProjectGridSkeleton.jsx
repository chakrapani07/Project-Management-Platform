// frontend\src\components\project\ProjectGridSkeleton.jsx
import { Skeleton } from "../common";
const COUNT = 6;
export default function ProjectGridSkeleton() {
    return (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading projects">
            {Array.from({ length: COUNT }, (_, i) => (
                <div key={i} className="panel space-y-3 p-5">
                    <Skeleton className="size-11 rounded-panel" />
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                    <Skeleton className="mt-4 h-4 w-1/2" />
                </div>
            ))}
        </div>
    );
}
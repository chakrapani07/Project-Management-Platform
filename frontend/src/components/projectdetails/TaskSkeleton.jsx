// frontend\src\components\projectdetails\TaskSkeleton.jsx
import { Skeleton } from "../common";
const ROWS = 5;
export default function TaskSkeleton() {
    return (
        <div className="panel divide-y divide-line overflow-hidden" role="status" aria-label="Loading tasks">
            {Array.from({ length: ROWS }, (_, i) => (
                <div key={i} className="flex items-center gap-4 px-5 py-4">
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-3 w-1/3" />
                    </div>
                    <Skeleton className="hidden h-6 w-16 rounded-full sm:block" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                </div>
            ))}
        </div>
    );
}
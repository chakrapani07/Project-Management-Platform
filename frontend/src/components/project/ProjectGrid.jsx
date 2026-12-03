// frontend\src\components\project\ProjectGrid.jsx
import ProjectCard from "./ProjectCard";
export default function ProjectGrid({ items, loading, onEdit, onDelete }) {
    return (
        <div
            className="grid gap-4 transition-opacity aria-busy:pointer-events-none aria-busy:opacity-55 sm:grid-cols-2 xl:grid-cols-3"
            aria-busy={loading}
        >
            {items.map((project) => (
                <ProjectCard key={project.id} project={project} onEdit={onEdit} onDelete={onDelete} />
            ))}
        </div>
    );
}
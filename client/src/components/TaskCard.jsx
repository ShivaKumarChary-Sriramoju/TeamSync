import { ArrowLeft, ArrowRight } from 'lucide-react';

const BTN = 'btn-secondary inline-flex items-center gap-1 px-2 py-1 text-xs';

export default function TaskCard({ task, assignee, canMove, onMove }) {
  const prevCol = task.columnId === 'done' ? 'inprogress' : 'todo';
  const prevLabel = task.columnId === 'done' ? 'Move to In Progress' : 'Move to To Do';
  const nextCol = task.columnId === 'todo' ? 'inprogress' : 'done';
  const nextText = task.columnId === 'todo' ? 'Start' : 'Done';
  const nextTitle = task.columnId === 'todo' ? 'Move to In Progress' : 'Move to Done';

  return (
    <div className="task-card">
      <p className="font-medium">{task.title}</p>
      <div className="flex justify-between items-center gap-2 text-xs text-text-muted pt-1">
        <span className="font-mono truncate">{assignee || 'Unassigned'}</span>
        {canMove && (
          <div className="flex gap-1.5 shrink-0">
            {task.columnId !== 'todo' && (
              <button type="button" onClick={() => onMove(task, prevCol)} title={prevLabel} className={BTN}>
                <ArrowLeft size={16} strokeWidth={1.5} /> Back
              </button>
            )}
            {task.columnId !== 'done' && (
              <button type="button" onClick={() => onMove(task, nextCol)} title={nextTitle} className={BTN}>
                {nextText} <ArrowRight size={16} strokeWidth={1.5} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

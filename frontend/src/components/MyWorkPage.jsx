import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest, pageContent } from '../api.js';
import { isTaskOverdue } from '../taskUtils.js';

function formatDueDate(value) {
  if (!value) return 'No due date';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    .format(new Date(`${value}T00:00:00`));
}

export default function MyWorkPage({ projects, token, onOpenTask }) {
  const [page, setPage] = useState({ content: [], number: 0, totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const projectNames = useMemo(
    () => new Map(projects.map((project) => [String(project.id), project.name])),
    [projects],
  );

  const loadPage = useCallback(async (pageNumber) => {
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams({
        assignedToMe: 'true',
        page: String(pageNumber),
        size: '20',
        sort: 'updatedAt,desc',
      });
      const result = await apiRequest(`/tasks?${query}`, { token });
      setPage({ ...result, content: pageContent(result) });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadPage(0);
  }, [loadPage]);

  return (
    <div className="page-content my-work-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR TASKS</p>
          <h1>My Work</h1>
          <p className="page-subtitle">Tasks assigned to you across projects you can access.</p>
        </div>
      </div>

      {error && <div className="notice notice-error" role="alert">{error}</div>}
      <section className="my-work-list" aria-label="Tasks assigned to you">
        {loading && <div className="inline-loading"><span className="spinner spinner-small" />Loading your tasks…</div>}
        {!loading && !error && page.content.length === 0 && (
          <div className="dashboard-empty">
            <span>✦</span>
            <strong>No tasks assigned to you</strong>
            <p>Tasks assigned to you in your projects will appear here.</p>
          </div>
        )}
        {!loading && !error && page.content.map((task) => (
          <button
            className="my-work-task"
            key={task.id}
            onClick={() => onOpenTask(task.projectId, task.id)}
          >
            <span className={`recent-status recent-status-${task.status.toLowerCase()}`}>
              {task.status === 'DONE' ? '✓' : task.status === 'IN_PROGRESS' ? '◷' : ''}
            </span>
            <span className="my-work-task-copy">
              <strong>{task.title}</strong>
              <small>{projectNames.get(String(task.projectId)) || 'Project'} · {task.priority.toLowerCase()} priority</small>
            </span>
            <span className={`recent-status-label recent-label-${task.status.toLowerCase()}`}>
              {task.status === 'DONE' ? 'Completed' : task.status === 'IN_PROGRESS' ? 'In progress' : 'To do'}
            </span>
            <time className={isTaskOverdue(task) ? 'task-overdue' : ''}>
              {isTaskOverdue(task) ? 'Overdue · ' : ''}{formatDueDate(task.dueDate)}
            </time>
            <span className="project-chevron">›</span>
          </button>
        ))}
      </section>

      {!loading && !error && page.totalPages > 1 && (
        <div className="pagination">
          <button
            className="button button-quiet button-small"
            disabled={page.number <= 0}
            onClick={() => loadPage(page.number - 1)}
          >← Previous</button>
          <span>{page.number + 1} / {page.totalPages} · {page.totalElements} tasks</span>
          <button
            className="button button-quiet button-small"
            disabled={page.number + 1 >= page.totalPages}
            onClick={() => loadPage(page.number + 1)}
          >Next →</button>
        </div>
      )}
    </div>
  );
}

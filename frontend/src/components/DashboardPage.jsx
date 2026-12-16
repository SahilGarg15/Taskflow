import { useEffect, useMemo, useState } from 'react';
import { fetchAllPages } from '../api.js';

const STATUS = {
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  DONE: 'Completed',
};

function formatDate(value) {
  if (!value) return 'Recently';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
    .format(new Date(value));
}

export default function DashboardPage({ projects, token, onOpenProject }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadTasks() {
      setLoading(true);
      setError('');
      try {
        const taskLists = await Promise.all(
          projects.map((project) =>
            fetchAllPages(
              `/projects/${project.id}/tasks`,
              token,
              100,
              'updatedAt,desc',
            ),
          ),
        );
        if (active) setTasks(taskLists.flat());
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadTasks();
    return () => {
      active = false;
    };
  }, [projects, token]);

  const counts = useMemo(() => ({
    total: tasks.length,
    TODO: tasks.filter((task) => task.status === 'TODO').length,
    IN_PROGRESS: tasks.filter((task) => task.status === 'IN_PROGRESS').length,
    DONE: tasks.filter((task) => task.status === 'DONE').length,
  }), [tasks]);

  const projectById = useMemo(
    () => new Map(projects.map((project) => [project.id, project])),
    [projects],
  );
  const recentTasks = useMemo(
    () => [...tasks]
      .sort((left, right) => new Date(right.updatedAt || right.createdAt) - new Date(left.updatedAt || left.createdAt))
      .slice(0, 6),
    [tasks],
  );

  return (
    <div className="page-content dashboard-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Dashboard</h1>
          <p className="page-subtitle">A quick look at the work moving across your projects.</p>
        </div>
        <span className="dashboard-date">{new Intl.DateTimeFormat(undefined, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
        }).format(new Date())}</span>
      </div>

      {error && <div className="notice notice-error" role="alert">{error}</div>}

      <section className="stats-grid" aria-label="Task summary">
        <article className="stat-card stat-card-projects">
          <span className="stat-icon">▦</span>
          <span className="stat-label">Total projects</span>
          <strong>{projects.length}</strong>
          <small>Projects you own or belong to</small>
        </article>
        <article className="stat-card stat-card-total">
          <span className="stat-icon">☷</span>
          <span className="stat-label">Total tasks</span>
          <strong>{loading || error ? '—' : counts.total}</strong>
          <small>{loading ? 'Loading task totals…' : 'Across your projects'}</small>
        </article>
        <article className="stat-card stat-card-todo">
          <span className="stat-icon">○</span>
          <span className="stat-label">Pending</span>
          <strong>{loading || error ? '—' : counts.TODO}</strong>
          <small>Waiting to get started</small>
        </article>
        <article className="stat-card stat-card-progress">
          <span className="stat-icon">◷</span>
          <span className="stat-label">In progress</span>
          <strong>{loading || error ? '—' : counts.IN_PROGRESS}</strong>
          <small>Work underway</small>
        </article>
        <article className="stat-card stat-card-done">
          <span className="stat-icon">✓</span>
          <span className="stat-label">Completed</span>
          <strong>{loading || error ? '—' : counts.DONE}</strong>
          <small>Across all projects</small>
        </article>
      </section>

      <section className="dashboard-lower">
        <div className="dashboard-card recent-card">
          <div className="dashboard-card-heading">
            <div>
              <p className="eyebrow">KEEP THE MOMENTUM</p>
              <h2>Recently updated tasks</h2>
            </div>
            <button className="text-button" onClick={() => onOpenProject(null)}>View projects →</button>
          </div>
          {loading && <div className="inline-loading"><span className="spinner spinner-small" />Loading recent tasks…</div>}
          {!loading && error && <p className="dashboard-load-error">Recent tasks could not be loaded.</p>}
          {!loading && !error && recentTasks.length === 0 && (
            <div className="dashboard-empty">
              <span>✦</span>
              <strong>No tasks to show yet</strong>
              <p>Create a project and add your first task to see activity here.</p>
              <button className="button button-outline button-small" onClick={() => onOpenProject(null)}>Browse projects</button>
            </div>
          )}
          {!loading && recentTasks.map((task) => {
            const project = projectById.get(task.projectId);
            return (
              <button
                className="recent-task-row"
                key={task.id}
                onClick={() => onOpenProject(task.projectId, task.id)}
              >
                <span className={`recent-status recent-status-${task.status.toLowerCase()}`}>
                  {task.status === 'DONE' ? '✓' : task.status === 'IN_PROGRESS' ? '◷' : ''}
                </span>
                <span className="recent-task-copy">
                  <strong>{task.title}</strong>
                  <small>{project?.name || 'Project'} · {task.assignedUserName || 'Unassigned'}</small>
                </span>
                <span className={`recent-status-label recent-label-${task.status.toLowerCase()}`}>
                  {STATUS[task.status] || task.status}
                </span>
                <time>{formatDate(task.updatedAt || task.createdAt)}</time>
                <span className="project-chevron">›</span>
              </button>
            );
          })}
        </div>

        <aside className="dashboard-card project-summary-card">
          <div className="dashboard-card-heading">
            <div><p className="eyebrow">YOUR WORKSPACE</p><h2>Projects</h2></div>
            <button className="text-button" onClick={() => onOpenProject(null)}>See all</button>
          </div>
          {projects.length === 0 ? (
            <div className="project-summary-empty">
              <p>No projects yet. Create one to start organizing your work.</p>
              <button className="button button-primary button-small" onClick={() => onOpenProject(null)}>Create a project</button>
            </div>
          ) : projects.slice(0, 5).map((project) => (
            <button
              className="summary-project-row"
              key={project.id}
              onClick={() => onOpenProject(project.id)}
            >
              <span className="project-dot">{project.name?.slice(0, 1).toUpperCase() || 'P'}</span>
              <span><strong>{project.name}</strong><small>{project.ownerName}</small></span>
              <span className="project-chevron">›</span>
            </button>
          ))}
        </aside>
      </section>
    </div>
  );
}

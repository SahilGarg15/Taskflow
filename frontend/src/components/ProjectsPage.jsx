import { useMemo, useState } from 'react';
import { apiRequest } from '../api.js';
import { getProjectProgress } from '../taskUtils.js';

export default function ProjectsPage({
  projects,
  tasks,
  tasksLoading,
  tasksError,
  currentUserId,
  token,
  onCreated,
  onOpenProject,
  onError,
}) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const progressByProject = useMemo(
    () => getProjectProgress(projects, tasks),
    [projects, tasks],
  );

  async function createProject(event) {
    event.preventDefault();
    setSaving(true);
    onError('');
    try {
      const created = await apiRequest('/projects', {
        token,
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
        }),
      });
      setName('');
      setDescription('');
      setShowForm(false);
      await onCreated(created.id);
    } catch (error) {
      onError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-content projects-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">PLAN AND ORGANIZE</p>
          <h1>Projects</h1>
          <p className="page-subtitle">Keep goals, tasks, and teammates together.</p>
        </div>
        <button className="button button-primary" onClick={() => setShowForm((open) => !open)}>
          <span>+</span> New project
        </button>
      </div>

      {showForm && (
        <form className="create-project-card" onSubmit={createProject}>
          <div className="panel-title-row">
            <div><p className="eyebrow">START SOMETHING NEW</p><h2>Create a project</h2></div>
            <button className="icon-button icon-button-light" type="button" onClick={() => setShowForm(false)} aria-label="Close form">×</button>
          </div>
          <div className="create-project-fields">
            <label className="field">
              <span>Project name</span>
              <input autoFocus value={name} onChange={(event) => setName(event.target.value)} maxLength="150" required placeholder="e.g. Website refresh" />
            </label>
            <label className="field">
              <span>Description <em>optional</em></span>
              <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength="2000" rows="3" placeholder="What are you aiming to accomplish?" />
            </label>
          </div>
          <div className="button-row">
            <button className="button button-primary button-small" disabled={saving}>{saving ? 'Creating…' : 'Create project'}</button>
            <button className="button button-quiet button-small" type="button" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="projects-grid">
        {projects.map((project, index) => {
          const progress = progressByProject.get(String(project.id));
          const percentage = progress?.percentage ?? 0;
          return (
            <button
              className="project-card"
              key={project.id}
              onClick={() => onOpenProject(project.id)}
            >
              <div className={`project-card-mark project-mark-${index % 4}`}>{project.name?.slice(0, 1).toUpperCase() || 'P'}</div>
              <span className="project-card-arrow">↗</span>
              <p className="eyebrow">{String(project.ownerId) === String(currentUserId) ? 'OWNED BY YOU' : 'SHARED WITH YOU'}</p>
              <h2>{project.name}</h2>
              <p className="project-card-description">{project.description || 'No description yet.'}</p>
              <span className="project-progress">
                <span className="project-progress-copy">
                  <span>{tasksLoading ? 'Loading progress…' : tasksError ? 'Progress unavailable' : `${progress?.completed ?? 0} of ${progress?.total ?? 0} tasks complete`}</span>
                  {!tasksLoading && !tasksError && <strong>{percentage}%</strong>}
                </span>
                {!tasksError && (
                  <span
                    className="project-progress-track"
                    role="progressbar"
                    aria-label={`${project.name} completion`}
                    aria-valuemin="0"
                    aria-valuemax="100"
                    aria-valuenow={tasksLoading ? 0 : percentage}
                  >
                    <span style={{ width: tasksLoading ? '0%' : `${percentage}%` }} />
                  </span>
                )}
              </span>
              <span className="project-card-footer"><span className="avatar avatar-tiny">{project.ownerName?.slice(0, 1).toUpperCase()}</span> {project.ownerName} <span className="project-chevron">›</span></span>
            </button>
          );
        })}
        {projects.length === 0 && !showForm && (
          <div className="projects-empty">
            <div className="empty-task-icon">▦</div>
            <h2>Your first project starts here</h2>
            <p>Create a project to bring tasks and people together.</p>
            <button className="button button-primary button-small" onClick={() => setShowForm(true)}>Create a project</button>
          </div>
        )}
      </div>
    </div>
  );
}

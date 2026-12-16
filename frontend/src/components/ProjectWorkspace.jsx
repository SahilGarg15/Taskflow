import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest, fetchAllPages } from '../api.js';
import CommentsPanel from './CommentsPanel.jsx';
import TaskForm from './TaskForm.jsx';
import { filterTasks, isTaskOverdue } from '../taskUtils.js';

function displayDate(value) {
  if (!value) return null;
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    .format(new Date(`${value}T00:00:00`));
}

export default function ProjectWorkspace({
  project: initialProject,
  initialTaskId,
  currentUser,
  token,
  onProjectsChanged,
  onTasksChanged,
  onSelectTask,
  onOpenMembers,
  onError,
}) {
  const [project, setProject] = useState(initialProject);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [savingTask, setSavingTask] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [draggingTaskId, setDraggingTaskId] = useState(null);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState(initialTaskId);
  const [editingProject, setEditingProject] = useState(false);
  const [projectForm, setProjectForm] = useState({
    name: initialProject.name,
    description: initialProject.description || '',
  });
  const [savingProject, setSavingProject] = useState(false);
  const [filters, setFilters] = useState({ status: '', priority: '', assignee: '' });

  const isOwner = String(project.ownerId) === String(currentUser.id);
  const selectedTask = tasks.find((task) => String(task.id) === String(selectedTaskId)) || null;

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    onError('');
    try {
      const [projectData, taskList, memberData] = await Promise.all([
        apiRequest(`/projects/${initialProject.id}`, { token }),
        fetchAllPages(`/projects/${initialProject.id}/tasks`, token, 100, 'createdAt,desc'),
        apiRequest(`/projects/${initialProject.id}/members`, { token }),
      ]);
      setProject(projectData);
      setProjectForm({
        name: projectData.name,
        description: projectData.description || '',
      });
      setTasks(taskList);
      setMembers(Array.isArray(memberData) ? memberData : []);
      setSelectedTaskId((current) =>
        current && taskList.some((task) => String(task.id) === String(current))
          ? current
          : null,
      );
    } catch (error) {
      setLoadError(error.message);
      onError(error.message);
    } finally {
      setLoading(false);
    }
  }, [initialProject.id, token, onError]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    setSelectedTaskId(initialTaskId ?? null);
  }, [initialTaskId]);

  const filteredTasks = useMemo(
    () => filterTasks(tasks, filters),
    [tasks, filters],
  );
  const counts = useMemo(() => ({
    TODO: filteredTasks.filter((task) => task.status === 'TODO').length,
    IN_PROGRESS: filteredTasks.filter((task) => task.status === 'IN_PROGRESS').length,
    DONE: filteredTasks.filter((task) => task.status === 'DONE').length,
  }), [filteredTasks]);
  const hasFilters = Object.values(filters).some(Boolean);

  async function saveTask(data, taskId = null) {
    setSavingTask(true);
    onError('');
    try {
      const saved = await apiRequest(
        taskId ? `/tasks/${taskId}` : `/projects/${project.id}/tasks`,
        {
          token,
          method: taskId ? 'PUT' : 'POST',
          body: JSON.stringify(data),
        },
      );
      setTasks((current) => taskId
        ? current.map((task) => task.id === taskId ? saved : task)
        : [saved, ...current]);
      await onTasksChanged();
      setShowTaskForm(false);
      setEditingTaskId(null);
    } catch (error) {
      onError(error.message);
    } finally {
      setSavingTask(false);
    }
  }

  function moveTaskToStatus(event, status) {
    event.preventDefault();
    const taskId = event.dataTransfer.getData('text/plain');
    const task = tasks.find((item) => String(item.id) === taskId);
    setDraggingTaskId(null);
    if (!task || task.status === status) return;

    saveTask({
      title: task.title,
      description: task.description,
      assignedUserId: task.assignedUserId,
      status,
      priority: task.priority,
      dueDate: task.dueDate,
    }, task.id);
  }

  async function deleteTask(task) {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await apiRequest(`/tasks/${task.id}`, { token, method: 'DELETE' });
      setTasks((current) => current.filter((item) => item.id !== task.id));
      if (String(selectedTaskId) === String(task.id)) setSelectedTaskId(null);
      await onTasksChanged();
    } catch (error) {
      onError(error.message);
    }
  }

  async function saveProject(event) {
    event.preventDefault();
    setSavingProject(true);
    onError('');
    try {
      const updated = await apiRequest(`/projects/${project.id}`, {
        token,
        method: 'PUT',
        body: JSON.stringify({
          name: projectForm.name.trim(),
          description: projectForm.description.trim() || null,
        }),
      });
      setProject(updated);
      setEditingProject(false);
      await onProjectsChanged();
    } catch (error) {
      onError(error.message);
    } finally {
      setSavingProject(false);
    }
  }

  async function deleteProject() {
    if (!window.confirm(`Delete project "${project.name}"? This cannot be undone.`)) return;
    try {
      await apiRequest(`/projects/${project.id}`, { token, method: 'DELETE' });
      await onProjectsChanged();
    } catch (error) {
      onError(error.message);
    }
  }

  const memberCount = members.length + 1;
  const canDeleteProject = !loading && tasks.length === 0 && members.length === 0;

  return (
    <div className="workspace">
      <div className="breadcrumb"><span>Workspace</span><b>/</b><strong>{project.name}</strong></div>
      <section className="project-hero">
        <div className="project-hero-main">
          <div className="project-icon-large">{project.name?.slice(0, 1).toUpperCase() || 'P'}</div>
          <div className="project-title-copy">
            <p className="eyebrow">{isOwner ? 'PROJECT YOU OWN' : 'SHARED PROJECT'}</p>
            {editingProject ? (
              <form className="project-edit-form" onSubmit={saveProject}>
                <input
                  autoFocus
                  value={projectForm.name}
                  onChange={(event) => setProjectForm((form) => ({ ...form, name: event.target.value }))}
                  maxLength="150"
                  required
                />
                <textarea
                  value={projectForm.description}
                  onChange={(event) => setProjectForm((form) => ({ ...form, description: event.target.value }))}
                  rows="2"
                  maxLength="2000"
                  placeholder="Add a project description"
                />
                <div className="button-row">
                  <button className="button button-primary button-small" disabled={savingProject}>
                    {savingProject ? 'Saving…' : 'Save project'}
                  </button>
                  <button className="button button-quiet button-small" type="button" onClick={() => setEditingProject(false)}>Cancel</button>
                </div>
              </form>
            ) : (
              <>
                <h1>{project.name}</h1>
                <p className="project-description">{project.description || 'Add a description to give your team context.'}</p>
              </>
            )}
          </div>
        </div>
        <div className="project-hero-actions">
          <div className="member-count"><span className="avatar-stack"><i>{project.ownerName?.slice(0, 1).toUpperCase()}</i><i>+</i></span><span>{memberCount} {memberCount === 1 ? 'member' : 'members'}</span></div>
          {isOwner && !editingProject && (
            <div className="menu-actions">
              <button className="button button-outline button-small" onClick={() => setEditingProject(true)}>Edit project</button>
              <button
                className="button button-quiet button-small text-danger"
                onClick={deleteProject}
                disabled={!canDeleteProject}
                title={canDeleteProject ? 'Delete this empty project' : 'Remove its tasks and members before deleting'}
              >Delete</button>
            </div>
          )}
        </div>
      </section>

      <div className="workspace-toolbar">
        <div className="section-title">
          <div className="section-icon">☷</div>
          <div>
            <h2>Tasks</h2>
            <p>{filteredTasks.length === tasks.length
              ? `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'} in this project`
              : `Showing ${filteredTasks.length} of ${tasks.length} tasks`}</p>
          </div>
        </div>
        <div className="toolbar-actions">
          <button className="button button-outline button-small" onClick={onOpenMembers}>
            <span>♧</span> Members <span className="count-badge">{memberCount}</span>
          </button>
          <button className="button button-primary button-small" onClick={() => { setEditingTaskId(null); setShowTaskForm((visible) => !visible); }}>
            <span>+</span> Add task
          </button>
        </div>
      </div>

      {tasks.length > 0 && (
        <div className="task-filters" aria-label="Filter project tasks">
          <label className="field task-filter-field">
            <span>Status</span>
            <select
              value={filters.status}
              onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
            >
              <option value="">All statuses</option>
              <option value="TODO">To do</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="DONE">Done</option>
            </select>
          </label>
          <label className="field task-filter-field">
            <span>Priority</span>
            <select
              value={filters.priority}
              onChange={(event) => setFilters((current) => ({ ...current, priority: event.target.value }))}
            >
              <option value="">All priorities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </select>
          </label>
          <label className="field task-filter-field">
            <span>Assignee</span>
            <select
              value={filters.assignee}
              onChange={(event) => setFilters((current) => ({ ...current, assignee: event.target.value }))}
            >
              <option value="">Everyone</option>
              <option value="unassigned">Unassigned</option>
              <option value={String(project.ownerId)}>{project.ownerName} (owner)</option>
              {members.map((member) => (
                <option key={member.userId} value={String(member.userId)}>{member.name}</option>
              ))}
            </select>
          </label>
          {hasFilters && (
            <button
              className="text-button task-filter-reset"
              onClick={() => setFilters({ status: '', priority: '', assignee: '' })}
            >Clear filters</button>
          )}
        </div>
      )}

      {showTaskForm && (
        <section className="task-editor-panel">
          <div className="panel-title-row"><div><p className="eyebrow">NEW WORK ITEM</p><h3>Create a task</h3></div><button className="icon-button icon-button-light" onClick={() => setShowTaskForm(false)} aria-label="Close form">×</button></div>
          <TaskForm
            owner={{ id: project.ownerId, name: project.ownerName }}
            members={members}
            onSave={(data) => saveTask(data)}
            onCancel={() => setShowTaskForm(false)}
            saving={savingTask}
          />
        </section>
      )}

      <div className={selectedTask ? 'workspace-columns has-comments' : 'workspace-columns'}>
        <section className="task-board">
          {loading && <div className="loading-card"><span className="spinner" />Loading project tasks…</div>}
          {!loading && loadError && <div className="notice notice-error" role="alert">Project information could not be loaded.</div>}
          {!loading && !loadError && tasks.length === 0 && (
            <div className="empty-tasks">
              <div className="empty-task-icon">＋</div>
              <h3>No tasks yet</h3>
              <p>Add a task to give your project its first next step.</p>
              <button className="button button-primary button-small" onClick={() => setShowTaskForm(true)}>Create the first task</button>
            </div>
          )}
          {!loading && !loadError && tasks.length > 0 && (
            <div className="task-board-columns">
              {[
                ['TODO', 'To do'],
                ['IN_PROGRESS', 'In progress'],
                ['DONE', 'Completed'],
              ].map(([status, label]) => (
                <section
                  className={`task-status-group task-group-${status.toLowerCase()}`}
                  key={status}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => moveTaskToStatus(event, status)}
                >
                  <div className="task-group-heading">
                    <span className={`task-group-indicator indicator-${status.toLowerCase()}`} />
                    <h3>{label}</h3><span className="count-badge">{counts[status]}</span>
                  </div>
                  <div className="task-group-list">
                    {filteredTasks.filter((task) => task.status === status).map((task) => {
                      const isEditing = editingTaskId === task.id;
                      const canDelete = isOwner || String(task.creatorId) === String(currentUser.id);
                      return (
                        <article
                          className={`${String(selectedTaskId) === String(task.id) ? 'task-card selected' : 'task-card'}${draggingTaskId === task.id ? ' dragging' : ''}`}
                          key={task.id}
                          draggable={!isEditing}
                          onDragStart={(event) => {
                            event.dataTransfer.setData('text/plain', String(task.id));
                            event.dataTransfer.effectAllowed = 'move';
                            setDraggingTaskId(task.id);
                          }}
                          onDragEnd={() => setDraggingTaskId(null)}
                        >
                          {isEditing ? (
                            <>
                              <div className="panel-title-row"><h3>Edit task</h3><button className="icon-button icon-button-light" onClick={() => setEditingTaskId(null)} aria-label="Cancel editing">×</button></div>
                              <TaskForm
                                task={task}
                                owner={{ id: project.ownerId, name: project.ownerName }}
                                members={members}
                                onSave={(data) => saveTask(data, task.id)}
                                onCancel={() => setEditingTaskId(null)}
                                saving={savingTask}
                              />
                            </>
                          ) : (
                            <>
                              <div className="task-card-main">
                                <span className={`status-mark status-${task.status.toLowerCase()}`}>{task.status === 'DONE' ? '✓' : task.status === 'IN_PROGRESS' ? '◷' : ''}</span>
                                <div className="task-copy">
                                  <button className="task-title-button" onClick={() => onSelectTask(String(task.id) === String(selectedTaskId) ? null : task.id)}>
                                    {task.title}
                                  </button>
                                  {task.description && <p className="task-description">{task.description}</p>}
                                  <div className="task-meta">
                                    <span className={`priority-label priority-${task.priority.toLowerCase()}`}><i />{task.priority.toLowerCase()}</span>
                                    {task.dueDate && (
                                      <span className={isTaskOverdue(task) ? 'due-date task-overdue' : 'due-date'}>
                                        ◷ {displayDate(task.dueDate)}{isTaskOverdue(task) ? ' · Overdue' : ''}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="task-card-side">
                                <span className="assignee-chip">
                                  <span className="avatar avatar-tiny">{task.assignedUserName?.slice(0, 1).toUpperCase() || '?'}</span>
                                  {task.assignedUserName || 'Unassigned'}
                                </span>
                                <div className="task-actions">
                                  <button className="text-button" onClick={() => onSelectTask(String(task.id) === String(selectedTaskId) ? null : task.id)}>
                                    {String(selectedTaskId) === String(task.id) ? 'Hide details' : 'Details'}
                                  </button>
                                  <button className="text-button" onClick={() => setEditingTaskId(task.id)}>Edit</button>
                                  {canDelete && <button className="text-button text-danger" onClick={() => deleteTask(task)}>Delete</button>}
                                </div>
                              </div>
                            </>
                          )}
                        </article>
                      );
                    })}
                    {counts[status] === 0 && (
                      <p className="task-group-empty">
                        {hasFilters ? 'No matching tasks.' : 'No tasks here yet.'}
                      </p>
                    )}
                  </div>
                </section>
              ))}
            </div>
          )}
        </section>

        {selectedTask && (
          <CommentsPanel
            task={selectedTask}
            project={project}
            currentUser={currentUser}
            token={token}
            canDelete={isOwner || String(selectedTask.creatorId) === String(currentUser.id)}
            onEdit={() => {
              setEditingTaskId(selectedTask.id);
              setShowTaskForm(false);
            }}
            onDelete={() => deleteTask(selectedTask)}
            onError={onError}
          />
        )}
      </div>

      <div className="workspace-bottom-note">
        <span>✦</span> Good work is a series of clear next steps.
        <button className="text-button" onClick={loadWorkspace}>Refresh</button>
      </div>
    </div>
  );
}

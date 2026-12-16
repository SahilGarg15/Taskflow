export function localDateString(date = new Date()) {
  const localDate = new Date(date);
  localDate.setMinutes(localDate.getMinutes() - localDate.getTimezoneOffset());
  return localDate.toISOString().slice(0, 10);
}

export function isTaskOverdue(task) {
  return Boolean(task.dueDate)
    && task.status !== 'DONE'
    && task.dueDate < localDateString();
}

export function filterTasks(tasks, filters) {
  return tasks.filter((task) => {
    if (filters.status && task.status !== filters.status) return false;
    if (filters.priority && task.priority !== filters.priority) return false;
    if (filters.assignee === 'unassigned' && task.assignedUserId != null) return false;
    if (filters.assignee && filters.assignee !== 'unassigned'
        && String(task.assignedUserId) !== filters.assignee) return false;
    return true;
  });
}

export function getProjectProgress(projects, tasks) {
  const progress = new Map();
  projects.forEach((project) => {
    progress.set(String(project.id), { total: 0, completed: 0 });
  });
  tasks.forEach((task) => {
    const projectProgress = progress.get(String(task.projectId));
    if (projectProgress) {
      projectProgress.total += 1;
      if (task.status === 'DONE') projectProgress.completed += 1;
    }
  });
  progress.forEach((projectProgress) => {
    projectProgress.percentage = projectProgress.total
      ? Math.round((projectProgress.completed / projectProgress.total) * 100)
      : 0;
  });
  return progress;
}

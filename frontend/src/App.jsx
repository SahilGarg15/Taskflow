import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest, fetchAllPages } from './api.js';
import AuthForm from './components/AuthForm.jsx';
import DashboardPage from './components/DashboardPage.jsx';
import ProjectMembersPage from './components/ProjectMembersPage.jsx';
import ProjectSidebar from './components/ProjectSidebar.jsx';
import ProjectWorkspace from './components/ProjectWorkspace.jsx';
import MyWorkPage from './components/MyWorkPage.jsx';
import ProfileMenu from './components/ProfileMenu.jsx';
import ProfileSettingsPage from './components/ProfileSettingsPage.jsx';
import ProjectsPage from './components/ProjectsPage.jsx';

const TOKEN_KEY = 'taskflow.accessToken';

function readRoute() {
  const [path, query = ''] = window.location.hash.slice(1).split('?');
  const parts = path.split('/').filter(Boolean);
  const params = new URLSearchParams(query);

  if (parts[0] === 'projects' && parts[1]) {
    return {
      view: parts[2] === 'members' ? 'members' : 'project',
      projectId: parts[1],
      taskId: params.get('task'),
    };
  }
  if (parts[0] === 'projects') return { view: 'projects' };
  if (parts[0] === 'my-work') return { view: 'my-work' };
  if (parts[0] === 'settings') return { view: 'settings' };
  return { view: 'dashboard' };
}

export default function App() {
  const [initialRoute] = useState(readRoute);
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY));
  const [profile, setProfile] = useState(null);
  const [projects, setProjects] = useState([]);
  const [accessibleTasks, setAccessibleTasks] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(initialRoute.projectId ?? null);
  const [focusedTaskId, setFocusedTaskId] = useState(initialRoute.taskId ?? null);
  const [activeView, setActiveView] = useState(initialRoute.view);
  const [starting, setStarting] = useState(Boolean(sessionStorage.getItem(TOKEN_KEY)));
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [tasksLoaded, setTasksLoaded] = useState(false);
  const [taskLoadError, setTaskLoadError] = useState('');
  const [appError, setAppError] = useState('');
  const skipProfileLoadToken = useRef(null);

  const signOut = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setProfile(null);
    setProjects([]);
    setAccessibleTasks([]);
    setTasksLoaded(false);
    setSelectedProjectId(null);
    setFocusedTaskId(null);
    setActiveView('dashboard');
    setAppError('');
  }, []);

  const loadProfile = useCallback(async (activeToken) => {
    const user = await apiRequest('/users/me', { token: activeToken });
    setProfile(user);
    return user;
  }, []);

  const navigateTo = useCallback((view, projectId = null, taskId = null) => {
    let path = '/dashboard';
    if (view === 'projects') path = '/projects';
    if (view === 'my-work') path = '/my-work';
    if (view === 'settings') path = '/settings';
    if (view === 'project' && projectId != null) path = `/projects/${projectId}`;
    if (view === 'members' && projectId != null) path = `/projects/${projectId}/members`;
    if (taskId != null) path += `?task=${encodeURIComponent(taskId)}`;

    window.history.pushState({ taskflow: true }, '', `#${path}`);
    setActiveView(view);
    if (projectId != null) setSelectedProjectId(projectId);
    setFocusedTaskId(taskId);
  }, []);

  useEffect(() => {
    if (!window.location.hash) {
      window.history.replaceState({ taskflow: true }, '', '#/dashboard');
    }

    function syncRoute() {
      const route = readRoute();
      setActiveView(route.view);
      if (route.projectId != null) setSelectedProjectId(route.projectId);
      setFocusedTaskId(route.taskId ?? null);
    }

    window.addEventListener('popstate', syncRoute);
    return () => window.removeEventListener('popstate', syncRoute);
  }, []);

  useEffect(() => {
    if (!token) {
      setStarting(false);
      return undefined;
    }
    if (skipProfileLoadToken.current === token) {
      skipProfileLoadToken.current = null;
      return undefined;
    }

    let active = true;
    loadProfile(token)
      .catch(() => {
        if (active) signOut();
      })
      .finally(() => {
        if (active) setStarting(false);
      });

    return () => {
      active = false;
    };
  }, [token, loadProfile, signOut]);

  const loadProjects = useCallback(async (preferredId = null) => {
    if (!token) return;
    setLoadingProjects(true);
    setAppError('');
    try {
      const items = await fetchAllPages('/projects', token, 100, 'createdAt,desc');
      setProjects(items);
      setSelectedProjectId((current) => {
        if (preferredId && items.some((project) => String(project.id) === String(preferredId))) {
          return preferredId;
        }
        return current && items.some((project) => String(project.id) === String(current))
          ? current
          : items[0]?.id ?? null;
      });
    } catch (error) {
      setAppError(error.message);
      if (error.status === 401) signOut();
    } finally {
      setLoadingProjects(false);
    }
  }, [token, signOut]);

  const loadAccessibleTasks = useCallback(async () => {
    if (!token) return;
    setLoadingTasks(true);
    setTaskLoadError('');
    try {
      const items = await fetchAllPages('/tasks', token, 100, 'updatedAt,desc');
      setAccessibleTasks(items);
      setTasksLoaded(true);
    } catch (error) {
      setTaskLoadError(error.message);
      if (error.status === 401) signOut();
    } finally {
      setLoadingTasks(false);
    }
  }, [token, signOut]);

  useEffect(() => {
    if (profile && token) loadProjects();
  }, [profile, token, loadProjects]);

  useEffect(() => {
    if (profile && token && !tasksLoaded && ['dashboard', 'projects'].includes(activeView)) {
      loadAccessibleTasks();
    }
  }, [profile, token, activeView, tasksLoaded, loadAccessibleTasks]);

  async function handleAuthenticated(nextToken) {
    sessionStorage.setItem(TOKEN_KEY, nextToken);
    skipProfileLoadToken.current = nextToken;
    setStarting(true);
    setToken(nextToken);
    navigateTo('dashboard');
    try {
      await loadProfile(nextToken);
    } catch (error) {
      signOut();
      throw error;
    } finally {
      setStarting(false);
    }
  }

  function openProject(projectId, taskId = null) {
    if (projectId == null) {
      navigateTo('projects');
      return;
    }
    navigateTo('project', projectId, taskId);
  }

  if (starting) {
    return <main className="full-screen-state"><span className="spinner" />Checking your session…</main>;
  }

  if (!token || !profile) {
    return <AuthForm onAuthenticated={handleAuthenticated} />;
  }

  const selectedProject = projects.find(
    (project) => String(project.id) === String(selectedProjectId),
  ) || null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand brand-button" onClick={() => navigateTo('dashboard')} aria-label="Go to TaskFlow dashboard">
          <span className="brand-mark">T</span>
          <span>taskflow<span className="brand-light">lite</span></span>
        </button>
        <div className="topbar-user">
          <ProfileMenu
            profile={profile}
            onManageProfile={() => navigateTo('settings')}
          />
        </div>
      </header>

      <div className="app-body">
        <ProjectSidebar
          projects={projects}
          selectedProjectId={selectedProjectId}
          currentUserId={profile.id}
          activeView={activeView}
          loading={loadingProjects}
          onNavigate={(view) => navigateTo(view, view === 'members' ? selectedProjectId : null)}
          onSelect={openProject}
        />
        <main className="main-content">
          {appError && (
            <div className="notice notice-error app-notice" role="alert">
              <span>{appError}</span>
              <button className="notice-close" onClick={() => setAppError('')} aria-label="Dismiss error">×</button>
            </div>
          )}
          {activeView === 'dashboard' && (
            <DashboardPage
              projects={projects}
              tasks={accessibleTasks}
              loading={loadingTasks}
              error={taskLoadError}
              onOpenProject={openProject}
            />
          )}
          {activeView === 'my-work' && (
            <MyWorkPage
              projects={projects}
              token={token}
              onOpenTask={openProject}
            />
          )}
          {activeView === 'projects' && (
            <ProjectsPage
              projects={projects}
              tasks={accessibleTasks}
              tasksLoading={loadingTasks}
              tasksError={taskLoadError}
              currentUserId={profile.id}
              token={token}
              onCreated={async (projectId) => {
                await loadProjects(projectId);
                navigateTo('project', projectId);
              }}
              onOpenProject={openProject}
              onError={setAppError}
            />
          )}
          {activeView === 'project' && selectedProject && (
            <ProjectWorkspace
              key={selectedProject.id}
              project={selectedProject}
              initialTaskId={focusedTaskId}
              currentUser={profile}
              token={token}
              onProjectsChanged={loadProjects}
              onTasksChanged={loadAccessibleTasks}
              onSelectTask={(taskId) => navigateTo('project', selectedProject.id, taskId)}
              onOpenMembers={() => navigateTo('members', selectedProject.id)}
              onError={setAppError}
            />
          )}
          {activeView === 'members' && selectedProject && (
            <ProjectMembersPage
              project={selectedProject}
              currentUser={profile}
              token={token}
              onBack={() => navigateTo('project', selectedProject.id)}
              onError={setAppError}
            />
          )}
          {activeView === 'settings' && (
            <ProfileSettingsPage
              profile={profile}
              token={token}
              onProfileUpdated={setProfile}
              onSignOut={signOut}
              onError={setAppError}
            />
          )}
          {activeView === 'project' && !selectedProject && (
            <section className="empty-workspace">
              <div className="empty-illustration"><span>✓</span></div>
              <p className="eyebrow">YOUR WORKSPACE</p>
              <h1>{loadingProjects ? 'Loading your projects…' : 'A clear space to get things done.'}</h1>
              <p>Create a project to start organizing tasks and collaborating with your team.</p>
              {!loadingProjects && <button className="button button-primary button-small" onClick={() => navigateTo('projects')}>Browse projects</button>}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

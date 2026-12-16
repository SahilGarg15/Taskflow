const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: '⌂' },
  { id: 'my-work', label: 'My Work', icon: '✓' },
  { id: 'projects', label: 'Projects', icon: '▦' },
];

export default function ProjectSidebar({
  projects,
  selectedProjectId,
  currentUserId,
  activeView,
  loading,
  onNavigate,
  onSelect,
}) {
  const projectIsActive = activeView === 'project' || activeView === 'members';

  return (
    <aside className="sidebar">
      <div className="sidebar-heading">
        <div>
          <p className="eyebrow">WORKSPACE</p>
          <h2>Menu</h2>
        </div>
        <span className="sidebar-workspace-mark">TF</span>
      </div>

      <nav className="main-navigation" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => (
          <button
            className={activeView === item.id ? 'main-nav-item active' : 'main-nav-item'}
            key={item.id}
            onClick={() => onNavigate(item.id)}
          >
            <span className="main-nav-icon">{item.icon}</span>
            {item.label}
            {item.id === 'projects' && <span className="nav-count">{projects.length}</span>}
          </button>
        ))}
      </nav>

      <div className="sidebar-section-heading">
        <span>YOUR PROJECTS</span>
        <button className="sidebar-add-button" onClick={() => onNavigate('projects')} aria-label="Create a project" title="Create project">+</button>
      </div>

      <div className="project-list">
        {loading && projects.length === 0 && <p className="sidebar-hint">Loading projects…</p>}
        {!loading && projects.length === 0 && (
          <div className="sidebar-empty">
            <span className="sidebar-empty-icon">＋</span>
            <p>Your projects will show up here.</p>
            <button className="text-button" onClick={() => onNavigate('projects')}>Create your first project</button>
          </div>
        )}
        {projects.map((project) => {
          const isOwner = String(project.ownerId) === String(currentUserId);
          const selected = projectIsActive && String(project.id) === String(selectedProjectId);
          return (
            <div className={selected ? 'project-nav-group selected' : 'project-nav-group'} key={project.id}>
              <button
                className="project-nav-item"
                onClick={() => onSelect(project.id)}
                title={project.name}
              >
                <span className="project-dot">{project.name?.slice(0, 1).toUpperCase() || 'P'}</span>
                <span className="project-nav-copy">
                  <strong>{project.name}</strong>
                  <small>{isOwner ? 'Owner' : 'Member'}</small>
                </span>
                <span className="project-chevron">›</span>
              </button>
              {selected && (
                <button
                  className={activeView === 'members' ? 'project-subnav active' : 'project-subnav'}
                  onClick={() => onNavigate('members')}
                >
                  <span>♧</span> Members
                </button>
              )}
            </div>
          );
        })}
      </div>

      <button
        className={activeView === 'settings' ? 'settings-nav-item active' : 'settings-nav-item'}
        onClick={() => onNavigate('settings')}
      >
        <span>⚙</span> Profile & settings
      </button>

      <div className="sidebar-bottom">
        <div className="sidebar-tip">
          <span className="tip-spark">✦</span>
          <div><strong>Small steps add up.</strong><p>Keep your next action clear.</p></div>
        </div>
        <div className="sidebar-footer">TASKFLOW LITE <span>•</span> YOUR TEAM WORKSPACE</div>
      </div>
    </aside>
  );
}

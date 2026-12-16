import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api.js';

export default function ProjectMembersPage({
  project,
  currentUser,
  token,
  onBack,
  onError,
}) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [savingMemberId, setSavingMemberId] = useState(null);
  const [loadError, setLoadError] = useState('');
  const isOwner = String(project.ownerId) === String(currentUser.id);
  const existingMemberIds = useMemo(
    () => new Set([project.ownerId, ...members.map((member) => member.userId)].map(String)),
    [project.ownerId, members],
  );

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const result = await apiRequest(`/projects/${project.id}/members`, { token });
      setMembers(Array.isArray(result) ? result : []);
    } catch (error) {
      setLoadError(error.message);
      onError(error.message);
    } finally {
      setLoading(false);
    }
  }, [project.id, token, onError]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 2) {
      setSearchResults([]);
      setSearchError('');
      setSearching(false);
      return undefined;
    }

    let active = true;
    const timeout = window.setTimeout(async () => {
      setSearching(true);
      setSearchError('');
      try {
        const results = await apiRequest(`/users/search?query=${encodeURIComponent(query)}`, { token });
        if (active) setSearchResults(Array.isArray(results) ? results : []);
      } catch (error) {
        if (active) setSearchError(error.message);
      } finally {
        if (active) setSearching(false);
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [searchQuery, token]);

  async function addMember(user) {
    setSavingMemberId(user.id);
    onError('');
    try {
      await apiRequest(`/projects/${project.id}/members`, {
        token,
        method: 'POST',
        body: JSON.stringify({ userId: user.id }),
      });
      setSearchQuery('');
      setSearchResults([]);
      await loadMembers();
    } catch (error) {
      onError(error.message);
    } finally {
      setSavingMemberId(null);
    }
  }

  async function removeMember(member) {
    if (!window.confirm(`Remove ${member.name} from this project?`)) return;
    try {
      await apiRequest(`/projects/${project.id}/members/${member.userId}`, {
        token,
        method: 'DELETE',
      });
      await loadMembers();
    } catch (error) {
      onError(error.message);
    }
  }

  return (
    <div className="page-content members-page">
      <div className="breadcrumb">
        <button className="text-button" onClick={onBack}>Projects</button><b>/</b>
        <button className="text-button" onClick={onBack}>{project.name}</button><b>/</b>
        <strong>Members</strong>
      </div>
      <div className="page-heading">
        <div>
          <p className="eyebrow">PROJECT TEAM</p>
          <h1>Members</h1>
          <p className="page-subtitle">People collaborating on <strong>{project.name}</strong>.</p>
        </div>
        <span className="member-count-large">{members.length + 1} {members.length === 0 ? 'member' : 'members'}</span>
      </div>

      <section className="members-card">
        <div className="members-card-heading">
          <div><h2>People</h2><p>The owner and registered project members.</p></div>
          <span className="count-badge">{members.length + 1}</span>
        </div>
        <div className="member-page-row">
          <div className="avatar avatar-muted">{project.ownerName?.slice(0, 1).toUpperCase()}</div>
          <div className="member-page-copy">
            <strong>{project.ownerName}</strong>
            <span>Project owner · User ID {project.ownerId}</span>
          </div>
          <span className="role-pill">OWNER</span>
        </div>
        {loading && <div className="inline-loading"><span className="spinner spinner-small" />Loading members…</div>}
        {!loading && loadError && <p className="members-load-error">Members could not be loaded.</p>}
        {!loading && !loadError && members.map((member) => (
          <div className="member-page-row" key={member.userId}>
            <div className="avatar avatar-muted">{member.name?.slice(0, 1).toUpperCase()}</div>
            <div className="member-page-copy">
              <strong>{member.name}</strong>
              <span>{member.email} · User ID {member.userId}</span>
            </div>
            {isOwner ? (
              <button className="button button-outline button-small text-danger" onClick={() => removeMember(member)}>Remove</button>
            ) : (
              <span className="role-pill role-member">MEMBER</span>
            )}
          </div>
        ))}
        {!loading && !loadError && members.length === 0 && (
          <div className="members-empty">No additional members have joined this project yet.</div>
        )}
      </section>

      {isOwner && (
        <section className="invite-card">
          <div className="invite-icon">＋</div>
          <div className="invite-copy">
            <h2>Add a teammate</h2>
            <p>Search for someone with an existing TaskFlow account, then add them to this project.</p>
          </div>
          <div className="invite-form">
            <label className="field">
              <span>Find a registered user</span>
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search by name or email"
                minLength="2"
                maxLength="100"
                autoComplete="off"
              />
            </label>
            <span className="search-hint">Enter at least 2 characters.</span>
            {searching && <div className="inline-loading invite-search-state"><span className="spinner spinner-small" />Searching users…</div>}
            {!searching && searchError && <p className="invite-search-error">{searchError}</p>}
            {!searching && !searchError && searchQuery.trim().length >= 2 && searchResults.length === 0 && (
              <p className="invite-search-state">No matching registered users.</p>
            )}
            {!searching && searchResults.map((user) => {
              const isAlreadyMember = existingMemberIds.has(String(user.id));
              return (
                <div className="invite-search-result" key={user.id}>
                  <div className="avatar avatar-muted">{user.name?.slice(0, 1).toUpperCase()}</div>
                  <div className="member-page-copy">
                    <strong>{user.name}</strong>
                    <span>{user.email} · User ID {user.id}</span>
                  </div>
                  <button
                    className="button button-outline button-small"
                    type="button"
                    disabled={savingMemberId !== null || isAlreadyMember}
                    onClick={() => addMember(user)}
                  >
                    {savingMemberId === user.id ? 'Adding…' : isAlreadyMember ? 'Added' : 'Add'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

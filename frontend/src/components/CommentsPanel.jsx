import { useEffect, useState } from 'react';
import { apiRequest, pageContent } from '../api.js';
import { isTaskOverdue } from '../taskUtils.js';

function formatDate(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(value));
}

export default function CommentsPanel({
  task,
  project,
  currentUser,
  token,
  canDelete,
  onEdit,
  onDelete,
  onError,
}) {
  const [page, setPage] = useState({ content: [], totalPages: 0, number: 0 });
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadComments(pageNumber = 0) {
    setLoading(true);
    try {
      const result = await apiRequest(
        `/tasks/${task.id}/comments?page=${pageNumber}&size=10&sort=createdAt,asc`,
        { token },
      );
      setPage({ ...result, content: pageContent(result) });
      onError('');
    } catch (error) {
      onError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setPage({ content: [], totalPages: 0, number: 0 });
    loadComments(0);
  }, [task.id]);

  async function submit(event) {
    event.preventDefault();
    if (!text.trim()) return;
    setSaving(true);
    try {
      await apiRequest(`/tasks/${task.id}/comments`, {
        token,
        method: 'POST',
        body: JSON.stringify({ content: text.trim() }),
      });
      setText('');
      await loadComments(0);
    } catch (error) {
      onError(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(commentId) {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await apiRequest(`/comments/${commentId}`, { token, method: 'DELETE' });
      await loadComments(page.number);
    } catch (error) {
      onError(error.message);
    }
  }

  return (
    <aside className="task-details-panel">
      <div className="task-details-heading">
        <div>
          <p className="eyebrow">TASK DETAILS</p>
          <h2>{task.title}</h2>
        </div>
        <div className="task-detail-actions">
          <button className="icon-button icon-button-light" onClick={onEdit} aria-label="Edit task" title="Edit task">✎</button>
          {canDelete && (
            <button className="icon-button icon-button-light text-danger" onClick={onDelete} aria-label="Delete task" title="Delete task">⌫</button>
          )}
        </div>
      </div>
      <p className="task-details-description">{task.description || 'No description provided.'}</p>
      <div className="task-detail-fields">
        <div><span>Status</span><strong className={`status-label status-label-${task.status.toLowerCase()}`}>{task.status.replace('_', ' ')}</strong></div>
        <div><span>Priority</span><strong className={`priority-label priority-${task.priority.toLowerCase()}`}><i />{task.priority.toLowerCase()}</strong></div>
        <div><span>Assignee</span><strong className="task-detail-assignee"><span className="avatar avatar-tiny">{task.assignedUserName?.slice(0, 1).toUpperCase() || '?'}</span>{task.assignedUserName || 'Unassigned'}</strong></div>
        <div>
          <span>Due date</span>
          <strong className={isTaskOverdue(task) ? 'task-overdue' : ''}>
            {task.dueDate
              ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(`${task.dueDate}T00:00:00`))
              : 'No due date'}
            {isTaskOverdue(task) ? ' · Overdue' : ''}
          </strong>
        </div>
      </div>

      <div className="details-comments-heading">
        <div>
          <p className="eyebrow">DISCUSSION</p>
          <h3>Comments <span className="count-badge">{page.totalElements ?? page.content.length}</span></h3>
        </div>
        <button className="icon-button icon-button-light" onClick={() => loadComments(page.number)} aria-label="Refresh comments">↻</button>
      </div>
      <form className="comment-composer" onSubmit={submit}>
        <div className="avatar avatar-small">{currentUser.name?.slice(0, 1).toUpperCase()}</div>
        <div className="comment-input-wrap">
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Add a comment…"
            maxLength="2000"
            rows="2"
            required
          />
          <div className="comment-compose-footer">
            <small>Keep the conversation helpful and on topic.</small>
            <button className="button button-primary button-small" disabled={saving || !text.trim()}>
              {saving ? 'Sending…' : 'Comment'}
            </button>
          </div>
        </div>
      </form>

      <div className="comment-list">
        {loading && <div className="inline-loading"><span className="spinner spinner-small" />Loading comments…</div>}
        {!loading && page.content.length === 0 && (
          <div className="comments-empty">
            <span>◌</span>
            <p>No comments yet. Start the conversation.</p>
          </div>
        )}
        {page.content.map((comment) => {
          const canDelete = String(comment.authorId) === String(currentUser.id)
            || String(project.ownerId) === String(currentUser.id);
          return (
            <article className="comment-item" key={comment.id}>
              <div className="avatar avatar-small avatar-muted">{comment.authorName?.slice(0, 1).toUpperCase()}</div>
              <div className="comment-body">
                <div className="comment-meta">
                  <strong>{comment.authorName}</strong>
                  <time>{formatDate(comment.createdAt)}</time>
                  {canDelete && (
                    <button className="text-button text-danger comment-delete" onClick={() => remove(comment.id)}>
                      Delete
                    </button>
                  )}
                </div>
                <p>{comment.content}</p>
              </div>
            </article>
          );
        })}
      </div>
      {page.totalPages > 1 && (
        <div className="pagination">
          <button
            className="button button-quiet button-small"
            disabled={page.number <= 0 || loading}
            onClick={() => loadComments(page.number - 1)}
          >← Newer</button>
          <span>{page.number + 1} / {page.totalPages}</span>
          <button
            className="button button-quiet button-small"
            disabled={page.number + 1 >= page.totalPages || loading}
            onClick={() => loadComments(page.number + 1)}
          >Older →</button>
        </div>
      )}
    </aside>
  );
}

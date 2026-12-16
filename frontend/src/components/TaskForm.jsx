import { useState } from 'react';
import { localDateString } from '../taskUtils.js';

const EMPTY_TASK = {
  title: '',
  description: '',
  assignedUserId: '',
  status: 'TODO',
  priority: 'MEDIUM',
  dueDate: '',
};

export default function TaskForm({ task, owner, members, onSave, onCancel, saving }) {
  const [form, setForm] = useState(task
    ? {
        title: task.title || '',
        description: task.description || '',
        assignedUserId: task.assignedUserId == null ? '' : String(task.assignedUserId),
        status: task.status || 'TODO',
        priority: task.priority || 'MEDIUM',
        dueDate: task.dueDate || '',
      }
    : EMPTY_TASK);

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function submit(event) {
    event.preventDefault();
    onSave({
      title: form.title.trim(),
      description: form.description.trim() || null,
      assignedUserId: form.assignedUserId ? Number(form.assignedUserId) : null,
      status: form.status,
      priority: form.priority,
      dueDate: form.dueDate || null,
    });
  }

  const assignees = [owner, ...members.filter((member) => String(member.userId) !== String(owner.id))];
  const today = localDateString();
  const minimumDueDate = task?.dueDate && form.dueDate === task.dueDate && task.dueDate < today
    ? task.dueDate
    : today;

  return (
    <form className="task-form" onSubmit={submit}>
      <label className="field field-span">
        <span>Task title</span>
        <input
          autoFocus
          name="title"
          value={form.title}
          onChange={update}
          required
          maxLength="150"
          placeholder="What needs to get done?"
        />
      </label>
      <label className="field field-span">
        <span>Description <em>optional</em></span>
        <textarea
          name="description"
          value={form.description}
          onChange={update}
          maxLength="4000"
          rows="2"
          placeholder="Add a few useful details"
        />
      </label>
      <label className="field">
        <span>Assignee</span>
        <select name="assignedUserId" value={form.assignedUserId} onChange={update}>
          <option value="">Unassigned</option>
          {assignees.map((user) => (
            <option key={user.id ?? user.userId} value={user.id ?? user.userId}>
              {user.name}{String(user.id ?? user.userId) === String(owner.id) ? ' (owner)' : ''}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Due date</span>
        <input type="date" name="dueDate" min={minimumDueDate} value={form.dueDate} onChange={update} />
      </label>
      <label className="field">
        <span>Status</span>
        <select name="status" value={form.status} onChange={update}>
          <option value="TODO">To do</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="DONE">Done</option>
        </select>
      </label>
      <label className="field">
        <span>Priority</span>
        <select name="priority" value={form.priority} onChange={update}>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
        </select>
      </label>
      <div className="button-row field-span form-actions">
        <button className="button button-primary button-small" disabled={saving}>
          {saving ? 'Saving…' : task ? 'Save changes' : 'Add task'}
        </button>
        {onCancel && (
          <button className="button button-quiet button-small" type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

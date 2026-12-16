import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { filterTasks, getProjectProgress, isTaskOverdue } from './taskUtils.js';

describe('isTaskOverdue', () => {
  it('marks past-due unfinished tasks overdue', () => {
    assert.equal(isTaskOverdue({ dueDate: '2000-01-01', status: 'TODO' }), true);
  });

  it('does not mark completed tasks or tasks without an elapsed due date overdue', () => {
    assert.equal(isTaskOverdue({ dueDate: '2000-01-01', status: 'DONE' }), false);
    assert.equal(isTaskOverdue({ dueDate: null, status: 'TODO' }), false);
    assert.equal(isTaskOverdue({ dueDate: '9999-12-31', status: 'IN_PROGRESS' }), false);
  });
});

describe('getProjectProgress', () => {
  it('calculates completion independently for every project', () => {
    const progress = getProjectProgress(
      [{ id: 1 }, { id: 2 }],
      [
        { projectId: 1, status: 'DONE' },
        { projectId: 1, status: 'TODO' },
        { projectId: 2, status: 'DONE' },
      ],
    );

    assert.deepEqual(progress.get('1'), { total: 2, completed: 1, percentage: 50 });
    assert.deepEqual(progress.get('2'), { total: 1, completed: 1, percentage: 100 });
  });

  it('reports zero completion for projects without tasks', () => {
    const progress = getProjectProgress([{ id: 1 }], []);

    assert.deepEqual(progress.get('1'), { total: 0, completed: 0, percentage: 0 });
  });
});

describe('filterTasks', () => {
  const tasks = [
    { id: 1, status: 'TODO', priority: 'HIGH', assignedUserId: 7 },
    { id: 2, status: 'TODO', priority: 'LOW', assignedUserId: null },
    { id: 3, status: 'DONE', priority: 'HIGH', assignedUserId: 7 },
  ];

  it('combines status, priority, and assignee filters', () => {
    assert.deepEqual(
      filterTasks(tasks, { status: 'TODO', priority: 'HIGH', assignee: '7' })
        .map((task) => task.id),
      [1],
    );
  });

  it('supports filtering to unassigned tasks', () => {
    assert.deepEqual(
      filterTasks(tasks, { status: '', priority: '', assignee: 'unassigned' })
        .map((task) => task.id),
      [2],
    );
  });
});

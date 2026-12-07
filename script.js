'use strict';

/* =========================================================
   To-Do List — vanilla JS
   State lives in one object, is saved to localStorage after
   every change, and the whole UI is re-rendered from it.
   ========================================================= */

const STORAGE_KEY = 'todo-app-v1';

const CATEGORY_COLORS = ['#60A5FA', '#F472B6', '#4ADE80', '#FBBF24', '#A78BFA', '#22D3EE', '#FB923C', '#F87171'];
const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
const PRIORITY_LABEL = { high: 'High', medium: 'Medium', low: 'Low' };

const VIEWS = [
  { id: 'all',       label: 'All tasks' },
  { id: 'active',    label: 'Active' },
  { id: 'today',     label: 'Today' },
  { id: 'upcoming',  label: 'Upcoming' },
  { id: 'completed', label: 'Completed' }
];

const ICONS = {
  check:  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  edit:   '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  trash:  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>',
  close:  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>'
};

/* ---------- State ---------- */

const defaultState = () => ({
  tasks: [],
  categories: [
    { id: 'work',     name: 'Work',     color: CATEGORY_COLORS[0] },
    { id: 'personal', name: 'Personal', color: CATEGORY_COLORS[1] },
    { id: 'health',   name: 'Health',   color: CATEGORY_COLORS[2] },
    { id: 'learning', name: 'Learning', color: CATEGORY_COLORS[3] }
  ],
  sort: 'due'
});

let state = loadState();
let currentView = 'all';
let currentCategory = null; // category id, or null for all
let editingId = null;
let newTaskId = null; // only the newest task plays the fade-in animation

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.tasks) && Array.isArray(saved.categories)) {
      return { ...defaultState(), ...saved };
    }
  } catch (err) {
    console.warn('Could not read saved tasks, starting fresh.', err);
  }
  return defaultState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Could not save tasks.', err);
  }
}

function update(mutator) {
  mutator(state);
  saveState();
  render();
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- Dates ---------- */

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function todayISO() { return toISODate(new Date()); }

function tomorrowISO() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toISODate(d);
}

function formatDue(iso) {
  if (!iso) return { text: '—', cls: '' };
  const today = todayISO();
  if (iso === today) return { text: 'Today', cls: 'due--soon' };
  if (iso === tomorrowISO()) return { text: 'Tomorrow', cls: 'due--soon' };

  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const opts = { month: 'short', day: 'numeric' };
  if (y !== new Date().getFullYear()) opts.year = 'numeric';
  const text = date.toLocaleDateString(undefined, opts);

  if (iso < today) return { text: `Overdue · ${text}`, cls: 'due--overdue' };
  return { text, cls: '' };
}

/* ---------- Filtering & sorting ---------- */

function matchesView(task, view) {
  const today = todayISO();
  switch (view) {
    case 'active':    return !task.done;
    case 'completed': return task.done;
    case 'today':     return !task.done && !!task.due && task.due <= today; // today + overdue
    case 'upcoming':  return !task.done && !!task.due && task.due > today;
    default:          return true;
  }
}

function sortTasks(tasks) {
  const byDue = (a, b) => {
    if (a.due === b.due) return 0;
    if (!a.due) return 1;
    if (!b.due) return -1;
    return a.due < b.due ? -1 : 1;
  };
  const byPriority = (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  const byNewest = (a, b) => b.createdAt - a.createdAt;

  const order = {
    due:      [byDue, byPriority, byNewest],
    priority: [byPriority, byDue, byNewest],
    newest:   [byNewest]
  }[state.sort] || [byDue];

  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1; // completed always sink to the bottom
    for (const cmp of order) {
      const r = cmp(a, b);
      if (r) return r;
    }
    return 0;
  });
}

function visibleTasks() {
  return sortTasks(
    state.tasks.filter((t) =>
      matchesView(t, currentView) && (currentCategory === null || t.category === currentCategory))
  );
}

/* ---------- DOM refs ---------- */

const $ = (id) => document.getElementById(id);
const els = {
  viewList: $('viewList'),
  categoryList: $('categoryList'),
  categoryForm: $('categoryForm'),
  categoryInput: $('categoryInput'),
  newCategoryBtn: $('newCategoryBtn'),
  viewTitle: $('viewTitle'),
  summary: $('summary'),
  sortSelect: $('sortSelect'),
  clearCompletedBtn: $('clearCompletedBtn'),
  taskForm: $('taskForm'),
  taskInput: $('taskInput'),
  taskCategory: $('taskCategory'),
  taskPriority: $('taskPriority'),
  taskDue: $('taskDue'),
  formError: $('formError'),
  taskList: $('taskList'),
  emptyState: $('emptyState')
};

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'html') node.innerHTML = value; // only ever used with the static ICONS above
    else if (key === 'style') Object.assign(node.style, value);
    else if (key.startsWith('on')) node.addEventListener(key.slice(2).toLowerCase(), value);
    else node.setAttribute(key, value);
  }
  for (const child of [].concat(children)) if (child) node.append(child);
  return node;
}

const findCategory = (id) => state.categories.find((c) => c.id === id);

/* ---------- Render ---------- */

function render() {
  renderViews();
  renderCategories();
  renderCategorySelect();
  renderHeader();
  renderTasks();
}

function renderViews() {
  els.viewList.replaceChildren(...VIEWS.map((v) => {
    const count = state.tasks.filter((t) => matchesView(t, v.id)).length;
    const active = currentView === v.id && currentCategory === null;
    return el('li', {}, el('button', {
      type: 'button',
      class: 'nav-item' + (active ? ' is-active' : ''),
      'aria-current': active ? 'page' : 'false',
      onClick: () => { currentView = v.id; currentCategory = null; editingId = null; render(); }
    }, [
      el('span', { class: 'nav-text', text: v.label }),
      el('span', { class: 'nav-count', text: String(count) })
    ]));
  }));
}

function renderCategories() {
  els.categoryList.replaceChildren(...state.categories.map((c) => {
    const count = state.tasks.filter((t) => t.category === c.id && !t.done).length;
    const active = currentCategory === c.id;
    return el('li', { class: 'cat-row' }, [
      el('button', {
        type: 'button',
        class: 'nav-item' + (active ? ' is-active' : ''),
        'aria-current': active ? 'page' : 'false',
        onClick: () => {
          currentCategory = active ? null : c.id;
          currentView = 'all';
          editingId = null;
          render();
        }
      }, [
        el('span', { class: 'dot', style: { background: c.color } }),
        el('span', { class: 'nav-text', text: c.name }),
        el('span', { class: 'nav-count', text: String(count) })
      ]),
      el('button', {
        type: 'button',
        class: 'cat-delete',
        'aria-label': `Delete category ${c.name}`,
        title: 'Delete category',
        html: ICONS.close,
        onClick: () => deleteCategory(c.id)
      })
    ]);
  }));
}

function renderCategorySelect() {
  const previous = els.taskCategory.value;
  const options = state.categories.map((c) => el('option', { value: c.id, text: c.name }));
  options.push(el('option', { value: '', text: 'No category' }));
  els.taskCategory.replaceChildren(...options);
  // Keep the user's choice; default to the category being viewed.
  const wanted = currentCategory ?? previous;
  els.taskCategory.value = [...els.taskCategory.options].some((o) => o.value === wanted)
    ? wanted
    : (state.categories[0]?.id ?? '');
}

function renderHeader() {
  const cat = findCategory(currentCategory);
  els.viewTitle.textContent = cat ? cat.name : VIEWS.find((v) => v.id === currentView).label;

  const scope = cat ? state.tasks.filter((t) => t.category === cat.id) : state.tasks;
  const done = scope.filter((t) => t.done).length;
  els.summary.textContent = `${scope.length - done} open · ${done} completed`;

  els.sortSelect.value = state.sort;
  els.clearCompletedBtn.disabled = !state.tasks.some((t) => t.done);
}

function renderTasks() {
  const tasks = visibleTasks();
  els.taskList.replaceChildren(...tasks.map(renderTask));
  newTaskId = null;
  els.emptyState.hidden = tasks.length > 0;

  const emptyText = els.emptyState.querySelector('.empty-text');
  emptyText.textContent = state.tasks.length === 0
    ? 'Add a task above to get started.'
    : 'No tasks match this view.';

  // Focus the edit box after it has been drawn.
  if (editingId) {
    const input = els.taskList.querySelector('.edit-input');
    if (input) { input.focus(); input.select(); }
  }
}

function renderTask(task) {
  const cat = findCategory(task.category);
  const due = formatDue(task.due);
  const isEditing = editingId === task.id;

  const titleCell = el('div', { class: 'title-cell', role: 'cell', style: { minWidth: '0' } });
  if (isEditing) {
    titleCell.append(el('input', {
      class: 'edit-input',
      type: 'text',
      value: task.title,
      maxlength: '200',
      'aria-label': 'Edit task',
      onKeydown: (e) => {
        if (e.key === 'Enter') { e.preventDefault(); commitEdit(task.id, e.target.value); }
        if (e.key === 'Escape') { editingId = null; render(); }
      },
      onBlur: (e) => { if (editingId === task.id) commitEdit(task.id, e.target.value); }
    }));
  } else {
    titleCell.append(el('span', {
      class: 'task-title',
      text: task.title,
      title: 'Double-click to edit',
      onDblclick: () => startEdit(task.id)
    }));
  }

  const isNew = task.id === newTaskId;
  return el('li', { class: 'task-row' + (task.done ? ' is-done' : '') + (isNew ? ' is-new' : ''), role: 'row' }, [
    el('button', {
      type: 'button',
      class: 'check',
      role: 'checkbox',
      'aria-checked': String(task.done),
      'aria-label': task.done ? 'Mark as not completed' : 'Mark as completed',
      html: ICONS.check,
      onClick: () => toggleTask(task.id)
    }),
    titleCell,
    el('div', { class: 'meta' }, [
      el('span', { class: 'task-cat', role: 'cell' }, [
        el('span', { class: 'dot', style: { background: cat ? cat.color : '#4B5578' } }),
        el('span', { text: cat ? cat.name : 'None' })
      ]),
      el('span', { class: `prio prio--${task.priority}`, role: 'cell', text: PRIORITY_LABEL[task.priority] }),
      el('span', { class: `due ${due.cls}`, role: 'cell', text: due.text })
    ]),
    el('div', { class: 'actions', role: 'cell' }, [
      el('button', {
        type: 'button', class: 'icon-btn', 'aria-label': 'Edit task', title: 'Edit',
        html: ICONS.edit, onClick: () => startEdit(task.id)
      }),
      el('button', {
        type: 'button', class: 'icon-btn icon-btn--danger', 'aria-label': 'Delete task', title: 'Delete',
        html: ICONS.trash, onClick: () => deleteTask(task.id)
      })
    ])
  ]);
}

/* ---------- Actions ---------- */

function addTask(title) {
  const id = uid();
  newTaskId = id;
  update((s) => {
    s.tasks.push({
      id,
      title,
      done: false,
      priority: els.taskPriority.value,
      category: els.taskCategory.value || null,
      due: els.taskDue.value || '',
      createdAt: Date.now()
    });
  });
}

function toggleTask(id) {
  update((s) => {
    const t = s.tasks.find((x) => x.id === id);
    if (t) t.done = !t.done;
  });
}

function deleteTask(id) {
  if (editingId === id) editingId = null;
  update((s) => { s.tasks = s.tasks.filter((t) => t.id !== id); });
}

function startEdit(id) {
  editingId = id;
  render();
}

function commitEdit(id, value) {
  const title = value.trim();
  editingId = null;
  if (!title) { render(); return; } // empty edit: keep the old text
  update((s) => {
    const t = s.tasks.find((x) => x.id === id);
    if (t) t.title = title;
  });
}

function clearCompleted() {
  const count = state.tasks.filter((t) => t.done).length;
  if (!count) return;
  if (!confirm(`Delete ${count} completed task${count > 1 ? 's' : ''}?`)) return;
  update((s) => { s.tasks = s.tasks.filter((t) => !t.done); });
}

function addCategory(name) {
  const clean = name.trim();
  if (!clean) return;
  const existing = state.categories.find((c) => c.name.toLowerCase() === clean.toLowerCase());
  if (existing) { currentCategory = existing.id; render(); return; }
  const color = CATEGORY_COLORS[state.categories.length % CATEGORY_COLORS.length];
  const id = uid();
  update((s) => { s.categories.push({ id, name: clean, color }); });
}

function deleteCategory(id) {
  const cat = findCategory(id);
  if (!cat) return;
  const used = state.tasks.filter((t) => t.category === id).length;
  const msg = used
    ? `Delete "${cat.name}"? Its ${used} task${used > 1 ? 's' : ''} will be kept without a category.`
    : `Delete "${cat.name}"?`;
  if (!confirm(msg)) return;
  if (currentCategory === id) currentCategory = null;
  update((s) => {
    s.categories = s.categories.filter((c) => c.id !== id);
    s.tasks.forEach((t) => { if (t.category === id) t.category = null; });
  });
}

/* ---------- Event listeners ---------- */

els.taskForm.addEventListener('submit', (e) => {
  e.preventDefault(); // Enter in the input and the Add button both land here
  const title = els.taskInput.value.trim();
  if (!title) {
    els.formError.textContent = 'Please type a task first.';
    els.taskInput.focus();
    return;
  }
  els.formError.textContent = '';
  addTask(title);
  els.taskInput.value = '';
  els.taskDue.value = '';
  els.taskInput.focus();
});

els.taskInput.addEventListener('input', () => { els.formError.textContent = ''; });

els.sortSelect.addEventListener('change', (e) => update((s) => { s.sort = e.target.value; }));

els.clearCompletedBtn.addEventListener('click', clearCompleted);

els.newCategoryBtn.addEventListener('click', () => {
  els.categoryForm.hidden = false;
  els.newCategoryBtn.hidden = true;
  els.categoryInput.value = '';
  els.categoryInput.focus();
});

function closeCategoryForm() {
  els.categoryInput.value = ''; // cleared first so the blur handler doesn't add it twice
  els.categoryForm.hidden = true;
  els.newCategoryBtn.hidden = false;
}

els.categoryForm.addEventListener('submit', (e) => {
  e.preventDefault();
  addCategory(els.categoryInput.value);
  closeCategoryForm();
});

els.categoryInput.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeCategoryForm();
});

els.categoryInput.addEventListener('blur', () => {
  if (els.categoryInput.value.trim()) addCategory(els.categoryInput.value);
  closeCategoryForm();
});

/* ---------- Start ---------- */
render();

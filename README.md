# To-Do List

A dark-themed To-Do List web app built with plain HTML, CSS and JavaScript. Add tasks, mark them as completed, edit or remove them, and organise them by priority, due date and category. Everything is saved in the browser, so your list is still there after a refresh.

## Features

- **Add tasks:** type a task and press **Enter** or click **Add**. Pick a category, a priority (High / Medium / Low) and an optional due date.
- **Mark as completed:** click the checkbox. Completed tasks are crossed out and move to the bottom of the list.
- **Edit tasks:** double-click a task's name or click the pencil icon. **Enter** or clicking away saves the change; **Esc** cancels it.
- **Remove tasks:** click the bin icon, or use **Clear completed** to delete every finished task at once (you'll be asked to confirm).
- **Views:** All tasks, Active, Today (due today or overdue), Upcoming and Completed, each with a live count.
- **Categories:** Work, Personal, Health and Learning are built in. Click a category to filter by it, add your own with **New category**, or hover over one to delete it. Its tasks are kept, without a category.
- **Sorting:** by due date, priority or newest first.
- **Due-date labels:** "Today", "Tomorrow" and "Overdue" are highlighted.
- **Saved in the browser:** tasks, categories and your sort choice are stored in `localStorage`.
- **Works on phones:** on small screens the sidebar becomes a row of buttons along the top and each task is shown as a card.

## Getting started

No installation or build step is needed.

1. Download or clone this folder.
2. Open `index.html` in any modern browser (Chrome, Edge, Firefox or Safari).

You can also serve it from a local server, for example with the VS Code **Live Server** extension.

> The Plus Jakarta Sans font loads from Google Fonts. Without an internet connection the app uses your system font and still works fully.

## Project structure

```
To-Do List/
├── index.html   # Page structure: sidebar, header, add-task form, task table
├── style.css    # Midnight theme, layout and phone layout
├── script.js    # App state, rendering, event handling, localStorage
└── README.md
```

## How it works

The app keeps all its data in one `state` object:

```js
{
  tasks: [
    { id, title, done, priority, category, due, createdAt }
  ],
  categories: [
    { id, name, color }
  ],
  sort: 'due'
}
```

Every action (add, toggle, edit, delete and so on) goes through one `update()` function. It changes the state, saves it to `localStorage` under the key `todo-app-v1`, and redraws the page with `render()`. Keeping a single path for changes keeps what you see in step with the saved data.

Key concepts practised:

- **DOM manipulation:** elements are built with `document.createElement`, and task text is set with `textContent`, so anything you type is shown as plain text and never run as HTML.
- **Event handling:** form `submit` (so Enter and the Add button do the same thing), `click`, `dblclick`, `keydown` and `blur`.
- **Local storage:** `JSON.stringify` / `JSON.parse` to save and load the state, with a safe fallback if the saved data is missing or unreadable.
- **Filtering and sorting:** array methods (`filter`, `sort`, `map`) combine the view, category and sort order.

## Resetting your data

To clear every task and category, open the browser's developer tools console on the page and run:

```js
localStorage.removeItem('todo-app-v1'); location.reload();
```

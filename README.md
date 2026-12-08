# vistula-task-manager-extended

Vistula University – Team Project – IT
Assignment: **Practical Assignment – Advanced Task Manager & Team Collaboration**

- **Student ID:** 72661
- **Deployed application:** https://vistula-team-project-72661.github.io/vistula-task-manager-extended/
- **Statistics page:** https://vistula-team-project-72661.github.io/vistula-task-manager-extended/statistics.html
- **Application info:** https://vistula-team-project-72661.github.io/vistula-task-manager-extended/info.json
- **Based on:** [vistula-task-manager](https://github.com/vistula-team-project-72661/vistula-task-manager) (original repository not modified)

## Technologies

HTML, CSS, JavaScript, Supabase (PostgreSQL + REST API), GitHub Pages. No separate backend server.

## Features

- display, create, edit and delete tasks
- mark tasks as completed / incomplete
- display and create categories
- assign a category to a task and change it when editing
- category name shown next to each task
- filter tasks by category and by completion status (filters can be combined,
  e.g. only incomplete tasks from the University category)
- statistics page (implemented by partner through a Pull Request)

All data is stored in Supabase and stays after refreshing the page.

## Database structure

The SQL is in [`database.sql`](database.sql). It uses a separate Supabase project,
so the database of the previous assignment is not changed.

**categories**

| Column | Type | Rules |
|--------|------|-------|
| id | BIGINT | Primary key, generated automatically |
| name | TEXT | Required |

**tasks**

| Column | Type | Rules |
|--------|------|-------|
| id | BIGINT | Primary key, generated automatically |
| title | TEXT | Required |
| description | TEXT | Optional |
| completed | BOOLEAN | Default `false` |
| category_id | BIGINT | Foreign key → `categories.id` |

### Relationship between tasks and categories

It is a **one-to-many** relationship:

- one category can contain many tasks,
- each task belongs to exactly one category.

`tasks.category_id` is a **foreign key** that references `categories.id`.
The database does not allow a task with a `category_id` that does not exist in `categories`.
Because of this foreign key, Supabase can return the category name together with the task
using `select=*,categories(name)` (an embedded resource – similar to a SQL `JOIN`).

### Row Level Security

RLS is enabled on both tables. Policies for the public (`anon`) role allow:

- `categories`: SELECT, INSERT
- `tasks`: SELECT, INSERT, UPDATE, DELETE

Only the public publishable key is stored in `config.json`.
No secret keys, service role keys or database passwords are published.

## Example REST API requests

Base URL: `https://<project-id>.supabase.co/rest/v1`
Every request sends the header `apikey: <publishable key>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/categories?select=*` | All categories |
| POST | `/categories` | Create a category, body `{"name": "Hobby"}` |
| GET | `/tasks?select=*,categories(name)` | Tasks with category names |
| GET | `/tasks?category_id=eq.1` | Tasks from category 1 |
| GET | `/tasks?completed=eq.false` | Incomplete tasks |
| GET | `/tasks?select=*,categories(name)&category_id=eq.1&completed=eq.false` | Incomplete tasks from category 1 |
| PATCH | `/tasks?id=eq.1` | Update a task, body `{"title": "New title", "category_id": 2}` |
| POST | `/tasks` | Create a task, body `{"title": "Read", "completed": false, "category_id": 1}` |
| DELETE | `/tasks?id=eq.1` | Delete a task |

Example with curl:

```bash
curl "https://<project-id>.supabase.co/rest/v1/tasks?select=*,categories(name)" \
  -H "apikey: <publishable key>"

curl -X PATCH "https://<project-id>.supabase.co/rest/v1/tasks?id=eq.1" \
  -H "apikey: <publishable key>" \
  -H "Content-Type: application/json" \
  -d '{"category_id": 2}'
```

## Files

| File | Purpose |
|------|---------|
| `index.html`, `style.css`, `app.js` | Main application |
| `statistics.html` | Statistics page (partner's Pull Request) |
| `config.json` | Public Supabase configuration |
| `info.json` | Application information |
| `database.sql` | Tables, relationship, example data, RLS policies |

## Pull Requests

- Partner's PR to this repository (statistics page): _add link_
- My PR to partner's repository: _add link_

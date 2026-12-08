let supabaseUrl;
let supabaseKey;

let editingTaskId = null;

// Task form
const form = document.getElementById("task-form");
const titleInput = document.getElementById("task-title");
const descriptionInput = document.getElementById("task-description");
const taskCategorySelect = document.getElementById("task-category");
const submitButton = document.getElementById("task-submit");

// Categories
const categoryForm = document.getElementById("category-form");
const categoryNameInput = document.getElementById("category-name");
const categoryList = document.getElementById("category-list");

// Filters
const filterCategorySelect = document.getElementById("filter-category");
const filterStatusSelect = document.getElementById("filter-status");

const taskList = document.getElementById("task-list");
const statusMessage = document.getElementById("status-message");

function showStatus(message) {
    statusMessage.textContent = message;
}

// ---------- Configuration ----------

async function loadConfig() {
    const response = await fetch("config.json");

    if (!response.ok) {
        throw new Error("Could not load configuration");
    }

    const config = await response.json();

    supabaseUrl = config.supabaseUrl.replace(/\/$/, "");
    supabaseKey = config.supabasePublishableKey;

    if (!supabaseUrl || !supabaseKey) {
        throw new Error("Invalid Supabase configuration");
    }
}

// ---------- REST API helper ----------
// path example: "/tasks?select=*" -> https://xxx.supabase.co/rest/v1/tasks?select=*

async function apiRequest(method, path, data = null) {
    const options = {
        method: method,
        headers: {
            "apikey": supabaseKey,
            "Content-Type": "application/json"
        }
    };

    if (data !== null) {
        options.body = JSON.stringify(data);
    }

    const response = await fetch(`${supabaseUrl}/rest/v1${path}`, options);

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API error ${response.status}: ${errorText}`);
    }

    if (response.status === 204) {
        return null;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}

// ---------- Categories ----------

// GET /categories?select=*
async function loadCategories() {
    const categories = await apiRequest("GET", "/categories?select=*&order=name.asc");

    // list of categories
    categoryList.innerHTML = "";
    categories.forEach(category => {
        const li = document.createElement("li");
        li.textContent = category.name;
        categoryList.appendChild(li);
    });

    // remember selected values, then rebuild both <select> elements
    const selectedInForm = taskCategorySelect.value;
    const selectedInFilter = filterCategorySelect.value;

    fillCategorySelect(taskCategorySelect, categories, "Select category");
    fillCategorySelect(filterCategorySelect, categories, "All categories");

    taskCategorySelect.value = selectedInForm;
    filterCategorySelect.value = selectedInFilter;
}

function fillCategorySelect(select, categories, firstOptionText) {
    select.innerHTML = "";

    const firstOption = document.createElement("option");
    firstOption.value = "";
    firstOption.textContent = firstOptionText;
    select.appendChild(firstOption);

    categories.forEach(category => {
        const option = document.createElement("option");
        option.value = category.id;
        option.textContent = category.name;
        select.appendChild(option);
    });
}

// POST /categories
categoryForm.addEventListener("submit", async event => {
    event.preventDefault();

    const name = categoryNameInput.value.trim();

    if (!name) {
        showStatus("Category name is required");
        return;
    }

    try {
        await apiRequest("POST", "/categories", { name: name });
        categoryForm.reset();
        showStatus(`Category "${name}" created`);
        await loadCategories();
    } catch (error) {
        showStatus(error.message);
    }
});

// ---------- Tasks ----------

// Builds the query from the filters, for example:
// /tasks?select=*,categories(name)&order=id.asc&category_id=eq.1&completed=eq.false
function buildTasksQuery() {
    let query = "/tasks?select=*,categories(name)&order=id.asc";

    const categoryId = filterCategorySelect.value;
    const completed = filterStatusSelect.value;

    if (categoryId) {
        query += `&category_id=eq.${categoryId}`;
    }

    if (completed) {
        query += `&completed=eq.${completed}`;
    }

    return query;
}

async function loadTasks() {
    try {
        showStatus("Loading tasks...");

        const tasks = await apiRequest("GET", buildTasksQuery());

        taskList.innerHTML = "";

        tasks.forEach(task => {
            const item = document.createElement("div");
            item.className = "task-item";
            item.dataset.id = task.id;

            const title = document.createElement("h3");
            title.className = "task-title";
            title.textContent = task.title;

            // categories(name) in the query adds: task.categories = { name: "University" }
            const category = document.createElement("p");
            category.className = "task-category";
            category.textContent = task.categories
                ? task.categories.name
                : "No category";

            const description = document.createElement("p");
            description.className = "task-description";
            description.textContent = task.description || "";

            const status = document.createElement("p");
            status.className = task.completed
                ? "task-status done"
                : "task-status";
            status.textContent = task.completed
                ? "Completed"
                : "Incomplete";

            const editButton = document.createElement("button");
            editButton.className = "edit-task";
            editButton.textContent = "Edit";
            editButton.onclick = () => editTask(task);

            const toggleButton = document.createElement("button");
            toggleButton.className = "toggle-task";
            toggleButton.textContent = task.completed
                ? "Mark Incomplete"
                : "Mark Complete";
            toggleButton.onclick = () => toggleTask(task);

            const deleteButton = document.createElement("button");
            deleteButton.className = "delete-task";
            deleteButton.textContent = "Delete";
            deleteButton.onclick = () => deleteTask(task.id);

            item.append(
                title,
                category,
                description,
                status,
                editButton,
                toggleButton,
                deleteButton
            );

            taskList.appendChild(item);
        });

        showStatus(`Loaded ${tasks.length} tasks`);
    } catch (error) {
        showStatus(error.message);
    }
}

// POST /tasks (create) or PATCH /tasks?id=eq.X (update, including category)
form.addEventListener("submit", async event => {
    event.preventDefault();

    const title = titleInput.value.trim();
    const description = descriptionInput.value.trim();
    const categoryId = taskCategorySelect.value;

    if (!title) {
        showStatus("Task title is required");
        return;
    }

    if (!categoryId) {
        showStatus("Please select a category");
        return;
    }

    try {
        if (editingTaskId === null) {
            await apiRequest("POST", "/tasks", {
                title: title,
                description: description,
                completed: false,
                category_id: Number(categoryId)
            });

            showStatus("Task created");
        } else {
            await apiRequest("PATCH", `/tasks?id=eq.${editingTaskId}`, {
                title: title,
                description: description,
                category_id: Number(categoryId)
            });

            showStatus("Task updated");
        }

        resetForm();
        await loadTasks();
    } catch (error) {
        showStatus(error.message);
    }
});

function editTask(task) {
    editingTaskId = task.id;

    titleInput.value = task.title;
    descriptionInput.value = task.description || "";
    taskCategorySelect.value = task.category_id ?? "";

    submitButton.textContent = "Update Task";
    titleInput.focus();
}

// PATCH /tasks?id=eq.X
async function toggleTask(task) {
    try {
        await apiRequest("PATCH", `/tasks?id=eq.${task.id}`, {
            completed: !task.completed
        });

        await loadTasks();
    } catch (error) {
        showStatus(error.message);
    }
}

// DELETE /tasks?id=eq.X
async function deleteTask(id) {
    try {
        await apiRequest("DELETE", `/tasks?id=eq.${id}`);

        if (editingTaskId === id) {
            resetForm();
        }

        await loadTasks();
    } catch (error) {
        showStatus(error.message);
    }
}

function resetForm() {
    editingTaskId = null;
    form.reset();
    submitButton.textContent = "Save Task";
}

// Reload the list whenever a filter changes
filterCategorySelect.addEventListener("change", loadTasks);
filterStatusSelect.addEventListener("change", loadTasks);

async function initializeApp() {
    try {
        await loadConfig();
        await loadCategories();
        await loadTasks();
    } catch (error) {
        showStatus(error.message);
    }
}

initializeApp();

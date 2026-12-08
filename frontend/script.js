// ---------------------------
// Backend API configuration
// ---------------------------
const API_URL =
  window.location.protocol === 'file:' || ['5500', '5501'].includes(window.location.port)
    ? 'http://localhost:5000/api/students'
    : '/api/students';

let students = [];
let editingId = null;

// ---------------------------
// DOM references
// ---------------------------
const form = document.getElementById('student-form');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const tbody = document.getElementById('student-tbody');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const toast = document.getElementById('toast');

// Form fields
const fields = {
  id: document.getElementById('student-id'),
  name: document.getElementById('name'),
  email: document.getElementById('email'),
  phone: document.getElementById('phone'),
  course: document.getElementById('course'),
  age: document.getElementById('age'),
  address: document.getElementById('address'),
};

// ---------------------------
// Toast helper
// ---------------------------
let toastTimer = null;

function showToast(message, type = 'success') {
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

// ---------------------------
// API helper
// ---------------------------
async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || payload.message || `Request failed (${response.status})`);
  }
  return payload;
}

// ---------------------------
// Load students from backend
// ---------------------------
async function fetchStudents() {
  try {
    students = await apiRequest(API_URL);
    applySearchFilter();
  } catch (err) {
    console.error('Failed to load students:', err);
    showToast(err.message || 'Unable to connect to the backend server.', 'error');
    renderTable([]);
  }
}

// ---------------------------
// Render table
// ---------------------------
function renderTable(list = students) {
  tbody.innerHTML = '';

  if (list.length === 0) {
    emptyState.style.display = 'block';
    return;
  }
  emptyState.style.display = 'none';

  list.forEach(student => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${student.id}</td>
      <td>${escapeHtml(student.name)}</td>
      <td>${escapeHtml(student.email)}</td>
      <td>${escapeHtml(student.phone)}</td>
      <td>${escapeHtml(student.course)}</td>
      <td>${student.age}</td>
      <td>${escapeHtml(student.address || '-')}</td>
      <td class="actions">
        <button class="btn btn-edit" data-id="${student.id}">Edit</button>
        <button class="btn btn-delete" data-id="${student.id}">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Attach listeners
  tbody.querySelectorAll('.btn-edit').forEach(btn =>
    btn.addEventListener('click', () => startEdit(Number(btn.dataset.id)))
  );
  tbody.querySelectorAll('.btn-delete').forEach(btn =>
    btn.addEventListener('click', () => deleteStudent(Number(btn.dataset.id)))
  );
}

// Prevent XSS (good practice)
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ---------------------------
// Form submit (Add or Update)
// ---------------------------
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const data = {
    name: fields.name.value.trim(),
    email: fields.email.value.trim(),
    phone: fields.phone.value.trim(),
    course: fields.course.value,
    age: Number(fields.age.value),
    address: fields.address.value.trim(),
  };

  const isEditing = editingId !== null;
  submitBtn.disabled = true;

  try {
    if (isEditing) {
      await apiRequest(`${API_URL}/${editingId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      showToast('Student updated successfully!');
    } else {
      await apiRequest(API_URL, {
        method: 'POST',
        body: JSON.stringify(data),
      });
      showToast('Student added successfully!');
    }

    resetForm();
    await fetchStudents();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    submitBtn.disabled = false;
  }
});

// ---------------------------
// Edit
// ---------------------------
function startEdit(id) {
  const student = students.find(s => s.id === id);
  if (!student) return;

  editingId = id;
  fields.id.value = student.id;
  fields.name.value = student.name;
  fields.email.value = student.email;
  fields.phone.value = student.phone;
  fields.course.value = student.course;
  fields.age.value = student.age;
  fields.address.value = student.address || '';

  formTitle.textContent = 'Edit Student';
  submitBtn.textContent = 'Update Student';
  cancelBtn.style.display = 'inline-block';

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------------------------
// Delete
// ---------------------------
async function deleteStudent(id) {
  const student = students.find(s => s.id === id);
  if (!student) return;

  if (!confirm(`Are you sure you want to delete "${student.name}"?`)) {
    return;
  }

  try {
    await apiRequest(`${API_URL}/${id}`, { method: 'DELETE' });
    if (editingId === id) {
      resetForm();
    }
    showToast('Student deleted successfully!');
    await fetchStudents();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ---------------------------
// Cancel edit
// ---------------------------
cancelBtn.addEventListener('click', resetForm);

function resetForm() {
  form.reset();
  editingId = null;
  formTitle.textContent = 'Add New Student';
  submitBtn.textContent = 'Add Student';
  cancelBtn.style.display = 'none';
  fields.id.value = '';
}

// ---------------------------
// Search
// ---------------------------
function applySearchFilter() {
  const q = searchInput.value.toLowerCase().trim();
  if (!q) {
    renderTable(students);
    return;
  }

  const filtered = students.filter(s =>
    s.name.toLowerCase().includes(q) ||
    s.email.toLowerCase().includes(q)
  );
  renderTable(filtered);
}

searchInput.addEventListener('input', applySearchFilter);

// ---------------------------
// Initial load
// ---------------------------
fetchStudents();

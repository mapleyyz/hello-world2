const STORAGE_KEY = 'liftlog_entries_v1';

const form = document.querySelector('#entry-form');
const dateInput = document.querySelector('#entry-date');
const weightInput = document.querySelector('#entry-weight');
const pushupsInput = document.querySelector('#entry-pushups');
const message = document.querySelector('#form-message');
const historyBody = document.querySelector('#history-body');
const resetBtn = document.querySelector('#reset-btn');

const statDays = document.querySelector('#stat-days');
const statWeight = document.querySelector('#stat-weight');
const statPushups = document.querySelector('#stat-pushups');
const statWeekly = document.querySelector('#stat-weekly');

function getTodayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveEntries(entries) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function sortDescByDate(entries) {
  return [...entries].sort((a, b) => b.date.localeCompare(a.date));
}

function formatDate(isoDate) {
  const date = new Date(`${isoDate}T00:00:00`);
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function renderStats(entries) {
  const sorted = sortDescByDate(entries);
  statDays.textContent = String(sorted.length);

  if (sorted.length === 0) {
    statWeight.textContent = '—';
    statPushups.textContent = '—';
    statWeekly.textContent = '—';
    return;
  }

  const latest = sorted[0];
  statWeight.textContent = `${latest.weight.toFixed(1)} kg`;
  statPushups.textContent = `${latest.pushups}`;

  const sevenDay = sorted.slice(0, 7);
  const avgPushups = sevenDay.reduce((sum, entry) => sum + entry.pushups, 0) / sevenDay.length;
  statWeekly.textContent = `${avgPushups.toFixed(1)}`;
}

function renderHistory(entries) {
  const sorted = sortDescByDate(entries);

  if (sorted.length === 0) {
    historyBody.innerHTML = `
      <tr class="empty-row">
        <td colspan="3">No entries yet. Add your first log above ✨</td>
      </tr>
    `;
    return;
  }

  historyBody.innerHTML = sorted
    .map(
      (entry) => `
      <tr>
        <td>${formatDate(entry.date)}</td>
        <td>${entry.weight.toFixed(1)}</td>
        <td>${entry.pushups}</td>
      </tr>
    `,
    )
    .join('');
}

function render(entries) {
  renderStats(entries);
  renderHistory(entries);
}

function showMessage(text, color = 'var(--accent)') {
  message.textContent = text;
  message.style.color = color;
}

function upsertEntry(entries, newEntry) {
  const idx = entries.findIndex((entry) => entry.date === newEntry.date);
  if (idx === -1) {
    return [...entries, newEntry];
  }

  const copy = [...entries];
  copy[idx] = newEntry;
  return copy;
}

function initialize() {
  dateInput.value = getTodayISO();
  const entries = loadEntries();
  render(entries);
}

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const date = dateInput.value;
  const weight = Number(weightInput.value);
  const pushups = Number(pushupsInput.value);

  if (!date || Number.isNaN(weight) || Number.isNaN(pushups)) {
    showMessage('Please fill out all fields with valid numbers.', 'var(--danger)');
    return;
  }

  if (weight < 20 || weight > 400 || pushups < 0 || pushups > 2000) {
    showMessage('Please enter values in realistic ranges.', 'var(--danger)');
    return;
  }

  const entries = loadEntries();
  const updated = upsertEntry(entries, {
    date,
    weight,
    pushups,
  });

  saveEntries(updated);
  render(updated);
  showMessage('Saved! Keep the streak alive 🔥');
  weightInput.value = '';
  pushupsInput.value = '';
  weightInput.focus();
});

resetBtn.addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  render([]);
  showMessage('All data cleared.', 'var(--text-muted)');
});

initialize();

'use strict';

const restaurants = {
  kju: {
    name: 'Kjū',
    closed: [1],
    firstOpen: '2027-01-05',
    specialClosed: [],
    info: 'Closed on Mondays. Reopens on 5 January 2027.'
  },
  'white-elephant': {
    name: 'White Elephant',
    closed: [],
    specialClosed: [],
    info: 'Open for dinner every day.'
  },
  zafferano: {
    name: 'Zafferano',
    closed: [0],
    specialClosed: ['2027-01-01'],
    info: 'Closed on Sundays and 1 January 2027.'
  },
  'bund-39': {
    name: 'BUND 39',
    closed: [0],
    specialClosed: [],
    info: 'Closed on Sundays.'
  }
};

const dinnerTimes = ['18:00', '18:30', '19:00', '19:30', '20:00'];
const $ = id => document.getElementById(id);
const picker = $('picker');
const dateInput = $('date-input');
const timeBlock = $('time-block');
const times = $('times');
const finalBox = $('final');
const summary = $('summary');
const copyStatus = $('copy-status');
const copyFallback = $('copy-fallback');
let selectedRestaurant = null;
let selectedDate = '';
let selectedTime = '';

function zurichNow() {
  const format = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  const parts = Object.fromEntries(format.formatToParts(new Date()).map(p => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}
function asDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date : null;
}
function prettyDate(value) {
  return asDate(value).toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  });
}
function dateProblem(id, value, today = zurichNow().date) {
  const restaurant = restaurants[id];
  const date = asDate(value);
  if (!restaurant || !date) return 'Please choose a valid date.';
  if (value < today) return 'Please choose an upcoming date.';
  if (restaurant.firstOpen && value < restaurant.firstOpen) return `${restaurant.name} is on holiday until 5 January 2027. Please pick another day.`;
  if (restaurant.specialClosed.includes(value)) return `${restaurant.name} is closed on that date. Please pick another day.`;
  if (restaurant.closed.includes(date.getUTCDay())) return `${restaurant.name} is closed on ${date.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })}s. Please pick another day.`;
  return '';
}
function availableTimes(id, value, now = zurichNow()) {
  if (dateProblem(id, value, now.date)) return [];
  return dinnerTimes.filter(time =>
    // Kjū's Sunday kitchen closes at 20:00; leave time for dinner.
    !(id === 'kju' && asDate(value).getUTCDay() === 0 && time > '19:00') &&
    !(value === now.date && time <= now.time)
  );
}
function resetCopy() {
  copyStatus.textContent = '';
  copyFallback.classList.add('hidden');
  copyFallback.value = '';
}
function renderFinal() {
  const valid = selectedRestaurant && selectedDate && selectedTime &&
    availableTimes(selectedRestaurant, selectedDate).includes(selectedTime);
  finalBox.classList.toggle('hidden', !valid);
  if (!valid) return;
  const title = document.createElement('strong');
  title.textContent = restaurants[selectedRestaurant].name;
  summary.replaceChildren(title, document.createElement('br'), prettyDate(selectedDate), document.createElement('br'), selectedTime + ' · Zürich');
}
function renderTimes() {
  times.replaceChildren();
  timeBlock.classList.toggle('hidden', !selectedDate);
  if (!selectedDate) { renderFinal(); return; }
  const slots = availableTimes(selectedRestaurant, selectedDate);
  $('time-help').textContent = slots.length
    ? 'Choose your preferred dinner time (Zürich local time).'
    : 'No remaining dinner times for that day. Please choose another date.';
  if (!slots.includes(selectedTime)) selectedTime = '';
  slots.forEach(time => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice';
    button.textContent = time;
    button.setAttribute('aria-pressed', String(selectedTime === time));
    button.addEventListener('click', () => {
      selectedTime = time;
      resetCopy();
      times.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      renderFinal();
      finalBox.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'nearest' });
    });
    times.append(button);
  });
  renderFinal();
}
function updateDate() {
  if (!selectedRestaurant) return;
  selectedDate = '';
  selectedTime = '';
  resetCopy();
  const value = dateInput.value;
  dateInput.min = zurichNow().date;
  const error = value ? dateProblem(selectedRestaurant, value) : '';
  $('date-error').textContent = error;
  dateInput.setAttribute('aria-invalid', String(Boolean(error)));
  if (value && !error) selectedDate = value;
  renderTimes();
}
dateInput.min = zurichNow().date;
dateInput.addEventListener('input', updateDate);
dateInput.addEventListener('change', updateDate);

document.querySelectorAll('.choose').forEach(button => {
  button.addEventListener('click', () => {
    const card = button.closest('.restaurant-card');
    selectedRestaurant = card.dataset.id;
    selectedDate = '';
    selectedTime = '';
    dateInput.value = '';
    dateInput.min = zurichNow().date;
    dateInput.setAttribute('aria-invalid', 'false');
    $('date-error').textContent = '';
    resetCopy();
    document.querySelectorAll('.restaurant-card').forEach(item => {
      const active = item === card;
      item.classList.toggle('selected', active);
      const choose = item.querySelector('.choose');
      choose.setAttribute('aria-pressed', String(active));
      choose.textContent = active ? 'Selected ♡' : 'Choose this one ♡';
    });
    $('picked-copy').textContent = 'You picked ' + restaurants[selectedRestaurant].name + '. Now tell me when.';
    $('date-help').textContent = restaurants[selectedRestaurant].info;
    picker.classList.remove('hidden');
    renderTimes();
    picker.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  });
});

$('copy').addEventListener('click', async () => {
  if (!selectedRestaurant || !selectedDate || !selectedTime) return;
  if (!availableTimes(selectedRestaurant, selectedDate).includes(selectedTime)) {
    updateDate();
    return;
  }
  const message = `I made my choice ♡\nRestaurant: ${restaurants[selectedRestaurant].name}\nDate: ${prettyDate(selectedDate)}\nTime: ${selectedTime} (Zürich time)\n\nYour turn now, PJ :)`;
  resetCopy();
  try {
    await navigator.clipboard.writeText(message);
    copyStatus.textContent = 'Copied! Now send it to PJ :)';
  } catch {
    copyFallback.value = message;
    copyFallback.classList.remove('hidden');
    copyFallback.focus();
    copyFallback.select();
    copyStatus.textContent = 'Select and copy the message below to send it to PJ.';
  }
});

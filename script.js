'use strict';

// Golden Crust Bakery — plain JavaScript interactions
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const header = $('#site-header');
const menuToggle = $('#menu-toggle');
const primaryNav = $('#primary-nav');
const basketButton = $('#basket-button');
const basketCount = $('#basket-count');
const basketList = $('#order-items');
const basketEmpty = $('#basket-empty');
const basketTotal = $('#basket-total');
const totalValue = $('#total-value');
const clearBasketButton = $('#clear-basket');
const toast = $('#toast');
const backToTop = $('#back-to-top');
const orderSection = $('#order');
const pickupForm = $('#pickup-form');
const formSuccess = $('#form-success');

let toastTimer;
let basket = loadBasket();

function loadBasket() {
  try {
    const saved = JSON.parse(localStorage.getItem('goldenCrustBasket'));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveBasket() {
  localStorage.setItem('goldenCrustBasket', JSON.stringify(basket));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
}

// Mobile menu
menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Open navigation' : 'Close navigation');
  primaryNav.classList.toggle('is-open', !isOpen);
  document.body.classList.toggle('menu-open', !isOpen);
});

$$('a', primaryNav).forEach(link => {
  link.addEventListener('click', () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
    primaryNav.classList.remove('is-open');
    document.body.classList.remove('menu-open');
  });
});

// Header and back-to-top state
function handleScroll() {
  const scrolled = window.scrollY > 30;
  header.classList.toggle('is-scrolled', scrolled);
  backToTop.classList.toggle('is-visible', window.scrollY > 650);
}
window.addEventListener('scroll', handleScroll, { passive: true });
handleScroll();
backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

// Product filtering
$$('.filter-button').forEach(button => {
  button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    $$('.filter-button').forEach(item => {
      const active = item === button;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });

    $$('.product-card').forEach(card => {
      const visible = filter === 'all' || card.dataset.category === filter;
      card.classList.toggle('is-hidden', !visible);
    });
  });
});

// Basket
function addToBasket(name, price) {
  const existing = basket.find(item => item.name === name);
  if (existing) existing.quantity += 1;
  else basket.push({ name, price, quantity: 1 });
  saveBasket();
  renderBasket();
  showToast(`${name} added to your basket.`);
}

function changeQuantity(name, change) {
  const item = basket.find(entry => entry.name === name);
  if (!item) return;
  item.quantity += change;
  if (item.quantity <= 0) basket = basket.filter(entry => entry.name !== name);
  saveBasket();
  renderBasket();
}

function renderBasket() {
  basketList.innerHTML = '';
  const itemCount = basket.reduce((sum, item) => sum + item.quantity, 0);
  const total = basket.reduce((sum, item) => sum + item.price * item.quantity, 0);

  basketCount.textContent = itemCount;
  basketButton.setAttribute('aria-label', `View basket, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`);
  basketEmpty.hidden = itemCount > 0;
  basketTotal.hidden = itemCount === 0;
  clearBasketButton.hidden = itemCount === 0;
  totalValue.textContent = total.toLocaleString('en-US');

  basket.forEach(item => {
    const listItem = document.createElement('li');
    listItem.className = 'basket-item';
    listItem.innerHTML = `
      <span class="basket-item__name">${item.name}</span>
      <span class="basket-item__quantity">
        <button type="button" data-action="decrease" aria-label="Remove one ${item.name}">−</button>
        <span aria-label="Quantity">${item.quantity}</span>
        <button type="button" data-action="increase" aria-label="Add one more ${item.name}">+</button>
      </span>
      <span class="basket-item__price">${(item.price * item.quantity).toLocaleString('en-US')} RSD</span>`;

    $('[data-action="decrease"]', listItem).addEventListener('click', () => changeQuantity(item.name, -1));
    $('[data-action="increase"]', listItem).addEventListener('click', () => changeQuantity(item.name, 1));
    basketList.appendChild(listItem);
  });
}

$$('.add-button').forEach(button => {
  button.addEventListener('click', () => addToBasket(button.dataset.product, Number(button.dataset.price)));
});

basketButton.addEventListener('click', () => orderSection.scrollIntoView({ behavior: 'smooth' }));
clearBasketButton.addEventListener('click', () => {
  basket = [];
  saveBasket();
  renderBasket();
  showToast('Your basket has been cleared.');
});
renderBasket();

// Pickup date: tomorrow through 30 days from now
const dateInput = $('#pickup-date');
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
const latestDate = new Date();
latestDate.setDate(latestDate.getDate() + 30);
dateInput.min = formatDate(tomorrow);
dateInput.max = formatDate(latestDate);

// Form validation
const validators = {
  name: value => value.trim().length >= 2 ? '' : 'Please enter at least 2 characters.',
  email: value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? '' : 'Please enter a valid email address.',
  'pickup-date': value => value ? '' : 'Please choose a pickup date.',
  'pickup-time': value => value ? '' : 'Please choose a pickup time.'
};

function validateField(field) {
  const message = validators[field.id]?.(field.value) || '';
  const errorElement = $(`#${field.id === 'pickup-date' ? 'date' : field.id === 'pickup-time' ? 'time' : field.id}-error`);
  field.setAttribute('aria-invalid', String(Boolean(message)));
  if (errorElement) errorElement.textContent = message;
  return !message;
}

Object.keys(validators).forEach(id => {
  const field = $(`#${id}`);
  field.addEventListener('blur', () => validateField(field));
  field.addEventListener('input', () => {
    if (field.getAttribute('aria-invalid') === 'true') validateField(field);
  });
});

pickupForm.addEventListener('submit', event => {
  event.preventDefault();
  const fieldsValid = Object.keys(validators).map(id => validateField($(`#${id}`))).every(Boolean);
  const basketValid = basket.length > 0;
  $('#basket-error').textContent = basketValid ? '' : 'Add at least one item to your basket before placing an order.';

  if (!fieldsValid || !basketValid) {
    const firstInvalid = $('[aria-invalid="true"]', pickupForm) || $('#basket-error');
    firstInvalid?.focus?.();
    showToast('Please check the highlighted details.');
    return;
  }

  pickupForm.hidden = true;
  formSuccess.hidden = false;
  basket = [];
  saveBasket();
  renderBasket();
  formSuccess.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

$('#new-order').addEventListener('click', () => {
  formSuccess.hidden = true;
  pickupForm.hidden = false;
  pickupForm.reset();
  dateInput.min = formatDate(tomorrow);
  pickupForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

// Dynamic opening status (demo uses the visitor's local time)
function updateOpenStatus() {
  const status = $('#open-status');
  const now = new Date();
  const day = now.getDay();
  const hour = now.getHours() + now.getMinutes() / 60;
  const weekend = day === 0 || day === 6;
  const opening = weekend ? 8 : 7;
  const closing = weekend ? 16 : 19;
  const open = hour >= opening && hour < closing;

  status.classList.toggle('is-closed', !open);
  status.lastChild.textContent = open
    ? ` Open today until ${String(closing).padStart(2, '0')}:00`
    : ` Closed now · Opens at ${String(opening).padStart(2, '0')}:00`;
}
updateOpenStatus();

// Scroll reveal; content remains visible when IntersectionObserver is unavailable
const revealItems = $$('.reveal');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach(item => revealObserver.observe(item));
} else {
  revealItems.forEach(item => item.classList.add('is-visible'));
}

// Newsletter demo validation
$('#newsletter-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = $('#newsletter-email');
  const message = $('#newsletter-message');
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
  message.textContent = valid ? 'Thanks — you are on the list!' : 'Please enter a valid email.';
  if (valid) input.value = '';
});

$('#current-year').textContent = new Date().getFullYear();

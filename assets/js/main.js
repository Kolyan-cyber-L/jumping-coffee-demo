/* ==========================================================================
   Jumping Coffee — Интерактив основной страницы (main.js)
   Табы меню, Stamp Card, калькулятор зала, drawer, reveal, rAF-печать
   ========================================================================== */

(() => {
  'use strict';

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Доступные табы меню ---------- */
  function initMenuTabs() {
    const tabList = document.querySelector('[data-menu-tablist]');
    if (!tabList) return;

    const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
    const panels = tabs
      .map((tab) => document.getElementById(tab.getAttribute('aria-controls')))
      .filter(Boolean);

    function activateTab(nextTab, moveFocus = false) {
      tabs.forEach((tab, index) => {
        const isSelected = tab === nextTab;
        tab.setAttribute('aria-selected', String(isSelected));
        tab.setAttribute('tabindex', isSelected ? '0' : '-1');
        if (panels[index]) {
          panels[index].hidden = !isSelected;
        }
      });

      if (moveFocus) {
        nextTab.focus();
      }
    }

    tabList.addEventListener('click', (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (!tab || !tabList.contains(tab)) return;
      activateTab(tab, false);
    });

    tabList.addEventListener('keydown', (event) => {
      const currentTab = document.activeElement;
      const idx = tabs.indexOf(currentTab);
      if (idx === -1) return;

      let nextIndex = null;
      if (event.key === 'ArrowRight') nextIndex = (idx + 1) % tabs.length;
      if (event.key === 'ArrowLeft') nextIndex = (idx - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') nextIndex = 0;
      if (event.key === 'End') nextIndex = tabs.length - 1;

      if (nextIndex !== null) {
        event.preventDefault();
        activateTab(tabs[nextIndex], true);
      }
    });
  }

  /* ---------- 2. Интерактивная Stamp Card («Собери 7 игрушек») ---------- */
  function initStampCard() {
    const card = document.querySelector('[data-stamp-card]');
    if (!card) return;

    const STORAGE_KEY = 'jc_stamp_card_v1';
    const slots = Array.from(card.querySelectorAll('[data-stamp-slot]'));
    const rewardSlot = card.querySelector('[data-stamp-reward]');
    const counterEl = card.querySelector('[data-stamp-count]');
    const statusWrap = card.querySelector('[data-stamp-status]');
    const messageEl = card.querySelector('[data-stamp-message]');
    const resetBtn = card.querySelector('[data-stamp-reset]');

    let stamped = new Set([0]); // 1-й слот отмечен по умолчанию для наглядности

    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((n) => Number.isInteger(n) && n >= 0 && n < slots.length);
          stamped = new Set(valid);
        }
      }
    } catch {
      // Если localStorage недоступен, работаем в памяти
    }

    function persist() {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(stamped)));
      } catch {
        // Игнорируем ошибку квоты/приватного режима
      }
    }

    function render(animatedIndex = null) {
      const count = stamped.size;
      const isComplete = count === slots.length;

      slots.forEach((slot, idx) => {
        const active = stamped.has(idx);
        slot.classList.toggle('is-stamped', active);
        slot.setAttribute('aria-pressed', String(active));

        if (idx === animatedIndex && active) {
          slot.classList.remove('is-stamping');
          void slot.offsetWidth;
          slot.classList.add('is-stamping');
        }
      });

      if (counterEl) {
        counterEl.textContent = `${count} / ${slots.length}`;
      }

      if (rewardSlot) {
        rewardSlot.classList.toggle('is-unlocked', isComplete);
      }

      if (statusWrap) {
        statusWrap.classList.toggle('is-complete', isComplete);
      }

      if (messageEl) {
        if (isComplete) {
          messageEl.textContent = 'Поздравляем! 8-й зимний напиток — в подарок на кассе.';
        } else {
          const left = slots.length - count;
          const word = left === 1 ? 'игрушку' : left < 5 ? 'игрушки' : 'игрушек';
          messageEl.textContent = `Нажимайте на кружки — осталось собрать ${left} ${word}.`;
        }
      }
    }

    slots.forEach((slot, idx) => {
      slot.addEventListener('click', () => {
        if (stamped.has(idx)) {
          stamped.delete(idx);
          render(null);
        } else {
          stamped.add(idx);
          render(idx);
          if (stamped.size === slots.length && window.JumpingCoffee) {
            window.JumpingCoffee.showToast('7 из 7! 8-й напиток ваш бесплатно');
          }
        }
        persist();
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        stamped = new Set();
        persist();
        render(null);
        if (window.JumpingCoffee) {
          window.JumpingCoffee.showToast('Штамп-карта сброшена');
        }
      });
    }

    render(null);
  }

  /* ---------- 3. Форма расчёта бесплатного зала ---------- */
  function initHallForm() {
    const form = document.getElementById('hall-booking-form');
    if (!form) return;

    const nameInput = form.querySelector('#hall-name');
    const nameField = nameInput ? nameInput.closest('.field') : null;
    const nameError = form.querySelector('#hall-name-error');
    const dateInput = form.querySelector('#hall-date');
    const guestsInput = form.querySelector('#hall-guests');
    const guestsBadge = form.querySelector('[data-guests-value]');
    const notesInput = form.querySelector('#hall-notes');
    const copyBtn = form.querySelector('[data-copy-request]');

    // Ставим минимальную дату = сегодня, чтобы не выбирать прошлое
    if (dateInput) {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      dateInput.min = `${yyyy}-${mm}-${dd}`;
    }

    function formatGuests(count) {
      const n = Math.abs(Number(count) || 0);
      const mod100 = n % 100;
      const mod10 = n % 10;
      let word = 'гостей';
      if (mod100 < 11 || mod100 > 14) {
        if (mod10 === 1) word = 'гость';
        else if (mod10 >= 2 && mod10 <= 4) word = 'гостя';
      }
      return `${n} ${word}`;
    }

    function updateGuestsUI() {
      if (!guestsInput) return;
      const min = Number(guestsInput.min || 5);
      const max = Number(guestsInput.max || 25);
      const val = Number(guestsInput.value || 12);
      const pct = ((val - min) / (max - min)) * 100;
      guestsInput.style.setProperty('--range-pct', `${pct}%`);
      guestsInput.setAttribute('aria-valuenow', String(val));
      if (guestsBadge) {
        guestsBadge.textContent = formatGuests(val);
      }
    }

    function validateName() {
      if (!nameInput) return true;
      const value = nameInput.value.trim();
      const ok = value.length >= 2;
      if (nameField) nameField.classList.toggle('is-error', !ok);
      if (nameError) {
        nameError.textContent = ok ? '' : 'Укажите ваше имя (минимум 2 символа)';
      }
      nameInput.setAttribute('aria-invalid', String(!ok));
      return ok;
    }

    function buildRequestText() {
      const name = nameInput ? nameInput.value.trim() : '';
      const rawDate = dateInput ? dateInput.value : '';
      const formattedDate = rawDate
        ? rawDate.split('-').reverse().join('.')
        : 'по согласованию';
      const guests = guestsInput ? guestsInput.value : '12';
      const formatEl = form.querySelector('input[name="hall-format"]:checked');
      const format = formatEl ? formatEl.value : 'Встреча / мастер-класс';
      const notes = notesInput ? notesInput.value.trim() : '';

      const lines = [
        'Здравствуйте, Jumping Coffee! Хочу забронировать зал на Акмешит, 13/3 (бесплатная аренда до 25 гостей).',
        `Имя: ${name || 'не указано'}`,
        `Дата: ${formattedDate}`,
        `Гостей: ${formatGuests(guests)}`,
        `Формат: ${format}`,
      ];

      if (notes) {
        lines.push(`Пожелания: ${notes}`);
      }

      return lines.join('\n');
    }

    if (guestsInput) {
      guestsInput.addEventListener('input', updateGuestsUI);
      updateGuestsUI();
    }

    if (nameInput) {
      nameInput.addEventListener('input', () => {
        if (nameField && nameField.classList.contains('is-error')) {
          validateName();
        }
      });
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!validateName()) {
        if (nameInput) nameInput.focus();
        return;
      }

      const text = buildRequestText();
      const url = window.JumpingCoffee
        ? window.JumpingCoffee.buildWhatsAppUrl(text)
        : `https://wa.me/77007146577?text=${encodeURIComponent(text)}`;

      window.open(url, '_blank', 'noopener,noreferrer');
      if (window.JumpingCoffee) {
        window.JumpingCoffee.showToast('Открываем WhatsApp с готовой заявкой');
      }
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        if (!validateName()) {
          if (nameInput) nameInput.focus();
          return;
        }
        const text = buildRequestText();
        if (window.JumpingCoffee) {
          window.JumpingCoffee.copyToClipboard(text, 'Текст заявки скопирован');
        }
      });
    }
  }

  /* ---------- 4. Бургер-drawer ---------- */
  function initDrawer() {
    const toggleBtn = document.querySelector('[data-drawer-open]');
    const drawer = document.getElementById('mobile-drawer');
    const backdrop = document.querySelector('[data-drawer-backdrop]');
    const closeBtn = document.querySelector('[data-drawer-close]');
    if (!toggleBtn || !drawer || !backdrop) return;

    const pageShell = [
      document.querySelector('.site-header'),
      document.getElementById('main-content'),
      document.querySelector('.site-footer'),
    ].filter(Boolean);

    let isOpen = false;

    function setDrawerState(nextOpen) {
      isOpen = nextOpen;
      drawer.classList.toggle('is-open', isOpen);
      backdrop.classList.toggle('is-open', isOpen);
      drawer.setAttribute('aria-hidden', String(!isOpen));
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
      document.body.style.overflow = isOpen ? 'hidden' : '';

      pageShell.forEach((el) => {
        if (isOpen) {
          el.setAttribute('inert', '');
        } else {
          el.removeAttribute('inert');
        }
      });

      if (isOpen) {
        drawer.removeAttribute('inert');
        if (closeBtn) closeBtn.focus();
      } else {
        drawer.setAttribute('inert', '');
      }
    }

    drawer.setAttribute('inert', '');

    toggleBtn.addEventListener('click', () => setDrawerState(!isOpen));
    backdrop.addEventListener('click', () => {
      setDrawerState(false);
      toggleBtn.focus();
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        setDrawerState(false);
        toggleBtn.focus();
      });
    }

    drawer.addEventListener('click', (event) => {
      const link = event.target.closest('a');
      if (link) setDrawerState(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isOpen) {
        setDrawerState(false);
        toggleBtn.focus();
      }
    });
  }

  /* ---------- 5. Плавное появление секций [data-reveal] ---------- */
  function initReveal() {
    const items = document.querySelectorAll('[data-reveal]');
    if (!items.length) return;

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
    );

    items.forEach((el) => observer.observe(el));
  }

  /* ---------- 6. Плавное вращение круглой печати в Hero через rAF ---------- */
  function initHeroSealRotation() {
    const ring = document.querySelector('[data-hero-seal-ring]');
    const seal = document.querySelector('[data-hero-seal]');
    if (!ring || prefersReducedMotion()) return;

    let angle = 0;
    let lastTime = performance.now();
    let isHovered = false;
    let isInView = true;
    let rafId = null;

    if (seal) {
      seal.addEventListener('mouseenter', () => { isHovered = true; });
      seal.addEventListener('mouseleave', () => { isHovered = false; });
    }

    function tick(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      if (!document.hidden && isInView) {
        const speed = isHovered ? 6 : 16; // градусов в секунду
        angle = (angle + speed * dt) % 360;
        ring.style.transform = `rotate(${angle.toFixed(2)}deg)`;
      }

      if (isInView) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    function start() {
      if (rafId !== null) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }

    function stop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    if (seal && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isInView = Boolean(entry && entry.isIntersecting);
          if (isInView) {
            start();
          } else {
            stop();
          }
        },
        { threshold: 0.05 }
      );
      observer.observe(seal);
    } else {
      start();
    }
  }

  function initMain() {
    document.documentElement.classList.add('js-ready');
    initMenuTabs();
    initStampCard();
    initHallForm();
    initDrawer();
    initReveal();
    initHeroSealRotation();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMain);
  } else {
    initMain();
  }
})();

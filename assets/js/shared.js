/* ==========================================================================
   Jumping Coffee — Общие утилиты (shared.js)
   Живой статус по времени Астаны (UTC+5), буфер обмена, toast, WhatsApp
   ========================================================================== */

(() => {
  'use strict';

  const CONFIG = {
    waPhone: '77007146577',
    openMinutes: 8 * 60,       // 08:00
    closeMinutes: 22 * 60 + 30, // 22:30
    timeZone: 'Asia/Almaty',    // Единый часовой пояс Казахстана (Астана, UTC+5)
  };

  let toastTimer = null;

  /**
   * Возвращает текущие минуты от полуночи в Астане (UTC+5).
   */
  function getAstanaMinutes() {
    const now = new Date();
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: CONFIG.timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(now);

      const hourPart = parts.find((p) => p.type === 'hour');
      const minutePart = parts.find((p) => p.type === 'minute');
      const hours = Number(hourPart ? hourPart.value : 0) % 24;
      const minutes = Number(minutePart ? minutePart.value : 0);
      return hours * 60 + minutes;
    } catch {
      // Резервный расчёт строго по UTC+5
      const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
      return (utcMinutes + 5 * 60) % (24 * 60);
    }
  }

  /**
   * Проверяет, открыта ли кофейня сейчас в Астане.
   */
  function getOpenStatus() {
    const current = getAstanaMinutes();
    const isOpen = current >= CONFIG.openMinutes && current < CONFIG.closeMinutes;
    return {
      isOpen,
      shortText: isOpen ? 'Открыто до 22:30' : 'Откроемся в 08:00',
      taplinkText: isOpen
        ? 'Открыто сегодня · 08:00–22:30'
        : 'Сейчас закрыто · откроемся в 08:00',
    };
  }

  /**
   * Обновляет все бейджи статуса [data-live-status] на странице.
   */
  function updateLiveStatusBadges() {
    const status = getOpenStatus();
    const nodes = document.querySelectorAll('[data-live-status]');

    nodes.forEach((node) => {
      node.classList.toggle('is-open', status.isOpen);
      node.classList.toggle('is-closed', !status.isOpen);

      const labelEl = node.querySelector('[data-live-status-text]') || node;
      const mode = node.getAttribute('data-status-mode');
      labelEl.textContent = mode === 'taplink' ? status.taplinkText : status.shortText;
    });
  }

  /**
   * Собирает безопасную ссылку на WhatsApp кофейни.
   */
  function buildWhatsAppUrl(text = '') {
    const base = `https://wa.me/${CONFIG.waPhone}`;
    const trimmed = String(text || '').trim();
    return trimmed ? `${base}?text=${encodeURIComponent(trimmed)}` : base;
  }

  /**
   * Показывает аккуратное toast-уведомление.
   */
  function showToast(message) {
    let toast = document.getElementById('jc-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'jc-toast';
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add('is-visible');

    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2800);
  }

  /**
   * Копирует текст в буфер обмена с надёжным fallback (включая Instagram WebView).
   */
  async function copyToClipboard(text, successMessage = 'Скопировано в буфер обмена') {
    const value = String(text || '').trim();
    if (!value) return false;

    let copied = false;

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(value);
        copied = true;
      } catch {
        // Переходим на резервный способ (например, NotAllowedError в WebView)
      }
    }

    if (!copied) {
      try {
        const helper = document.createElement('textarea');
        helper.value = value;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.top = '0';
        helper.style.left = '-9999px';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        helper.setSelectionRange(0, value.length);
        copied = document.execCommand('copy');
        document.body.removeChild(helper);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      showToast(successMessage);
      return true;
    }

    showToast('Не удалось скопировать — попробуйте вручную');
    return false;
  }

  function initCopyButtons() {
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-copy]');
      if (!btn) return;
      const text = btn.getAttribute('data-copy');
      const feedback = btn.getAttribute('data-copy-toast') || 'Адрес скопирован';
      copyToClipboard(text, feedback);
    });
  }

  function initWhatsAppLinks() {
    document.querySelectorAll('a[data-wa-text]').forEach((link) => {
      const msg = link.getAttribute('data-wa-text') || '';
      link.setAttribute('href', buildWhatsAppUrl(msg));
    });
  }

  function initShared() {
    updateLiveStatusBadges();
    window.setInterval(updateLiveStatusBadges, 60 * 1000);
    initCopyButtons();
    initWhatsAppLinks();
  }

  window.JumpingCoffee = {
    config: CONFIG,
    getOpenStatus,
    buildWhatsAppUrl,
    showToast,
    copyToClipboard,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initShared);
  } else {
    initShared();
  }
})();

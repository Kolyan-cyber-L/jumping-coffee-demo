/* ==========================================================================
   Jumping Coffee — Интерактив Taplink (links.js)
   Плавный аккордеон быстрого меню + мини-табы (Зима, Кофе, Еда)
   ========================================================================== */

(() => {
  'use strict';

  function initQuickMenuAccordion() {
    const trigger = document.querySelector('[data-accordion-trigger]');
    const panel = document.querySelector('[data-accordion-panel]');
    if (!trigger || !panel) return;

    function setOpen(open) {
      trigger.setAttribute('aria-expanded', String(open));
      panel.classList.toggle('is-open', open);
      if (open) {
        panel.removeAttribute('inert');
      } else {
        panel.setAttribute('inert', '');
      }
    }

    // По умолчанию закрыт, чтобы визитка оставалась компактной
    setOpen(false);

    trigger.addEventListener('click', () => {
      const currentlyOpen = trigger.getAttribute('aria-expanded') === 'true';
      setOpen(!currentlyOpen);
    });
  }

  function initMiniTabs() {
    const tabList = document.querySelector('[data-mini-tablist]');
    if (!tabList) return;

    const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
    const panels = tabs
      .map((tab) => document.getElementById(tab.getAttribute('aria-controls')))
      .filter(Boolean);

    function activate(nextTab, moveFocus = false) {
      tabs.forEach((tab, idx) => {
        const selected = tab === nextTab;
        tab.setAttribute('aria-selected', String(selected));
        tab.setAttribute('tabindex', selected ? '0' : '-1');
        if (panels[idx]) {
          panels[idx].hidden = !selected;
        }
      });
      if (moveFocus) nextTab.focus();
    }

    tabList.addEventListener('click', (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (!tab || !tabList.contains(tab)) return;
      activate(tab, false);
    });

    tabList.addEventListener('keydown', (event) => {
      const idx = tabs.indexOf(document.activeElement);
      if (idx === -1) return;

      let nextIdx = null;
      if (event.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
      if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') nextIdx = 0;
      if (event.key === 'End') nextIdx = tabs.length - 1;

      if (nextIdx !== null) {
        event.preventDefault();
        activate(tabs[nextIdx], true);
      }
    });
  }

  function initLinks() {
    initQuickMenuAccordion();
    initMiniTabs();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLinks);
  } else {
    initLinks();
  }
})();

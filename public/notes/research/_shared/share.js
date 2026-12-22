/* ============================================================
   Knowledge Research — Share button + back link helper

   Looks for a `.share-btn` button rendered by the host page
   (inside `.page-tools`). On mobile / supported browsers it
   triggers the native Web Share API. Otherwise it opens a
   small popover with: copy link, X/Twitter, Facebook, LinkedIn.

   The script is dependency-free, defers parsing, and is safe
   to load on the index page (where there is no .share-btn).
   ============================================================ */
(function () {
  'use strict';

  function init() {
    var btn = document.querySelector('.share-btn');
    if (!btn) return;

    var url = window.location.href;
    var title = document.title || '';
    var text = '';
    var meta = document.querySelector('meta[name="description"]');
    if (meta) text = meta.getAttribute('content') || '';

    // Native share path — clean handoff to OS sheet on mobile / Safari / Edge
    var hasNative = typeof navigator.share === 'function';

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (hasNative) {
        navigator.share({ title: title, text: text, url: url }).catch(function () {
          // user dismissed — ignore
        });
        return;
      }
      togglePopover();
    });

    // Build popover only when needed (fallback path)
    var popover = null;

    function buildPopover() {
      popover = document.createElement('div');
      popover.className = 'share-popover';
      popover.innerHTML =
        '<button type="button" class="share-option" data-share="copy">' +
          icon('link') + '<span>Sao chép link</span>' +
        '</button>' +
        '<a class="share-option" data-share="x" target="_blank" rel="noopener" ' +
          'href="https://twitter.com/intent/tweet?url=' + encodeURIComponent(url) +
          '&text=' + encodeURIComponent(title) + '">' +
          icon('x') + '<span>X / Twitter</span>' +
        '</a>' +
        '<a class="share-option" data-share="facebook" target="_blank" rel="noopener" ' +
          'href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '">' +
          icon('facebook') + '<span>Facebook</span>' +
        '</a>' +
        '<a class="share-option" data-share="linkedin" target="_blank" rel="noopener" ' +
          'href="https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url) + '">' +
          icon('linkedin') + '<span>LinkedIn</span>' +
        '</a>';
      btn.parentNode.appendChild(popover);

      popover.querySelector('[data-share="copy"]').addEventListener('click', function () {
        copyToClipboard(url).then(function () {
          showToast('Đã sao chép link');
          closePopover();
        });
      });

      // close on outside click / escape
      document.addEventListener('click', function (ev) {
        if (!popover) return;
        if (popover.contains(ev.target) || btn.contains(ev.target)) return;
        closePopover();
      });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') closePopover();
      });
    }

    function togglePopover() {
      if (!popover) buildPopover();
      var open = popover.getAttribute('data-open') === 'true';
      if (open) closePopover();
      else openPopover();
    }
    function openPopover()  { popover.setAttribute('data-open', 'true'); }
    function closePopover() { if (popover) popover.setAttribute('data-open', 'false'); }
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    // legacy fallback
    return new Promise(function (resolve) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (_) {}
      document.body.removeChild(ta);
      resolve();
    });
  }

  var toastEl = null;
  function showToast(message) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'share-toast';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.setAttribute('data-show', 'true');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      toastEl.setAttribute('data-show', 'false');
    }, 1800);
  }

  function icon(name) {
    var paths = {
      link:     '<path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 1 0-7.07-7.07l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 1 0 7.07 7.07l1.5-1.5"/>',
      x:        '<path d="M4 4l16 16M20 4L4 20"/>',
      facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
      linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || '') + '</svg>';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

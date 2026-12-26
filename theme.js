// Runs in <head>, so the saved theme is set before the page is drawn.
(function () {
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) {}
  if (saved === 'dark' || saved === 'light') root.dataset.theme = saved;

  var system = matchMedia('(prefers-color-scheme: dark)');
  function isDark() {
    return root.dataset.theme ? root.dataset.theme === 'dark' : system.matches;
  }

  document.addEventListener('DOMContentLoaded', function () {
    var button = document.querySelector('.theme');
    function label() { button.setAttribute('aria-label', isDark() ? 'Light mode' : 'Dark mode'); button.title = button.getAttribute('aria-label'); }
    button.hidden = false;
    label();
    system.addEventListener('change', label);
    button.addEventListener('click', function () {
      root.dataset.theme = isDark() ? 'light' : 'dark';
      try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
      label();
    });
  });
})();

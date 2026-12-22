// Runs before first paint: pick the view so the page does not flash the wrong one.
// If the app fails to load, fall back to the static plain view.
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  root.dataset.view = location.hash === '#plain' ? 'plain' : 'console';
  function fallBack() {
    if ('ready' in root.dataset) return;
    root.classList.remove('js');
    root.dataset.view = 'plain';
  }
  addEventListener('error', fallBack, true);
  addEventListener('load', function () { setTimeout(fallBack, 3000); });
})();

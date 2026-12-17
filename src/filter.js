// Category filter + search for the deals index. Works without JS too (all cards show).
(function () {
  var chips = document.querySelectorAll('.chip');
  var cards = document.querySelectorAll('#deal-grid .card');
  var search = document.getElementById('deal-search');
  var empty = document.getElementById('no-results');
  var active = 'all';

  function apply() {
    var q = (search.value || '').trim().toLowerCase();
    var shown = 0;
    cards.forEach(function (c) {
      var ok = (active === 'all' || c.dataset.category === active) && (!q || c.dataset.name.indexOf(q) !== -1);
      c.hidden = !ok;
      if (ok) shown++;
    });
    empty.hidden = shown > 0;
  }

  function select(cat) {
    active = cat;
    chips.forEach(function (ch) {
      var on = ch.dataset.filter === cat;
      ch.classList.toggle('is-active', on);
      ch.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    apply();
  }

  chips.forEach(function (ch) {
    ch.addEventListener('click', function () {
      select(ch.dataset.filter);
      history.replaceState(null, '', ch.dataset.filter === 'all' ? location.pathname : '#' + ch.dataset.filter);
    });
  });
  search.addEventListener('input', apply);

  var hash = location.hash.slice(1);
  if (hash && document.querySelector('.chip[data-filter="' + hash + '"]')) select(hash);
})();

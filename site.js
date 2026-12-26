(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The menu follows the page once the first screen is gone, and shows the current section
  var top = document.querySelector('.top'), hero = document.querySelector('.hero');
  var links = [].slice.call(top.querySelectorAll('nav a'));
  var parts = links.map(function (a) { return document.getElementById(a.hash.slice(1)); });
  var here = !!document.getElementById('about');
  function menu() {
    var stuck = hero.getBoundingClientRect().bottom < 70;
    if (stuck !== top.classList.contains('stuck')) {
      hero.style.paddingTop = stuck ? top.offsetHeight + 'px' : '';   // keeps the page from jumping
      top.classList.toggle('stuck', stuck);
    }
    if (!here) return;
    var now = -1, end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    parts.forEach(function (p, i) { if (p.getBoundingClientRect().top < innerHeight * .4) now = i; });
    if (end) now = links.length - 1;
    links.forEach(function (a, i) { if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  addEventListener('scroll', menu, { passive: true }); addEventListener('resize', menu); menu();

  // Screens of CargoPilot
  document.querySelectorAll('.screens').forEach(function (box) {
    var img = box.querySelector('img'), tabs = box.querySelectorAll('button');
    box.querySelector('.tabs').hidden = false;
    var shown = tabs[0], wanted = shown;
    function press(tab) { tabs.forEach(function (t) { t.setAttribute('aria-pressed', t === tab); }); }
    function load(tab) { var next = new Image(); next.src = 'img/cargopilot-' + tab.dataset.file + '.webp'; return next; }
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        wanted = tab; press(tab);
        var next = load(tab);   // the old picture stays until the new one is here
        next.onload = function () { if (wanted === tab) { shown = tab; img.src = next.src; img.alt = tab.dataset.alt; } };
        next.onerror = function () { if (wanted === tab) { wanted = shown; press(shown); } };
      });
    });
    // Fetch the other pictures as soon as someone goes near the buttons
    ['pointerover', 'focusin'].forEach(function (e) { box.querySelector('.tabs').addEventListener(e, function () { tabs.forEach(load); }, { once: true }); });
  });

  // Drawings move three times, and only while they are on screen
  if (window.IntersectionObserver) {
    var watch = new IntersectionObserver(function (list) {
      list.forEach(function (item) { item.target.classList.toggle('play', item.isIntersecting); });
    }, { threshold: .3 });
    document.querySelectorAll('svg.scene, svg.letter, .asks svg').forEach(function (s) { watch.observe(s); });
  }

  // A robot drives down the road of the experience section while the page scrolls
  var route = document.querySelector('.route');
  if (route && !still) {
    var robot = document.createElement('i'), end = route.lastElementChild;
    robot.className = 'rover'; robot.setAttribute('aria-hidden', 'true');
    route.firstElementChild.appendChild(robot);
    var move = function () {
      var way = end.offsetTop - route.firstElementChild.offsetTop;
      var done = (innerHeight * .55 - route.getBoundingClientRect().top) / way;
      robot.style.transform = 'translateY(' + Math.max(0, Math.min(1, done)) * way + 'px)';
    };
    addEventListener('scroll', move, { passive: true }); addEventListener('resize', move); move();
  }

  // Choose a project to mark the skills it used
  var pick = document.querySelector('.pick');
  if (pick) {
    var picks = pick.querySelectorAll('button'), skills = document.querySelectorAll('.skills li');
    pick.hidden = false;
    picks.forEach(function (b) {
      b.addEventListener('click', function () {
        var on = b.getAttribute('aria-pressed') !== 'true', used = on ? b.dataset.used.split('|') : [];
        picks.forEach(function (o) { o.setAttribute('aria-pressed', on && o === b); });
        skills.forEach(function (s) {
          s.classList.toggle('used', used.indexOf(s.textContent) > -1);
          s.classList.toggle('other', on && used.indexOf(s.textContent) < 0);
        });
        pick.querySelector('.heard').textContent = on ? b.textContent + ': ' + used.join(', ') : '';
      });
    });
  }

  // Copy the email address
  var copy = document.querySelector('.copy'), reset;
  if (navigator.clipboard) {
    var tell = function (word, sentence) {
      var heard = document.querySelector('.mail .heard');   // for screen readers
      copy.textContent = word; heard.textContent = sentence;
      clearTimeout(reset);
      reset = setTimeout(function () { copy.textContent = 'Copy'; heard.textContent = ''; }, 2000);
    };
    copy.hidden = false;
    copy.addEventListener('click', function () {
      navigator.clipboard.writeText('saafiramez@gmail.com').then(function () {
        tell('Copied', 'Email address copied');
      }, function () {   // the browser refused: select the address, so it can be copied by hand
        getSelection().selectAllChildren(document.querySelector('.mail a'));
        tell('Selected', 'Email address selected');
      });
    });
  }

  // The race: both bars grow at the same speed, so length is time.
  var race = document.querySelector('.race');
  var again = document.querySelector('.again');
  function run() {
    race.classList.remove('run');
    void race.offsetWidth;
    race.classList.add('run');
  }
  if (race && !still) {
    again.hidden = false;
    again.addEventListener('click', run);
    new IntersectionObserver(function (seen, watcher) {
      if (seen[0].isIntersecting) { run(); watcher.disconnect(); }
    }, { threshold: .5 }).observe(race);
  }
})();

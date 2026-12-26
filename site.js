(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Screens of CargoPilot
  document.querySelectorAll('.screens').forEach(function (box) {
    var img = box.querySelector('img'), tabs = box.querySelectorAll('button');
    box.querySelector('.tabs').hidden = false;
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.setAttribute('aria-pressed', t === tab); });
        img.src = 'img/cargopilot-' + tab.dataset.file + '.webp'; img.alt = tab.dataset.alt;
      });
    });
  });

  // Drawings move three times, and only while they are on screen
  if (window.IntersectionObserver) {
    var watch = new IntersectionObserver(function (list) {
      list.forEach(function (item) { item.target.classList.toggle('play', item.isIntersecting); });
    }, { threshold: .3 });
    document.querySelectorAll('svg.scene, svg.letter').forEach(function (s) { watch.observe(s); });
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

  // Copy the email address
  var copy = document.querySelector('.copy');
  if (navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', function () {
      navigator.clipboard.writeText('saafiramez@gmail.com').then(function () {
        copy.textContent = 'Copied';
        setTimeout(function () { copy.textContent = 'Copy'; }, 2000);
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

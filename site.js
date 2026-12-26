(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The race: both bars grow at the same speed, so length is time.
  var race = document.querySelector('.race');
  var again = document.querySelector('.again');
  function run() {
    race.classList.remove('run');
    void race.offsetWidth;
    race.classList.add('run');
  }
  if (!still) {
    again.hidden = false;
    again.addEventListener('click', run);
    new IntersectionObserver(function (seen, watcher) {
      if (seen[0].isIntersecting) { run(); watcher.disconnect(); }
    }, { threshold: .5 }).observe(race);
  }
})();

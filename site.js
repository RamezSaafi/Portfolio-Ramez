(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The robot: eyes follow the pointer, it drives on scroll, and it talks on click.
  var robot = document.querySelector('.robot');
  var driver = document.querySelector('.driver');
  var eyes = document.querySelector('.eyes');
  var bubble = document.querySelector('.bubble');
  var lines = [
    'Ramez connected real robots to a web app.',
    'He speaks Arabic, French, English and some German.',
    'His Rust tool scans 32,124 files in under a second.',
    'He built a truck tracking platform on his own.',
    'That\'s all I know. Keep scrolling!'
  ];
  var next = 0;

  robot.addEventListener('click', function () {
    bubble.textContent = lines[next];
    next = (next + 1) % lines.length;
    if (still) return;
    robot.classList.remove('jump');
    void robot.offsetWidth; // restart the animation
    robot.classList.add('jump');
  });

  if (!still) {
    addEventListener('pointermove', function (e) {
      var box = robot.getBoundingClientRect();
      var dx = e.clientX - (box.left + box.width * .62);
      var dy = e.clientY - (box.top + box.height * .5);
      var far = Math.hypot(dx, dy) || 1;
      var reach = Math.min(far / 25, 9);
      eyes.style.transform = 'translate(' + dx / far * reach + 'px,' + dy / far * reach + 'px)';
    });
    var drive = function () {
      var road = driver.parentNode.clientWidth;
      var x = Math.min(scrollY * .9, road);
      driver.style.transform = 'translateX(' + x + 'px)';
      robot.style.setProperty('--turn', x * 1.8 + 'deg');
    };
    addEventListener('scroll', drive, { passive: true });
    drive();
  }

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

  // The belt repeats the skills list twice, so the loop has no visible jump.
  var parcels = document.querySelector('.parcels');
  var skills = [].map.call(document.querySelectorAll('.groups dd'), function (dd) {
    return dd.textContent.split(', ');
  });
  var mixed = [];
  for (var i = 0; i < 7; i++) skills.forEach(function (g) { if (g[i]) mixed.push(g[i]); });
  mixed.concat(mixed).forEach(function (name, n) {
    var box = document.createElement('span');
    box.textContent = name;
    n = n % mixed.length;
    if (n % 3 === 0) box.classList.add('tall');
    if (n % 4 === 0) box.classList.add('pale');
    parcels.appendChild(box);
  });
})();

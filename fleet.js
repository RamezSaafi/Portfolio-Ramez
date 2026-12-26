// A small fleet on a grid. Each robot holds the stop it is on and the one it drives to, so two robots can never meet.
(function () {
  var cv = document.querySelector('canvas'), g = cv.getContext('2d');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cols, rows, gap, ox, oy, W, H, links, bots, held, colour, over = -1;
  var text = document.querySelector('.key p'), pause = document.querySelector('.pause');
  var CUT = [[1, 0, 2, 0], [3, 1, 3, 2], [0, 3, 1, 3], [4, 3, 4, 4], [2, 2, 2, 3], [5, 1, 6, 1]]; // missing streets

  // The map uses the colours of the page, so it follows light and dark mode.
  function paint() {
    var css = getComputedStyle(document.documentElement);
    colour = {};
    ['road', 'bg', 'ink', 'link', 'wheel'].forEach(function (k) { colour[k] = css.getPropertyValue('--' + k).trim(); });
  }

  function id(x, y) { return y * cols + x; }
  function at(n) { return { x: ox + (n % cols) * gap, y: oy + Math.floor(n / cols) * gap }; }

  function setup() {
    var dpr = devicePixelRatio || 1;
    W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    gap = Math.max(64, Math.min(104, W / 6.4));
    cols = Math.max(4, Math.floor((W - 56) / gap) + 1); rows = Math.max(3, Math.floor((H - 56) / gap) + 1);
    ox = (W - (cols - 1) * gap) / 2; oy = (H - (rows - 1) * gap) / 2;
    links = [];
    for (var n = 0; n < cols * rows; n++) links.push([]);
    var cut = {};
    CUT.forEach(function (c) { cut[id(c[0], c[1]) + '-' + id(c[2], c[3])] = c[0] < cols && c[2] < cols && c[1] < rows && c[3] < rows; });
    function join(a, b) { if (!cut[a + '-' + b]) { links[a].push(b); links[b].push(a); } }
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      if (x + 1 < cols) join(id(x, y), id(x + 1, y));
      if (y + 1 < rows) join(id(x, y), id(x, y + 1));
    }
    held = {}; bots = [];
    var count = Math.max(3, Math.min(6, Math.round(cols * rows / 6)));
    for (var i = 0; i < count; i++) {
      var s = Math.floor((i * .618 + .15) % 1 * cols * rows);   // spread the robots over the map
      while (held[s] !== undefined) s = (s + 1) % (cols * rows);
      bots.push({ on: s, to: null, t: 0, goal: null, path: [], rest: i * 500, load: false, asked: false }); held[s] = i;
    }
  }

  // Shortest path that avoids stops held by other robots.
  function route(from, goal, me, ignore) {
    var prev = {}, line = [from]; prev[from] = -1;
    while (line.length) {
      var n = line.shift();
      if (n === goal) { var p = []; while (n !== from) { p.unshift(n); n = prev[n]; } return p; }
      links[n].forEach(function (m) {
        if (m in prev || (!ignore && held[m] !== undefined && held[m] !== me)) return;
        prev[m] = n; line.push(m);
      });
    }
    return null;
  }

  function say(words) { text.textContent = words; }

  function send(goal) {
    var best = null, len = 1e9;
    bots.forEach(function (b, i) {
      if (b.asked) return;
      var p = route(b.on, goal, i, true);
      if (p && p.length < len) { len = p.length; best = b; }
    });
    if (!best) { say('All the robots are busy. Try again in a moment.'); return; }
    if (len === 0) { say('A robot is already there. Choose another stop.'); return; }
    say('The nearest robot is on its way: ' + len + (len === 1 ? ' stop' : ' stops') + ' to go.');
    best.goal = goal; best.asked = true; best.load = true; best.path = []; best.rest = 0;
  }

  function step(b, i, dt) {
    if (b.to !== null) {
      b.t += dt / 620;
      if (b.t < 1) return;
      if (held[b.on] === i) delete held[b.on];
      b.on = b.to; b.to = null; b.t = 0;
      if (b.on === b.goal) {
        if (b.asked) say('Delivered. Choose another stop.');
        b.goal = null; b.path = []; b.rest = 900; b.load = false; b.asked = false;
      }
    }
    if (b.rest > 0) { b.rest -= dt; return; }
    if (b.goal === null) {
      var n = Math.floor(Math.random() * links.length);
      if (n === b.on || bots.some(function (o) { return o.goal === n || o.on === n; })) return;
      b.goal = n; b.load = true;
    }
    b.path = route(b.on, b.goal, i, false) || [];
    var next = b.path[0];
    if (next === undefined) {   // no free way: step aside, then try again
      var free = links[b.on].filter(function (m) { return held[m] === undefined; });
      if (!free.length || Math.random() < .5) { b.rest = 250; return; }
      next = free[Math.floor(Math.random() * free.length)];
    }
    held[next] = i; b.to = next;
  }

  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function where(b) {
    var a = at(b.on); if (b.to === null) return a;
    var z = at(b.to), k = ease(Math.min(b.t, 1)); return { x: a.x + (z.x - a.x) * k, y: a.y + (z.y - a.y) * k };
  }
  function box(x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }

  function draw() {
    g.clearRect(0, 0, W, H); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = colour.road; g.lineWidth = 12; g.beginPath();
    links.forEach(function (l, n) { l.forEach(function (m) { if (m > n) { var a = at(n), b = at(m); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); } }); });
    g.stroke();
    bots.forEach(function (b) {   // planned way
      if (b.goal === null) return;
      var p = where(b); g.strokeStyle = b.asked ? '#f2a900' : colour.link; g.globalAlpha = b.asked ? 1 : .45; g.lineWidth = 4; g.beginPath(); g.moveTo(p.x, p.y);
      if (b.to !== null) { var z = at(b.to); g.lineTo(z.x, z.y); }
      (b.path[0] === b.to ? b.path.slice(1) : b.to === null ? b.path : []).forEach(function (n) { var q = at(n); g.lineTo(q.x, q.y); });
      g.stroke(); g.globalAlpha = 1;
    });
    links.forEach(function (_, n) {
      var a = at(n), who = bots.find(function (b) { return b.goal === n; });
      g.beginPath(); g.arc(a.x, a.y, who ? 11 : 8, 0, 7); g.fillStyle = who ? (who.asked ? '#ffc629' : colour.link) : colour.bg; g.fill();
      g.strokeStyle = colour.ink; g.lineWidth = 3; g.stroke();
      if (n === over) { g.beginPath(); g.arc(a.x, a.y, 17, 0, 7); g.strokeStyle = '#f2a900'; g.stroke(); }
    });
    bots.forEach(function (b) {
      var p = where(b), s = gap > 80 ? 1 : .8;
      g.save(); g.translate(p.x, p.y); g.scale(s, s);
      g.fillStyle = colour.wheel; box(-19, 10, 12, 12, 6); g.fill(); box(7, 10, 12, 12, 6); g.fill();
      g.lineWidth = 3; g.strokeStyle = '#101a33';
      if (b.load) { g.fillStyle = '#d39a5c'; box(-11, -30, 22, 16, 2); g.fill(); g.stroke(); }
      g.fillStyle = b.asked ? '#ffc629' : '#fff'; box(-25, -16, 50, 32, 10); g.fill(); g.stroke();
      g.fillStyle = '#101a33'; box(-14, -9, 28, 16, 6); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(-5, -1, 2.6, 0, 7); g.arc(5, -1, 2.6, 0, 7); g.fill();
      g.restore();
    });
  }

  var last = 0, running = false, seen = false, paused = false;
  function frame(now) {
    if (!running) return;
    var dt = Math.min(now - last, 50); last = now;
    bots.forEach(function (b, i) { step(b, i, dt); });
    draw(); requestAnimationFrame(frame);
  }
  function skip(ms) { for (; ms > 0; ms -= 20) bots.forEach(function (b, i) { step(b, i, 20); }); }

  function drive() {
    var go = seen && !paused && !still;
    if (go && !running) requestAnimationFrame(function (n) { last = n; frame(n); });
    running = go;
  }
  function order(stop) {
    send(stop);
    if (still) {   // no movement: jump to the end of the delivery
      for (var i = 0; i < 120 && bots.some(function (b) { return b.asked; }); i++) skip(1000);
      draw();
    } else if (paused) pause.click();
  }

  function nearest(e) {
    var r = cv.getBoundingClientRect(), best = 0, d = 1e9;
    links.forEach(function (_, n) { var a = at(n), q = Math.hypot(a.x - e.clientX + r.left, a.y - e.clientY + r.top); if (q < d) { d = q; best = n; } });
    return best;
  }
  function hover(stop) { if (stop !== over) { over = stop; if (!running) draw(); } }
  cv.addEventListener('click', function (e) { order(nearest(e)); });
  cv.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') hover(nearest(e)); });
  cv.addEventListener('pointerleave', function () { hover(-1); });
  document.querySelector('.send').addEventListener('click', function () {
    var free = links.map(function (_, n) { return n; }).filter(function (n) { return held[n] === undefined; });
    order(free[Math.floor(Math.random() * free.length)]);
  });
  pause.hidden = still;
  pause.addEventListener('click', function () {
    paused = !paused; pause.textContent = paused ? 'Play' : 'Pause'; drive();
  });
  var wide = cv.clientWidth;
  addEventListener('resize', function () { if (cv.clientWidth !== wide) { wide = cv.clientWidth; setup(); draw(); } });
  function repaint() { paint(); draw(); }
  new MutationObserver(repaint).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', repaint);

  paint(); setup(); draw();
  // Runs only while the map is on screen.
  new IntersectionObserver(function (list) { seen = list[list.length - 1].isIntersecting; drive(); }).observe(cv);
})();

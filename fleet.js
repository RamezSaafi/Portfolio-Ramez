// A small fleet of robots in a town.
// Each robot holds the stop it is on and the one it drives to, so two robots can never meet.
(function () {
  var cv = document.querySelector('.map canvas'), g = cv.getContext('2d');
  var text = document.querySelector('.key p'), pause = document.querySelector('.pause');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W, H, A, B, S, ox, oy, dpr;            // size of the drawing
  var stops, links, streets, blocks, ground; // the town
  var bots, held, colour, over = -1, pops = [];

  /* ---------- Drawing in 3D: x goes down right, y goes down left, z goes up ---------- */

  function at(x, y, z) { return [ox + (x - y) * A, oy + (x + y) * B - (z || 0) * S]; }
  function shape(c, fill, points) {
    c.fillStyle = fill; c.beginPath();
    points.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); });
    c.closePath(); c.fill();
  }
  function flat(c, fill, x0, y0, x1, y1, z) { shape(c, fill, [at(x0, y0, z), at(x1, y0, z), at(x1, y1, z), at(x0, y1, z)]); }
  function sideL(c, fill, y, x0, x1, z0, z1) { shape(c, fill, [at(x0, y, z0), at(x1, y, z0), at(x1, y, z1), at(x0, y, z1)]); }
  function sideR(c, fill, x, y0, y1, z0, z1) { shape(c, fill, [at(x, y0, z0), at(x, y1, z0), at(x, y1, z1), at(x, y0, z1)]); }
  function box(c, x0, y0, x1, y1, z0, z1, k) {
    sideL(c, k[1], y1, x0, x1, z0, z1); sideR(c, k[2], x1, y0, y1, z0, z1); flat(c, k[0], x0, y0, x1, y1, z1);
  }
  function windows(c, x0, y0, x1, y1, z1, seed) {
    var rows = Math.floor((z1 - 8) / 13), n = 0;
    function glass() { n++; return colour.lit && (seed * 7 + n * 13) % 5 < 2 ? colour.lit : colour.glass; }
    for (var r = 0; r < rows; r++) {
      var z = 9 + r * 13, u;
      for (u = x0 + .05; u < x1 - .07; u += .11) sideL(c, glass(), y1, u, u + .055, z, z + 7);
      for (u = y0 + .05; u < y1 - .07; u += .11) sideR(c, glass(), x1, u, u + .055, z, z + 7);
    }
  }
  function tree(c, x, y, r) {
    var q = at(x, y, 0);
    c.fillStyle = colour.trunk; c.fillRect(q[0] - 1.5 * S, q[1] - 9 * S, 3 * S, 9 * S);
    c.fillStyle = colour.leafDark; c.beginPath(); c.arc(q[0], q[1] - (8 + r) * S, r * S, 0, 7); c.fill();
    c.fillStyle = colour.leaf; c.beginPath(); c.arc(q[0] - r * .22 * S, q[1] - (8 + r * 1.2) * S, r * .74 * S, 0, 7); c.fill();
  }

  function rand(i, j, k) { var n = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return n - Math.floor(n); }

  // What stands on a block. Returns boxes for the shadows too.
  function plan(i, j) {
    var a = rand(i, j, 1), h = 21 + Math.floor(rand(i, j, 2) * 1.7) * 13;
    if (a < .3) return { trees: [[.34, .62, 9], [.7, .46, 11], [.64, .74, 8]], boxes: [] };
    if (a < .4) return { trees: [[.72, .4, 9]], boxes: [[.36, .5, .54, .68, 12, 'parcel'], [.57, .6, .69, .72, 8, 'parcel']] };
    if (a < .6) return { trees: [], boxes: [[.33, .33, .8, .8, 15, 'hall']] };
    if (a < .8) return { trees: [[.7, .7, 8]], boxes: [[.33, .33, .8, .56, h, 'house'], [.33, .56, .56, .8, 21, 'house']] };
    return { trees: [], boxes: [[.35, .35, .79, .79, h, 'house']] };
  }
  function drawBlock(c, i, j) {
    var what = plan(i, j), seed = Math.floor(rand(i, j, 3) * 99);
    var k = rand(i, j, 4) < .5 ? colour.wallA : colour.wallB;
    what.trees.filter(function (t) { return t[1] < .5; }).forEach(function (t) { tree(c, i + t[0], j + t[1], t[2]); });
    what.boxes.forEach(function (b) {
      var x0 = i + b[0], y0 = j + b[1], x1 = i + b[2], y1 = j + b[3], z = b[4];
      if (b[5] === 'parcel') { box(c, x0, y0, x1, y1, 0, z, colour.parcel); return; }
      box(c, x0, y0, x1, y1, 0, z, k);
      if (b[5] === 'hall') {
        sideL(c, colour.glass, y1, x0 + .06, x0 + .2, 0, 10); sideL(c, colour.glass, y1, x0 + .26, x0 + .4, 0, 10);
        for (var n = 0; n < 3; n++) box(c, x0 + .06 + n * .14, y0 + .08, x0 + .13 + n * .14, y1 - .08, z, z + 3, k);
      } else {
        windows(c, x0, y0, x1, y1, z, seed);
        if (x1 - x0 > .4) box(c, x0 + .08, y0 + .06, x0 + .19, y0 + .15, z, z + 5, k);
      }
    });
    what.trees.filter(function (t) { return t[1] >= .5; }).forEach(function (t) { tree(c, i + t[0], j + t[1], t[2]); });
  }

  /* ---------- The town ---------- */

  function paint() {   // colours come from the page, so they follow light and dark mode
    var css = getComputedStyle(document.documentElement);
    function v(k) { return css.getPropertyValue('--' + k).trim(); }
    colour = {
      street: v('street'), line: v('line'), lawn: v('lawn'), kerb: v('kerb'), shade: v('shade'), glass: v('glass'), lit: v('lit') === 'none' ? '' : v('lit'),
      leaf: v('leaf'), leafDark: v('leaf-dark'), trunk: v('trunk'), stop: v('stop'),
      wallA: [v('a1'), v('a2'), v('a3')], wallB: [v('b1'), v('b2'), v('b3')],
      parcel: ['#e8b67c', '#cf9557', '#b27b41'], yellow: ['#ffd95e', '#ffc629', '#e0a400']
    };
  }

  function sheet(w, h) {
    var c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
    var k = c.getContext('2d'); k.scale(dpr, dpr); return { image: c, c: k, w: Math.ceil(w * dpr) / dpr, h: Math.ceil(h * dpr) / dpr };
  }

  function build() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
    var wide = getComputedStyle(cv).position === 'absolute', low = wide && H < 500, left = 0, top = !wide ? 34 : low ? 56 : 96;   // wide: the text is next to the town
    if (wide) left = document.querySelector('.hello').getBoundingClientRect().right - cv.getBoundingClientRect().left + 36;
    A = wide ? Math.max(low ? 60 : 74, Math.min(112, W / 14.5)) : Math.max(56, Math.min(84, W / 6.2)); B = A / 2; S = A / 74;
    ox = left + (W - left) * .5; oy = top + (H - top) * .46;

    var all = {}, live = [], n = 30, x, y;
    for (y = -n; y <= n; y++) for (x = -n; x <= n; x++) {
      var q = at(x, y);
      if (q[0] < left - (wide ? 0 : A * 2) || q[0] > W + A * 2 || q[1] < top + 20 || q[1] > H + B * 5) continue;
      all[x + ',' + y] = { x: x, y: y, live: q[0] > left + 12 && q[0] < W - 26 && q[1] > top + 40 && q[1] < H - (low ? 112 : wide ? 84 : 26) };
    }
    function get(a, b) { return all[a + ',' + b]; }
    function around(s) { return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(function (d) { return get(s.x + d[0], s.y + d[1]); }).filter(Boolean); }

    // Remove the streets that lead nowhere.
    for (var ends = true; ends;) {
      ends = false;
      Object.keys(all).forEach(function (k) { if (around(all[k]).length < 2) { delete all[k]; ends = true; } });
    }

    // Keep the biggest connected part for the robots.
    Object.keys(all).forEach(function (k) {
      if (!all[k].live || all[k].group) return;
      var line = [all[k]], part = []; all[k].group = true;
      while (line.length) {
        var s = line.shift(); part.push(s);
        around(s).forEach(function (m) { if (m.live && !m.group) { m.group = true; line.push(m); } });
      }
      if (part.length > live.length) live = part;
    });
    stops = live; live.forEach(function (s, i) { s.id = i; });
    links = live.map(function (s) {
      return around(s).filter(function (m) { return m.id !== undefined; }).map(function (m) { return m.id; });
    });
    streets = []; blocks = [];
    Object.keys(all).forEach(function (k) {
      var s = all[k], r = get(s.x + 1, s.y), d = get(s.x, s.y + 1);
      if (r) streets.push([s.x, s.y, 1, 0]); if (d) streets.push([s.x, s.y, 0, 1]);
      if (r && d && get(s.x + 1, s.y + 1)) blocks.push({ x: s.x, y: s.y, deep: s.x + s.y + 1 });
    });
    blocks.sort(function (a, b) { return a.deep - b.deep; });
    render();

    held = {}; bots = []; pops = [];
    var count = Math.max(3, Math.min(7, Math.round(stops.length / 6)));
    for (var i = 0; i < count; i++) {
      var at0 = Math.floor((i * .618 + .15) % 1 * stops.length);   // spread the robots over the town
      while (held[at0] !== undefined) at0 = (at0 + 1) % stops.length;
      bots.push({ on: at0, to: null, t: 0, goal: null, path: [], rest: i * 500, load: false, asked: false, dir: i % 2 ? 'x' : 'y' }); held[at0] = i;
    }
  }

  function render() {   // everything that does not move is drawn once
    ground = sheet(W, H); var c = ground.c, w = .18;
    streets.forEach(function (s) { flat(c, colour.street, s[0] - w, s[1] - w, s[0] + s[2] + w, s[1] + s[3] + w, 0); });
    c.strokeStyle = colour.line; c.lineWidth = 1.5 * S; c.setLineDash([5 * S, 6 * S]);
    streets.forEach(function (s) { var a = at(s[0] + s[2] * .2, s[1] + s[3] * .2), b = at(s[0] + s[2] * .8, s[1] + s[3] * .8); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); });
    blocks.forEach(function (b) {
      box(c, b.x + w + .02, b.y + w + .02, b.x + 1 - w - .02, b.y + 1 - w - .02, 0, 3, [colour.lawn, colour.kerb, colour.kerb]);
      plan(b.x, b.y).boxes.forEach(function (k) { var d = k[4] / 160; flat(c, colour.shade, b.x + k[2], b.y + k[1], b.x + k[2] + d, b.y + k[3], 3); });
    });
    var keep = [ox, oy], up = 84 * S;
    blocks.forEach(function (b) {
      var q = at(b.x, b.y); b.sx = q[0] - A; b.sy = q[1] - up;
      b.sheet = sheet(A * 2, B * 2 + up + 4);
      ox = A - (b.x - b.y) * A; oy = up - (b.x + b.y) * B - 3 * S; drawBlock(b.sheet.c, b.x, b.y); ox = keep[0]; oy = keep[1];
    });
  }

  /* ---------- The fleet ---------- */

  // A robot: on = the stop it is on, to = the stop it drives to (null when it stands still),
  // t = how far it is between the two (0 to 1), goal = where it has to go, path = the stops on its way,
  // rest = milliseconds before it moves again, load = it has a package, asked = a visitor sent it.
  // held[stop] = the robot that holds this stop.

  function isFree(stop) { return held[stop] === undefined; }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  // Shortest path from one stop to another (breadth-first search): look at all the stops
  // one street away, then two streets away, and so on, until the goal is found.
  // Stops held by other robots are closed, except with throughRobots.
  function route(start, goal, robotId, throughRobots) {
    var cameFrom = {}, queue = [start]; cameFrom[start] = -1;
    while (queue.length) {
      var stop = queue.shift();
      if (stop === goal) {   // walk back to the start to get the path
        var path = [];
        while (stop !== start) { path.unshift(stop); stop = cameFrom[stop]; }
        return path;
      }
      links[stop].forEach(function (next) {
        var seen = next in cameFrom, closed = !throughRobots && !isFree(next) && held[next] !== robotId;
        if (seen || closed) return;
        cameFrom[next] = stop; queue.push(next);
      });
    }
    return null;   // no way to get there
  }

  function say(words) { text.textContent = words; }

  // A visitor asks for a delivery: the nearest robot without one takes it.
  function send(goal) {
    var nearest = null, shortest = Infinity;
    bots.forEach(function (robot, id) {
      if (robot.asked) return;
      var path = route(robot.on, goal, id, true);
      if (path && path.length < shortest) { shortest = path.length; nearest = robot; }
    });
    if (!nearest) { say('All the robots are busy. Try again in a moment.'); return; }
    if (shortest === 0) { say('A robot is already there. Choose another stop.'); return; }
    say('The nearest robot is on its way: ' + shortest + (shortest === 1 ? ' stop' : ' stops') + ' to go.');
    nearest.goal = goal; nearest.asked = true; nearest.load = true; nearest.path = []; nearest.rest = 0;
  }

  // Moves one robot forward by a few milliseconds.
  function step(robot, id, ms) {
    if (robot.to !== null) {   // on the way to the next stop
      robot.t += ms / 760;
      if (robot.t < 1) return;
      arrive(robot, id);
    }
    if (robot.rest > 0) { robot.rest -= ms; return; }

    if (robot.giveWay) {   // a visitor's delivery needs this stop
      robot.giveWay = false;
      var exits = links[robot.on].filter(isFree);
      if (exits.length) { leave(robot, id, pick(exits)); return; }
    }
    if (robot.goal === null) {   // nothing to do: choose a new goal
      var goal = Math.floor(Math.random() * links.length);
      if (goal === robot.on || bots.some(function (other) { return other.goal === goal || other.on === goal; })) return;
      robot.goal = goal; robot.load = true;
    }
    robot.path = route(robot.on, robot.goal, id, false) || [];   // again at every stop, because the others have moved
    var next = robot.path[0];
    if (next === undefined) next = stepAside(robot, id);
    if (next !== undefined) leave(robot, id, next);
  }

  // Leaves a stop: hold the next one first, so no other robot can take it.
  function leave(robot, id, next) {
    held[next] = id; robot.to = next;
    var from = stops[robot.on], to = stops[next];
    if (to.x !== from.x) robot.dir = to.x > from.x ? 'x' : '-x';
    else robot.dir = to.y > from.y ? 'y' : '-y';
  }

  // Reaches the next stop: only now can another robot use the old one.
  function arrive(robot, id) {
    if (held[robot.on] === id) delete held[robot.on];
    robot.on = robot.to; robot.to = null; robot.t = 0;
    if (robot.on !== robot.goal) return;
    if (robot.asked) { say('Delivered. Choose another stop.'); pops.push({ s: stops[robot.on], t: 0 }); }
    robot.goal = null; robot.path = []; robot.rest = 900; robot.load = false; robot.asked = false;
  }

  // No free way: returns a free stop next to the robot, or nothing if it is better to wait.
  function stepAside(robot, id) {
    if (robot.asked) {   // ask the robot in front to give way
      var path = route(robot.on, robot.goal, id, true), front = path && bots[held[path[0]]];
      if (front && !front.asked && front.to === null) { front.giveWay = true; front.rest = 0; }
    }
    var exits = links[robot.on].filter(isFree);
    if (!exits.length || Math.random() < .5) { robot.rest = 250; return; }
    return pick(exits);
  }

  function where(b) {
    var a = stops[b.on]; if (b.to === null) return a;
    var z = stops[b.to], k = b.t; return { x: a.x + (z.x - a.x) * k, y: a.y + (z.y - a.y) * k };
  }

  function drawBot(b) {
    var p = where(b), along = b.dir.slice(-1) === 'x', l = .21, w = .14;
    var x0 = p.x - (along ? l : w), x1 = p.x + (along ? l : w), y0 = p.y - (along ? w : l), y1 = p.y + (along ? w : l);
    var k = colour.yellow, dark = '#101a3c';
    flat(g, colour.shade, x0 + .06, y0, x1 + .1, y1, 0);
    box(g, x0 + .03, y0 + .03, x1 - .01, y1 - .01, 0, 8, [dark, dark, '#0a1130']);
    box(g, x0, y0, x1, y1, 5, 24, k);
    if (b.dir === 'x') face(sideR, x1, y0, y1); if (b.dir === 'y') face(sideL, y1, x0, x1);
    if (b.load) box(g, p.x - .09, p.y - .09, p.x + .09, p.y + .09, 24, 37, colour.parcel);
    function face(side, edge, a, z) {
      side(g, dark, edge, a + .03, z - .03, 10, 20);
      side(g, '#fff', edge, a + .075, a + .11, 13, 17); side(g, '#fff', edge, z - .11, z - .075, 13, 17);
    }
  }

  function ring(s, r, fill, line) {
    var q = at(s.x, s.y); g.beginPath(); g.ellipse(q[0], q[1], r * S, r * S / 2, 0, 0, 7); g.fillStyle = fill; g.fill();
    if (line) { g.strokeStyle = line; g.lineWidth = 2.5 * S; g.stroke(); }
  }
  function pin(s, lift, fill) {
    var q = at(s.x, s.y, 34 + lift), r = 13 * S, end = at(s.x, s.y, lift);
    g.fillStyle = fill; g.beginPath(); g.moveTo(end[0], end[1]); g.lineTo(q[0] - r * .9, q[1] + r * .5); g.arc(q[0], q[1], r, Math.PI * .85, Math.PI * .15); g.closePath(); g.fill();
    g.fillStyle = '#101a3c'; g.beginPath(); g.arc(q[0], q[1], r * .42, 0, 7); g.fill();
  }

  var clock = 0;
  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(ground.image, 0, 0, ground.w, ground.h);
    g.lineCap = 'round'; g.lineJoin = 'round';
    bots.forEach(function (b) {   // the way each robot plans to take
      if (b.goal === null) return;
      var p = where(b), way = [at(p.x, p.y)];
      (b.to !== null && b.path[0] !== b.to ? [b.to] : []).concat(b.path).forEach(function (n) { way.push(at(stops[n].x, stops[n].y)); });
      g.strokeStyle = b.asked ? '#ffc629' : colour.stop; g.globalAlpha = b.asked ? 1 : .5; g.lineWidth = (b.asked ? 6 : 3) * S;
      g.beginPath(); way.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.stroke(); g.globalAlpha = 1;
    });
    stops.forEach(function (s, n) { if (n === over) ring(s, 15, 'rgba(255,198,41,.35)', '#ffc629'); else ring(s, 8, colour.stop); });
    bots.forEach(function (b) { if (b.goal !== null) ring(stops[b.goal], 11, b.asked ? '#ffc629' : colour.stop, b.asked ? '#101a3c' : null); });

    var order = bots.map(function (b) { var p = where(b); return { b: b, deep: p.x + p.y }; }).sort(function (a, b) { return a.deep - b.deep; }), k = 0;
    blocks.forEach(function (o) {
      while (k < order.length && order[k].deep < o.deep) drawBot(order[k++].b);
      g.drawImage(o.sheet.image, o.sx, o.sy, o.sheet.w, o.sheet.h);
    });
    while (k < order.length) drawBot(order[k++].b);
    pops.forEach(function (p) {   // a delivery just arrived
      g.globalAlpha = 1 - p.t; ring(p.s, 14 + p.t * 60, 'transparent', '#ffc629'); g.globalAlpha = 1;
    });
    bots.forEach(function (b) { if (b.asked) pin(stops[b.goal], 4 + Math.sin(clock / 260) * 3, '#ffc629'); });
    if (over >= 0 && document.activeElement === cv) pin(stops[over], 4, '#fff');   // chosen with the keyboard
  }

  var last = 0, running = false, seen = false, paused = false;
  function frame(now) {
    if (!running) return;
    var dt = Math.min(now - last, 50); last = now; clock += dt;
    pops = pops.filter(function (p) { p.t += dt / 900; return p.t < 1; });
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
      pops = [];
      draw();
    } else if (paused) pause.click();
  }

  /* ---------- What visitors can do ---------- */

  function nearest(e) {
    var r = cv.getBoundingClientRect(), best = -1, d = A * .8;
    stops.forEach(function (s, n) { var a = at(s.x, s.y), q = Math.hypot(a[0] - e.clientX + r.left, (a[1] - e.clientY + r.top) * 1.6); if (q < d) { d = q; best = n; } });
    return best;
  }
  function hover(stop) { if (stop !== over) { over = stop; cv.style.cursor = stop < 0 ? '' : 'pointer'; if (!running) draw(); } }
  cv.addEventListener('click', function (e) { var n = nearest(e); if (n >= 0) order(n); });
  cv.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') hover(nearest(e)); });
  cv.addEventListener('pointerleave', function () { hover(-1); });

  // Keyboard: left and right go from stop to stop, up and down go to the next row, Enter sends a robot
  function row(stop) { return stops[stop].x + stops[stop].y; }
  function column(stop) { return stops[stop].x - stops[stop].y; }
  function inOrder() {   // from left to right and from top to bottom, like text
    return stops.map(function (_, stop) { return stop; }).sort(function (a, b) { return row(a) - row(b) || column(a) - column(b); });
  }
  function move(key) {
    var all = inOrder();
    if (over < 0) return all[0];
    if (key === 'ArrowRight' || key === 'ArrowLeft') return all[all.indexOf(over) + (key === 'ArrowRight' ? 1 : -1)];
    var next = row(over) + (key === 'ArrowDown' ? 1 : -1);
    return all.filter(function (stop) { return row(stop) === next; }).sort(function (a, b) {
      return Math.abs(column(a) - column(over)) - Math.abs(column(b) - column(over));
    })[0];
  }
  cv.tabIndex = 0;
  cv.setAttribute('role', 'application');
  cv.setAttribute('aria-label', 'Town with a fleet of delivery robots. Choose a stop with the arrow keys, then press Enter to send a robot.');
  cv.addEventListener('mousedown', function (e) { e.preventDefault(); });   // a click doesn't take the arrow keys away from the page
  var hint = text.textContent;
  cv.addEventListener('focus', function () { say('Choose a stop with the arrow keys, then press Enter.'); });
  cv.addEventListener('blur', function () {
    hover(-1);
    if (/press Enter/i.test(text.textContent)) say(hint);
  });
  cv.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (/^Arrow/.test(e.key)) {
      e.preventDefault();
      var stop = move(e.key);
      if (stop === undefined) return;   // the edge of the town
      hover(stop); say('Stop ' + (inOrder().indexOf(stop) + 1) + ' of ' + stops.length + '. Press Enter to send a robot.');
    } else if ((e.key === 'Enter' || e.key === ' ') && over >= 0) { e.preventDefault(); order(over); }
  });

  function anyStop() {
    return pick(links.map(function (_, stop) { return stop; }).filter(isFree));
  }
  document.querySelector('.send').addEventListener('click', function () { order(anyStop()); });
  pause.hidden = still;
  pause.addEventListener('click', function () {
    paused = !paused; pause.textContent = paused ? 'Play' : 'Pause'; drive();
  });

  var size = cv.clientWidth + 'x' + cv.clientHeight;
  addEventListener('resize', function () {
    var now = cv.clientWidth + 'x' + cv.clientHeight; if (now === size) return;
    var waiting = bots.some(function (b) { return b.asked; });
    size = now; over = -1; build();
    if (waiting) send(anyStop());   // the town is new, so the delivery starts again
    draw();
  });
  function repaint() { paint(); render(); draw(); }
  new MutationObserver(repaint).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', repaint);

  paint(); build(); draw();
  // Runs only while the town is on screen.
  new IntersectionObserver(function (list) { seen = list[list.length - 1].isIntersecting; drive(); }).observe(cv);
})();

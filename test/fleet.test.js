// Runs the real fleet.js without a browser, for ten simulated minutes on each screen size.
// Start it with: node --test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const STEP = 20;                  // milliseconds of simulated time per step
const TEN_MINUTES = 600000;
const NEW_DELIVERY = 3000;        // ask for a delivery every 3 seconds
const LONGEST_WAIT = 120000;      // a delivery has to arrive within 2 minutes

// The same "random" numbers on every run, so a failed test can be repeated
function repeatable(seed) {
  return function () {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

// A page with only what fleet.js needs. The drawing goes nowhere.
function startTown(width, height, textNextToTown, random) {
  const pen = new Proxy({}, { get: () => () => {}, set: () => true });
  const element = {
    clientWidth: width, clientHeight: height, style: {},
    getContext: () => pen,
    addEventListener() {},
    setAttribute() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, right: width * 0.45 })
  };
  const page = {
    document: { querySelector: () => element, documentElement: {}, createElement: () => ({ getContext: () => pen }) },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    getComputedStyle: () => ({ position: textNextToTown ? 'absolute' : 'static', getPropertyValue: () => '#000' }),
    MutationObserver: class { observe() {} },
    IntersectionObserver: class { observe() {} },
    addEventListener() {},
    requestAnimationFrame() {},
    devicePixelRatio: 1,
    Math: Object.create(Math, { random: { value: random } })
  };
  // fleet.js keeps its robots private, so the test asks for them just before the end of the file
  const code = fs.readFileSync(path.join(__dirname, '..', 'fleet.js'), 'utf8');
  const end = code.lastIndexOf('})();');
  const open = code.slice(0, end) + 'town.robots = bots; town.streets = links; town.send = send; town.run = skip;\n' + code.slice(end);
  const town = {};
  new Function('town', ...Object.keys(page), open)(town, ...Object.values(page));
  return town;
}

const screens = [
  { name: 'phone', width: 390, height: 420 },
  { name: 'phone held sideways', width: 844, height: 390, textNextToTown: true },
  { name: 'tablet', width: 768, height: 420 },
  { name: 'laptop', width: 1366, height: 768, textNextToTown: true },
  { name: 'big screen', width: 1920, height: 920, textNextToTown: true }
];

for (const screen of screens) {
  test(screen.name + ': robots never meet, stay on the streets and deliver', () => {
    const random = repeatable(2026);
    const town = startTown(screen.width, screen.height, screen.textNextToTown, random);
    const waiting = new Map();
    let delivered = 0;

    for (let time = 0; time < TEN_MINUTES; time += STEP) {
      if (time % NEW_DELIVERY === 0) town.send(Math.floor(random() * town.streets.length));
      const busy = town.robots.map((robot) => robot.asked);
      town.run(STEP);

      const used = [];
      town.robots.forEach((robot, i) => {
        used.push(robot.on);
        if (robot.to !== null) {
          used.push(robot.to);
          assert.ok(town.streets[robot.on].includes(robot.to), 'robot ' + i + ' left the streets');
        }
        if (robot.asked) {
          waiting.set(i, (waiting.get(i) || 0) + STEP);
          assert.ok(waiting.get(i) < LONGEST_WAIT, 'robot ' + i + ' never arrives');
        } else {
          if (busy[i]) delivered++;
          waiting.delete(i);
        }
      });
      assert.strictEqual(new Set(used).size, used.length, 'two robots use the same stop after ' + time / 1000 + ' s');
    }
    assert.ok(town.robots.length >= 3, 'the town has at least three robots');
    assert.ok(delivered > 100, 'only ' + delivered + ' deliveries arrived');
  });
}

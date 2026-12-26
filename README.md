# Portfolio of Ramez Saafi

My personal website: who I am, my projects and how to contact me.

![Home page: a small town with yellow delivery robots](img/share.png)

The first screen has a small town with a fleet of robots. Choose a stop, and the nearest robot delivers a package there. It works with a mouse, a touch screen or a keyboard (arrow keys, then Enter).

## How the robots avoid each other

- **One robot per stop:** a robot holds the stop it is on and the next one on its way. Other robots can't enter a stop that is held, so two robots never meet. See `leave` and `arrive`.
- **Route:** each robot takes the shortest free path, and looks for it again at every stop, because the other robots have moved. See `route`, a breadth-first search.
- **Blocked:** if there is no free path, the robot waits or steps aside, then tries again. See `stepAside`.
- **Your delivery comes first:** a robot that stands in its way moves to another stop. See `stepAside` and `step`.

These functions are in `fleet.js`.

This is a small demo for the site. It has no code from the companies I worked with.

## Built with

HTML, CSS and JavaScript, with no framework and no build step.

| File | Content |
|---|---|
| `index.html` | Home page |
| `twinswheel.html` | Case study of my internship at TwinswHeel |
| `cargopilot.html` | How CargoPilot works |
| `rusty-detect.html` | How my tool rusty-detect works |
| `404.html` | Shown when an address doesn't exist |
| `fleet.js` | The town and the robots: drawing, routes, and one robot at a time per stop |
| `site.js` | Menu, project screens, skills by project, the rusty-detect race and the copy button |
| `theme.js` | Light and dark mode |
| `test/fleet.test.js` | Checks the rules of the robots |

The fonts are Gabarito and Figtree, loaded from [Bunny Fonts](https://fonts.bunny.net).

## Run it

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Test the robots

With Node.js 20 or newer:

```
node --test
```

It runs the robots for ten simulated minutes on five screen sizes. It fails if two robots use the same stop, if a robot leaves the streets, or if a delivery takes more than two minutes.

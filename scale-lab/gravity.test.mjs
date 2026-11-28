import assert from 'node:assert/strict';
import test from 'node:test';
import { Gravity } from './dist/gravity.js';

const separate = ({ bodies: [a, b] }) => Math.hypot(b.x - a.x, b.y - a.y);
const run = (simulation, frames) => {
  for (let i = 0; i < frames; i++) simulation.advance(1 / 60);
};

test('default planet completes a stable, approximately circular orbit', () => {
  const simulation = new Gravity();
  const initialDistance = separate(simulation);
  const period = 2 * Math.PI * initialDistance / simulation.bodies[1].speed;
  let farthest = 0;
  for (let frame = 0; frame < Math.ceil(period * 60 / 1.5); frame++) {
    run(simulation, 1);
    farthest = Math.max(farthest, Math.abs(separate(simulation) - initialDistance));
  }
  assert.ok(farthest < initialDistance * 0.02, 'default orbit drifted by more than 2%');
  assert.ok(simulation.bodies[1].x > initialDistance * 0.95, 'planet did not complete its orbit');
});

test('an added body with edited mass and starting velocity changes the trajectory', () => {
  const control = new Gravity();
  const edited = new Gravity();
  const index = edited.add();
  control.add();
  const body = edited.bodies[index];
  body.mass = .65;
  body.speed = -1.2;
  edited.restart();
  assert.ok(Math.abs(Math.hypot(body.vx, body.vy) - 1.2) < 1e-8);
  run(control, 120);
  run(edited, 120);
  const baseline = control.bodies[index];
  assert.ok(Math.hypot(body.x - baseline.x, body.y - baseline.y) > 1);
  assert.ok(edited.bodies.every(({x,y}) => Number.isFinite(x) && Number.isFinite(y)));
});

test('reset restores the original pair, positions, velocities, and clock', () => {
  const simulation = new Gravity();
  simulation.add();
  simulation.bodies[1].speed = 0;
  simulation.restart();
  run(simulation, 250);
  simulation.reset();
  assert.deepEqual(simulation, new Gravity());
});

test('contact merges bodies and conserves mass and momentum', () => {
  const simulation = new Gravity({ collisions: true });
  const [star, planet] = simulation.bodies;
  planet.x = 0.20;
  planet.vx = -1;
  const mass = star.mass + planet.mass;
  const momentum = star.mass * star.vx + planet.mass * planet.vx;
  simulation.advance(1 / 60);
  assert.equal(simulation.bodies.length, 1);
  assert.equal(simulation.merges, 1);
  assert.equal(star.mass, mass);
  assert.ok(Math.abs(star.mass * star.vx - momentum) < 1e-12);
});

test('galaxy tracers can be bound or unbound and exert no gravity on the core', () => {
  const simulation = new Gravity({ tracers: true });
  const [core, slow] = simulation.bodies;
  const fast = simulation.launch({
    name: 'Fast tracer', color: 0xffffff, mass: 1, x: -1.5, y: 0, vx: -2.5, vy: 0,
  });
  assert.ok(simulation.orbitalEnergy(slow) < 0);
  assert.ok(simulation.orbitalEnergy(fast) > 0);
  run(simulation, 100);
  assert.equal(Math.hypot(core.x, core.y, core.vx, core.vy), 0);
  assert.ok(Math.hypot(fast.x, fast.y) > 5);
});

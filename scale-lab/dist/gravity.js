const PLANET_MASS = 0.01;
const INITIAL_RADIUS = 1.55;
const SOFTENING = 0.055;
const STEP = 1 / 180;

export class Gravity {
  constructor({ tracers = false, collisions = false } = {}) {
    this.tracers = tracers;
    this.collisions = collisions;
    this.reset();
  }

  reset() {
    this.bodies = [
      { name: 'Star', color: 0xffcf7a, mass: 1, radius: 0, speed: 0, angle: 0 },
      { name: 'Planet', color: 0x8dedbf, mass: PLANET_MASS, radius: INITIAL_RADIUS,
        speed: Math.sqrt((1 + PLANET_MASS) / INITIAL_RADIUS), angle: 0 },
    ];
    this.merges = 0;
    this.restart();
  }

  restart() {
    this.elapsed = 0;
    this.accumulator = 0;
    for (const body of this.bodies) {
      const cos = Math.cos(body.angle);
      const sin = Math.sin(body.angle);
      body.x = body.radius * cos;
      body.y = body.radius * sin;
      body.vx = -body.speed * sin;
      body.vy = body.speed * cos;
    }
  }

  add() {
    if (this.bodies.length >= 6) return -1;
    const number = this.bodies.length - 1;
    const radius = 1.85 + number * 0.26;
    const colors = [0x8bc9fc, 0xf1a8d9, 0xf9ab7d, 0xd8befc];
    this.bodies.push({ name: 'Body ' + number, color: colors[number - 1], mass: 0.05,
      radius, speed: Math.sqrt(this.bodies[0].mass / radius), angle: number * 1.85 });
    this.restart();
    return this.bodies.length - 1;
  }

  launch({ name, color, mass, x, y, vx, vy }) {
    const body = { name, color, mass, x, y, vx, vy };
    this.bodies.push(body);
    return body;
  }

  bodyRadius(body) {
    return body === this.bodies[0] ? .27 * Math.cbrt(body.mass) : .055 + .27 * Math.cbrt(body.mass);
  }

  mergeTouches() {
    for (let i = 0; i < this.bodies.length; i++) {
      const a = this.bodies[i];
      for (let j = i + 1; j < this.bodies.length;) {
        const b = this.bodies[j];
        if (Math.hypot(a.x - b.x, a.y - b.y) > this.bodyRadius(a) + this.bodyRadius(b)) {
          j++;
          continue;
        }
        const total = a.mass + b.mass;
        for (const axis of ['x', 'y', 'vx', 'vy']) a[axis] = (a[axis] * a.mass + b[axis] * b.mass) / total;
        a.mass = total;
        this.bodies.splice(j, 1);
        this.merges++;
      }
    }
  }

  orbitalEnergy(body) {
    const star = this.bodies[0];
    const softening = this.tracers ? .32 : SOFTENING;
    const r = Math.hypot(body.x - star.x, body.y - star.y, softening);
    const speed = Math.hypot(body.vx - star.vx, body.vy - star.vy);
    return speed ** 2 / 2 - (star.mass + (this.tracers ? 0 : body.mass)) / r;
  }

  advance(seconds) {
    this.accumulator += Math.min(seconds, 0.05) * 1.5;
    while (this.accumulator >= STEP) {
      this.integrate();
      this.accumulator -= STEP;
      this.elapsed += STEP;
    }
  }

  accelerations() {
    const result = this.bodies.map(() => ({ x: 0, y: 0 }));
    const softening = this.tracers ? .32 : SOFTENING;
    for (let i = 0; i < this.bodies.length; i++) {
      if (this.tracers && i > 0) break;
      for (let j = i + 1; j < this.bodies.length; j++) {
        const a = this.bodies[i];
        const b = this.bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const inverseCube = (dx * dx + dy * dy + softening * softening) ** -1.5;
        if (!this.tracers) {
          result[i].x += dx * inverseCube * b.mass;
          result[i].y += dy * inverseCube * b.mass;
        }
        result[j].x -= dx * inverseCube * a.mass;
        result[j].y -= dy * inverseCube * a.mass;
      }
    }
    return result;
  }

  integrate() {
    const before = this.accelerations();
    this.bodies.forEach((body, i) => {
      body.vx += before[i].x * STEP / 2;
      body.vy += before[i].y * STEP / 2;
      body.x += body.vx * STEP;
      body.y += body.vy * STEP;
    });
    const after = this.accelerations();
    this.bodies.forEach((body, i) => {
      body.vx += after[i].x * STEP / 2;
      body.vy += after[i].y * STEP / 2;
    });
    if (this.collisions) this.mergeTouches();
  }
}

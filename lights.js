// Each light has its own short-lived charge. Only a click (including a keyboard
// or touch activation) latches it on. Scrolling over a photo never latches it.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function bindLight(button, paint, onChange) {
  let pinned = false, power = 0, target = 0, breeze = 0;
  let lastMove = -Infinity, lastFrame = 0, frame = 0, visible = true;
  let switchedOffAt = null, flash = 0;
  const phase = Math.random() * 20;

  function schedule() {
    if (visible && !frame) frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    frame = 0;
    const dt = Math.min(.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const idle = now - lastMove;
    if (pinned) target = 1;
    else if (idle < 360) target = Math.min(1, target + dt * .5);
    else if (idle > 720) target = Math.max(0, target - dt * .55);

    const still = reducedMotion.matches;
    if (still) power = pinned || idle < 1250 ? 1 : 0;
    else power += (target - power) * (1 - Math.exp(-dt * (pinned ? 4 : 9)));
    if (power < .005 && !target) power = 0;
    breeze *= Math.exp(-dt * 5);
    const state = pinned ? 'on' : power > 0 ? 'preview' : 'off';
    if (button.dataset.light !== state) {
      button.dataset.light = state;
      onChange?.();
    }
    flash *= Math.exp(-dt * 4);
    const fading = paint(power, still ? 0 : now / 1000 + phase, still ? 0 : breeze, still ? 0 : flash);
    if (still) {
      if (!pinned && power) schedule();
    } else if (power || target || fading) schedule();
  }

  button.setAttribute('aria-pressed', 'false');
  button.dataset.light = 'off';
  button.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || event.buttons) return;
    if (switchedOffAt) {
      if (Math.hypot(event.clientX - switchedOffAt.x, event.clientY - switchedOffAt.y) < 22) return;
      switchedOffAt = null;
    }
    lastMove = performance.now();
    target = Math.max(.16, target);
    breeze = Math.max(-1, Math.min(1, breeze + event.movementX * .012));
    schedule();
  });
  button.addEventListener('pointerleave', () => { switchedOffAt = null; });
  button.addEventListener('click', event => {
    pinned = !pinned;
    button.setAttribute('aria-pressed', String(pinned));
    lastMove = -Infinity;
    target = pinned ? 1 : 0;
    flash = pinned ? 1 : 0;
    switchedOffAt = !pinned && event.detail ? {x: event.clientX, y: event.clientY} : null;
    schedule();
  });

  // Pause latched lights outside the viewport. A temporary glow expires there.
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!pinned) {
        power = target = 0;
        lastMove = -Infinity;
      }
    } else schedule();
  });
  observer.observe(button);
  reducedMotion.addEventListener('change', schedule);
}

// The canvas is five flame heights across. Its origin stays on the wick while
// the moving air bends the tip. Light on the wax spreads wider than the flame.
function candlePainter(socket) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 400;
  canvas.setAttribute('aria-hidden', 'true');
  socket.append(canvas);
  const ctx = canvas.getContext('2d');
  ctx.translate(200, 200);

  function glow(colors) {
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [stop, color] of colors) gradient.addColorStop(stop, color);
    return gradient;
  }
  const halo = glow([[0, '#fff4bd'], [.12, '#ffc24dba'], [.35, '#ff962e60'], [1, '#ff720000']]);
  const reflection = glow([[0, '#fff9cb'], [.32, '#ffc458aa'], [1, '#f9790000']]);
  const fire = ctx.createLinearGradient(0, -80, 0, 5);
  fire.addColorStop(0, '#ff9d29');
  fire.addColorStop(.24, '#ffe381');
  fire.addColorStop(.66, '#fffdee');
  fire.addColorStop(.87, '#fff3b2');
  fire.addColorStop(1, '#91a5ff77');

  function pool(fill, x, y, width, height, opacity) {
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x, y);
    ctx.scale(width, height);
    ctx.fillStyle = fill;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  // A last wisp rises from a dying wick. Stop drawing once it disperses.
  let lastPower = 0, smokeAt = -Infinity;
  function smoke(age) {
    const lift = age * 64;
    const drift = Math.sin(age * 5) * 14;
    ctx.save();
    ctx.translate(0, -lift);
    ctx.scale(1, .3 + age);
    ctx.globalAlpha = .4 * (1 - age);
    ctx.strokeStyle = '#fff6e2';
    ctx.lineWidth = 2 + 5 * age;
    ctx.shadowColor = '#fef7ee';
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(drift, -38, -20 - drift, -46, 9 + drift, -94);
    ctx.stroke();
    ctx.restore();
    pool(halo, 0, 0, 10, 10, .8 * (1 - age));
  }

  return (power, t, breeze, flash) => {
    ctx.clearRect(-200, -200, 400, 400);
    if (!power && lastPower > 0 && lastPower < .02 && t) smokeAt = t;
    lastPower = power;
    if (!power) {
      const age = (t - smokeAt) / 1.15;
      if (age < 0 || age >= 1) return;
      smoke(age);
      return true;
    }
    smokeAt = -Infinity;
    const sway = 2.8 * Math.sin(t * 3.2) + 1.7 * Math.sin(t * 7.3) + .9 * Math.sin(t * 13);
    const shimmer = 1 + .034 * Math.sin(t * 9.5) + .02 * Math.sin(t * 15.1);
    const tip = sway + breeze * 13;
    const height = (.65 * power + .35 * Math.sqrt(power)) * shimmer + .24 * flash;
    const brightness = Math.min(1, power * shimmer + flash * .6);
    pool(halo, tip * .4, -28 * height, 142, 144, brightness * .84);
    pool(reflection, 0, 22, 126, 28, brightness * .76);
    pool(halo, 0, 45, 114, 110, brightness * .4);
    pool(halo, 0, -21 * height, 35, 67 * height, brightness);

    ctx.save();
    ctx.scale(.18 + .82 * height, height);
    ctx.globalAlpha = Math.min(1, power * 5);
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(-23, 3, -9 + tip * .4, -51, tip, -80);
    ctx.bezierCurveTo(tip + 2, -57, 25, -5, 0, 4);
    ctx.fillStyle = fire;
    ctx.shadowColor = '#ffae36';
    ctx.shadowBlur = 7;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.bezierCurveTo(-13, -7, -5, -31, tip * .64, -57);
    ctx.bezierCurveTo(2 + tip * .64, -41, 15, -9, 0, -5);
    ctx.fillStyle = '#fffff4';
    ctx.shadowColor = '#fff8c2';
    ctx.shadowBlur = 5;
    ctx.fill();
    ctx.restore();
    pool(reflection, 0, 0, 6, 8, Math.min(1, power * 3));
  };
}

// Both lamps share the controls but have their own light sources: a star on
// the rocket and a traveling glint along the study lamp's curved diffuser.
function lampPainter(button, rocket) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 640;
  canvas.setAttribute('aria-hidden', 'true');
  button.append(canvas);
  const ctx = canvas.getContext('2d');

  function glow(x, y, radius, color) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + '00');
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  const arc = new Path2D('M310 352 C227 367 174 294 207 197 S374 52 464 108');
  const stars = [[185,104], [398,146], [370,58], [149,248], [414,275], [216,170]];
  return (power, t) => {
    ctx.clearRect(0, 0, 640, 640);
    if (!power) return;
    ctx.save();
    ctx.globalAlpha = power;
    if (rocket) {
      glow(290, 76, 158, '#ffdc56eb');
      glow(290, 66, 75, '#fffde4');
      glow(299, 358, 125, '#ffec7999');
      glow(322, 431, 37, '#fffcdd');
      ctx.fillStyle = '#fffdf0';
      ctx.shadowColor = '#ffcb26';
      ctx.shadowBlur = 10;
      stars.forEach(([x, y], i) => {
        const size = 5 + 9 * (.5 + .5 * Math.sin(t * 3.4 + i * 5));
        ctx.save();
        ctx.translate(x, y + 6 * Math.sin(t * 2 + i));
        ctx.rotate(.22 * Math.sin(t + i));
        ctx.beginPath();
        ctx.moveTo(0, -size);
        for (let j = 0; j < 4; j++) {
          ctx.quadraticCurveTo(0, 0, size, 0);
          ctx.rotate(Math.PI / 2);
        }
        ctx.fill();
        ctx.restore();
      });
    } else {
      glow(246, 466, 155, '#46fcffb0');
      glow(315, 260, 205, '#67eeff8c');
      ctx.lineWidth = 19;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#78eeff';
      ctx.shadowColor = '#46dbff';
      ctx.shadowBlur = 32;
      ctx.stroke(arc);
      ctx.strokeStyle = '#ffffff';
      ctx.shadowColor = '#efffff';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 17;
      ctx.setLineDash([118, 510]);
      ctx.lineDashOffset = -t * 268;
      ctx.stroke(arc);
    }
    ctx.restore();
  };
}

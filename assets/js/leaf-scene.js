// The original LeafScene: individual fall speeds, 3D rotations, and sine-wave wind gusts.
const LEAF_COUNT = 20;
const FRAME_MS = 1000 / 60;
const LEAF_SIZE = 20;

function createLeafScene(viewport) {
  const world = document.createElement('div');
  world.className = 'leaf-scene';
  viewport.append(world);

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0;
  let height = 0;
  let frame = 0;
  let lastTime;
  let elapsedFrames = 0;
  let gust = { start: 0, duration: 0, strength: 0 };

  function resetLeaf(leaf, scatter = false) {
    leaf.x = width * (2 - Math.random() * 1.75);
    leaf.y = -10;
    leaf.z = Math.random() * 200;
    if (leaf.x > width) {
      leaf.x = width + 10;
      leaf.y = Math.random() * height / 2;
    }
    if (scatter) leaf.y = Math.random() * height;

    const axis = Math.random();
    leaf.axis = axis > .5 ? 'X' : axis > .25 ? 'Y' : 'Z';
    leaf.tilt = leaf.axis === 'Y' ? Math.random() * 180 + 90 : Math.random() * 360 - 180;
    leaf.rotationSpeed = Math.random() * (leaf.axis === 'Z' ? 3 : 10);
    leaf.fallSpeed = 1.5 + Math.random();
    leaf.drift = Math.random() * .8 - .4;
  }

  const leaves = Array.from({ length: LEAF_COUNT }, () => {
    const element = document.createElement('div');
    element.className = 'falling-leaf';
    world.append(element);
    return { element, angle: 0 };
  });

  function drawLeaf(leaf) {
    const rotation = `rotate${leaf.axis}(${leaf.angle}deg)`;
    const tilt = leaf.axis === 'X' ? '' : ` rotateX(${leaf.tilt}deg)`;
    leaf.element.style.transform = `translate3d(${leaf.x}px, ${leaf.y}px, ${leaf.z}px) ${rotation}${tilt}`;
  }

  function render(time) {
    // Keep the old 60 Hz speed and avoid a big jump when a background tab resumes.
    const step = lastTime === undefined ? 1 : Math.min((time - lastTime) / FRAME_MS, 2);
    lastTime = time;
    elapsedFrames += step;

    if (elapsedFrames >= gust.start + gust.duration) {
      const strength = Math.random() * 12;
      gust = {
        start: elapsedFrames,
        duration: Math.max(1, strength * 50 + Math.random() * 20 - 10),
        strength,
      };
    }

    const phase = (elapsedFrames - gust.start) / gust.duration;
    const wind = gust.strength / 2 * (1 - Math.cos(2 * Math.PI * phase));
    for (const leaf of leaves) {
      const heightFactor = Math.max(0, 1 - 2 * leaf.y / (3 * height));
      leaf.x -= (wind * heightFactor + leaf.drift) * step;
      leaf.y += leaf.fallSpeed * step;
      leaf.angle = (leaf.angle + leaf.rotationSpeed * step) % 360;
      if (leaf.x < -LEAF_SIZE || leaf.y > height + LEAF_SIZE) resetLeaf(leaf);
      drawLeaf(leaf);
    }
    frame = requestAnimationFrame(render);
  }

  function syncScene() {
    cancelAnimationFrame(frame);
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    if (reducedMotion.matches || !width || !height) return;

    lastTime = undefined;
    for (const leaf of leaves) {
      resetLeaf(leaf, true);
      drawLeaf(leaf);
    }
    frame = requestAnimationFrame(render);
  }

  const resize = new ResizeObserver(syncScene);
  resize.observe(viewport);
  reducedMotion.addEventListener('change', syncScene);
}

const viewport = document.querySelector('.hero-leaves');
if (viewport) {
  const intro = document.querySelector('.intro-dialog[open]');
  if (intro) intro.addEventListener('close', () => createLeafScene(viewport), { once: true });
  else createLeafScene(viewport);
}

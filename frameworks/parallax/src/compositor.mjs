export const WIDTH = 1280,
  HEIGHT = 720;
export const ROLES = ['background', 'midground', 'ground', 'foreground'];
export function defaults() {
  return {
    version: 1,
    name: 'Bosque de prueba',
    width: WIDTH,
    height: HEIGHT,
    floorY: 560,
    worldWidth: 5120,
    worldHeight: 2160,
    pixelated: false,
    layers: ROLES.map((role, i) => ({
      role,
      source: '',
      prompt: '',
      visible: true,
      scale: 1,
      x: 0,
      y: 0,
      speedX: [0.12, 0.35, 1, 1.2][i],
      speedY: [0.12, 0.35, 1, 1.2][i],
      repeatX: true,
      repeatY: false,
      opacity: 1,
      anchor: i < 2 ? 'bottom' : 'floor',
    })),
  };
}
const num = (x, d, min, max) =>
  typeof x === 'number' && Number.isFinite(x) ? Math.max(min, Math.min(max, x)) : d;
export function normalize(raw) {
  if (!raw || raw.version !== 1 || !Array.isArray(raw.layers))
    throw Error('Proyecto incompatible: se requiere version 1 y cuatro capas.');
  const d = defaults();
  d.name = String(raw.name || d.name).slice(0, 100);
  d.floorY = num(raw.floorY, d.floorY, 80, 720);
  d.worldWidth = num(raw.worldWidth, d.worldWidth, 1280, 25600);
  d.worldHeight = num(raw.worldHeight, d.worldHeight, 720, 25600);
  d.pixelated = !!raw.pixelated;
  d.layers = d.layers.map((l) => {
    const a = raw.layers.find((v) => v?.role === l.role) || {};
    return {
      ...l,
      source:
        typeof a.source === 'string' && /^(data:image\/(png|jpeg|webp);base64,)/.test(a.source)
          ? a.source
          : '',
      prompt: typeof a.prompt === 'string' ? a.prompt.slice(0, 4000) : '',
      visible: a.visible !== false,
      scale: num(a.scale, 1, 0.1, 4),
      x: num(a.x, 0, -2560, 2560),
      y: num(a.y, 0, -2160, 2160),
      speedX: num(a.speedX, l.speedX, -2, 2),
      speedY: num(a.speedY, l.speedY, -2, 2),
      opacity: num(a.opacity, 1, 0, 1),
      repeatX: a.repeatX !== false,
      repeatY: !!a.repeatY,
      anchor: ['top', 'bottom', 'floor'].includes(a.anchor) ? a.anchor : l.anchor,
    };
  });
  return d;
}
export function positions(origin, size, limit, repeat) {
  if (!Number.isFinite(size) || size <= 0) return [];
  if (!repeat) return [origin];
  const first = (((origin % size) + size) % size) - size,
    out = [];
  for (let x = first; x < limit; x += size) out.push(x);
  return out;
}
export function placement(layer, image, camera, project) {
  const scale = layer.scale;
  const w = image.width * scale,
    h = image.height * scale;
  const anchor = layer.anchor === 'top' ? 0 : layer.anchor === 'floor' ? project.floorY : HEIGHT;
  const y =
    anchor +
    (layer.anchor === 'bottom'
      ? -h
      : layer.anchor === 'floor' && layer.role === 'foreground'
        ? -h
        : 0) +
    layer.y -
    camera.y * layer.speedY;
  return {
    w,
    h,
    xs: positions(layer.x - camera.x * layer.speedX, w, WIDTH, layer.repeatX),
    ys: positions(y, h, HEIGHT, layer.repeatY),
  };
}
export function drawLayer(ctx, layer, image, camera, project) {
  if (!layer.visible || !image) return;
  const { w, h, xs, ys } = placement(layer, image, camera, project);
  ctx.save();
  ctx.globalAlpha = layer.opacity;
  for (const y of ys) for (const x of xs) ctx.drawImage(image, x, y, w, h);
  ctx.restore();
}
export function chroma(data, key, tolerance = 80) {
  const rgb = key.match(/^#([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
  if (!rgb) throw Error('Color inválido');
  const [r, g, b] = rgb.slice(1).map((v) => parseInt(v, 16));
  for (let i = 0; i < data.length; i += 4) {
    const distance = Math.hypot(data[i] - r, data[i + 1] - g, data[i + 2] - b);
    if (distance <= tolerance) data[i + 3] = 0;
  }
  return data;
}

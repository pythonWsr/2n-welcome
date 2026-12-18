import * as T from 'three';
import { loadModelScene } from './petal-loader.js';
import { applyRegionalFog } from './regional-fog.js';
import { worldHeight, desertSurface } from './world-surface.js';
import { oceanSurface } from './ocean-production.js';
import { jungleSurface } from './jungle-production.js';
import { hellSurface } from './hell-production.js';
import { catalogPlacements } from './biome-petal-catalog-data.js';

const zones = {
  garden: { surface: worldHeight, regionalFog: false },
  desert: { surface: desertSurface, regionalFog: false },
  ocean: { surface: oceanSurface, regionalFog: true },
  jungle: { surface: jungleSurface, regionalFog: true },
  hel: { surface: hellSurface, regionalFog: true },
};

function axisVector(axis) {
  return new T.Vector3().setComponent('XYZ'.indexOf(axis[1]), axis[0] === '-' ? -1 : 1);
}

export function placeCatalogPetal(source, { slug, axes, region, x, z, width, tilt = 0 }) {
  const { surface, regionalFog } = zones[region];
  const root = new T.Group();
  // Use the whole authored scene, including child nodes and each primitive's
  // material. Several petals have separate beads, rings, or glass shells.
  const model = source.clone(true);
  root.name = `catalog-${slug}`;
  root.add(model);
  const front = axisVector(axes[0]);
  const up = axisVector(axes[1]);
  const right = new T.Vector3().crossVectors(up, front);
  const face = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right, up, front)).invert();
  const displayTilt = new T.Quaternion().setFromEuler(new T.Euler(-0.84 + tilt, -Math.PI / 2 + z * 0.008 + tilt * 0.7, tilt * 0.6, 'YXZ'));
  model.quaternion.premultiply(displayTilt.multiply(face));
  const bounds = new T.Box3().setFromObject(model, true);
  const dimensions = bounds.getSize(new T.Vector3());
  const size = Math.max(dimensions.x, dimensions.y, dimensions.z);
  if (!Number.isFinite(size) || size <= 0) throw new Error(`Invalid catalog petal: ${slug}`);
  const scale = width / size;
  model.position.copy(bounds.getCenter(new T.Vector3())).negate();
  root.scale.setScalar(scale);
  const halfX = dimensions.x * scale / 2;
  const halfZ = dimensions.z * scale / 2;
  const terrain = Math.max(surface(x, z), surface(x - halfX, z), surface(x + halfX, z),
    surface(x, z - halfZ), surface(x, z + halfZ));
  root.position.set(x, terrain + dimensions.y * scale / 2 - 0.08, z);
  return regionalFog ? applyRegionalFog(root) : root;
}

export function createBiomePetalCatalog(scene) {
  const layer = new T.Group();
  layer.name = 'biome-petal-catalog';
  layer.visible = false;
  scene.add(layer);
  const placements = catalogPlacements();
  const loaded = new Map();
  const pending = new Set();
  const failedUntil = new Map();
  let lastX = Infinity;
  let active = false;

  function update(camera, prefetch, visible) {
    const wasActive = active;
    active = prefetch;
    layer.visible = visible;
    if (!prefetch) return;
    const x = camera.position.x;
    if (wasActive && Math.abs(lastX - x) < 5) return;
    lastX = x;
    for (const [placement, object] of loaded) object.visible = Math.abs(placement.x - x) < 340;
    schedule();
  }

  function schedule() {
    if (!active || pending.size >= 3) return;
    const now = performance.now();
    const inRange = ({ x }) => x >= lastX - 250 && x <= lastX + 320;
    const nearest = placements
      .filter(placement => inRange(placement) && !loaded.has(placement) && !pending.has(placement) &&
        (!failedUntil.has(placement) || failedUntil.get(placement) <= now))
      .sort((a, b) => Math.abs(a.x - lastX - 40) - Math.abs(b.x - lastX - 40));
    for (const placement of nearest.slice(0, 3 - pending.size)) {
      pending.add(placement);
      const base = import.meta.env?.BASE_URL || '/';
      void loadModelScene(`${base}assets/petal-catalog/${placement.slug}.glb`, 140)
        .then(source => {
          const object = placeCatalogPetal(source, placement);
          object.visible = Math.abs(placement.x - lastX) < 340;
          layer.add(object);
          loaded.set(placement, object);
          failedUntil.delete(placement);
        })
        .catch(error => {
          failedUntil.set(placement, performance.now() + 12000);
          console.warn(`Catalog petal unavailable: ${placement.slug}`, error);
        })
        .finally(() => {
          pending.delete(placement);
          schedule();
        });
    }
  }

  return { update, get loadedCount() { return loaded.size; } };
}

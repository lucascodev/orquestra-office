import { THREE } from "../kit.js";
import { batchKeyOf, instancedFrom } from "./static-batch.js";

// The piece never enters the scene: "refresh" copies where its parts are now to a few instanced meshes.
export function createMovingBatch(piece) {
  piece.updateMatrixWorld(true);
  const partsByKey = new Map();
  piece.traverse((node) => {
    if (!node.isMesh) return;
    const key = batchKeyOf(node);
    partsByKey.set(key, [...(partsByKey.get(key) ?? []), { mesh: node, matrix: node.matrixWorld }]);
  });
  const root = new THREE.Group();
  const batches = [...partsByKey.values()].map((parts) => {
    const instanced = instancedFrom(parts);
    instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // The bounds were measured where the parts stood at first.
    instanced.frustumCulled = false;
    root.add(instanced);
    return { instanced, parts };
  });

  function refresh() {
    piece.updateMatrixWorld(true);
    for (const { instanced, parts } of batches) {
      parts.forEach(({ mesh }, index) => instanced.setMatrixAt(index, mesh.matrixWorld));
      instanced.instanceMatrix.needsUpdate = true;
    }
  }

  return { root, refresh, dispose: () => batches.forEach(({ instanced }) => instanced.dispose()) };
}

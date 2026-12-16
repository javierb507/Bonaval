import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { USDZExporter } from 'three/examples/jsm/exporters/USDZExporter.js';

export function exportMonasteryToGLTF(
  rootObject: THREE.Object3D,
  binary: boolean,
  filenameBase: string,
  onStatus?: (msg: string) => void
): void {
  const exporter = new GLTFExporter();
  onStatus?.(`Generando archivo ${binary ? '.glb' : '.gltf'}...`);

  exporter.parse(
    rootObject,
    (result) => {
      let blob: Blob;
      let ext: string;

      if (result instanceof ArrayBuffer) {
        blob = new Blob([result], { type: 'model/gltf-binary' });
        ext = 'glb';
      } else {
        const json = JSON.stringify(result, null, 2);
        blob = new Blob([json], { type: 'application/json' });
        ext = 'gltf';
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${filenameBase}.${ext}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 2000);

      onStatus?.(`Descargado: ${filenameBase}.${ext}`);
    },
    (err) => {
      console.error('Error exportando GLTF/GLB:', err);
      onStatus?.('Error al exportar el modelo 3D.');
    },
    {
      binary,
      onlyVisible: true,
    }
  );
}

/**
 * Exports the visible monastery model to .USDZ (1:50 tabletop AR scale) for
 * Apple AR Quick Look (iOS / iPadOS) or VisionOS / macOS Quick Look.
 */
export async function exportMonasteryToUSDZ(
  rootObject: THREE.Object3D,
  filenameBase: string,
  onStatus?: (msg: string) => void
): Promise<void> {
  try {
    onStatus?.('Generando maqueta AR (.usdz)...');

    // Clone only visible meshes at tabletop scale (1:50 -> ~0.85m wide on a table)
    const arGroup = new THREE.Group();
    arGroup.name = 'Monasterio_Bonaval_AR';
    rootObject.updateWorldMatrix(true, true);

    rootObject.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      // Skip hidden ancestors
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (!cur.visible) return;
        cur = cur.parent;
      }
      const meshClone = new THREE.Mesh(obj.geometry, obj.material);
      meshClone.applyMatrix4(obj.matrixWorld);
      arGroup.add(meshClone);
    });
    arGroup.scale.setScalar(0.02);

    const exporter = new USDZExporter();
    const usdzBytes = await exporter.parseAsync(arGroup);
    const blob = new Blob([usdzBytes.slice().buffer], { type: 'model/vnd.usdz+zip' });
    const url = URL.createObjectURL(blob);

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const link = document.createElement('a');
    link.href = url;
    if (isIOS) {
      link.rel = 'ar';
      const img = document.createElement('img');
      link.appendChild(img);
    } else {
      link.download = `${filenameBase}.usdz`;
    }
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 4000);

    onStatus?.(
      isIOS
        ? 'Abriendo maqueta en Apple AR Quick Look...'
        : `Descargado para AR: ${filenameBase}.usdz`
    );
  } catch (err) {
    console.error('Error exportando USDZ:', err);
    onStatus?.('No se pudo generar el archivo .usdz en este navegador.');
  }
}

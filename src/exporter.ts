import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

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

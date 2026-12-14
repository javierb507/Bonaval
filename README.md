# Monasterio de Santa María de Bonaval — Modelo y Reconstrucción 3D

> *«Aliquid amplius invenies in silvis quam in libris; ligna et lapides docebunt te quod a magistris audire non possis.»*
>
> *(«Encontrarás algo más en los bosques que en los libros; los árboles y las piedras te enseñarán lo que no puedes oír de los maestros.»)*
>
> — **San Bernardo de Claraval** *(inspirador de la espiritualidad y la arquitectura austera del Císter, s. XII)*

Visor 3D interactivo realista del **Monasterio de Santa María de Bonaval** (Retiendas, Guadalajara), cenobio cisterciense del siglo XII–XIII situado en el valle del río Jarama. Construido con **Three.js**, **TypeScript** y **Vite**, permite alternar entre el **estado actual en ruinas consolidadas**, una **reconstrucción histórica cisterciense completa** y un **modo comparativo**, además de recorrer su interior a escala humana y exportar el modelo a `.glb` / `.gltf`.

![Vista aérea de la reconstrucción histórica del Monasterio de Bonaval](docs/screenshots/01-reconstruccion-aerea.png)

---

## Galería de vistas

### Estado actual (Ruinas consolidadas) vs. Reconstrucción histórica
El visor conserva la fábrica histórica real (cabecera triabsidal, sacristía abovedada, arcos torales, portada sur abocinada, rosetón, torre de caracol y restos de la nave meridional) y permite conmutar o superponer la reconstrucción completa.

| Estado actual (Ruinas consolidadas) | Portada Sur abocinada, Rosetón y Torre de Caracol |
| :---: | :---: |
| ![Ruinas actuales del Monasterio de Bonaval](docs/screenshots/02-ruinas-actuales.png) | ![Portada Sur y Rosetón de Bonaval](docs/screenshots/03-portada-sur-roseton.png) |

### Tour interior 360° e iluminación monumental nocturna
Recorrido guiado a altura de ojos (`1,8 m`) con círculos interactivos en el pavimento, movimiento libre con teclado (`WASD` / flechas), mirada 360° y simulación horaria desde el amanecer hasta la iluminación monumental nocturna.

| Tour interior (Nave Central, Coro y Bóvedas) | Iluminación monumental nocturna (21:00) |
| :---: | :---: |
| ![Tour interior del Monasterio de Bonaval](docs/screenshots/04-tour-interior.png) | ![Iluminación nocturna del Monasterio de Bonaval](docs/screenshots/05-iluminacion-nocturna.png) |

---

## Funcionalidades principales

- **Modo dual y comparador en tiempo real:**
  - **Ruinas actuales:** cabecera triabsidal con bóvedas nervadas, sacristía norte con bóveda de cañón apuntado, arcos torales del crucero abiertos al cielo, fachada meridional con portada abocinada, rosetón, escalera de caracol interior 3D y muros escalonados en ruina.
  - **Reconstrucción histórica (s. XIII–XVI):** completa las tres naves (4 tramos con pilares octogonales y bóvedas de crucería), fachada occidental basilical escalonada, cubiertas cruciformes de teja árabe castellana, cornisas con canecillos, puertas de roble con herrajes, vidrieras cistercienses en grisalla, sillería de coro, altar mayor, espadaña e hipótesis reconstructiva del claustro norte con Sala Capitular.
  - **Comparar:** deslizador de transición gradual (`0%` → `100%`) para superponer la reconstrucción sobre las ruinas existentes.
- **Tour interior intuitivo a escala humana:**
  - 6 paradas guiadas (*Pies de la Nave Central*, *Coro Monástico*, *Crucero y Rosetón Sur*, *Capilla Mayor*, *Sacristía Norte* y *Galería del Claustro*).
  - **Círculos interactivos en el suelo** (clic para desplazarse), **mirada 360°** con ratón, **caminata libre con `WASD` / flechas** y modo **Auto-paseo**.
- **Vuelo cinematográfico y cámaras predefinidas:**
  - Recorrido automático en dron sobre un spline suave rodeando la cabecera, el río Jarama, el claustro, la fachada occidental, la torre de caracol y la Portada Sur.
- **Entorno realista del Valle del Jarama (Retiendas, Guadalajara):**
  - Cielo físico atmosférico (`Sky`) con mapa de entorno IBL (`PMREMGenerator`), sombras de alta resolución (`4096 × 4096`) y postprocesado cinematográfico (`ACESFilmic` + `UnrealBloomPass` sutil).
  - **Río Jarama** con shader GLSL animado (corriente, ondas multidireccionales, reflexión Fresnel y brillo solar).
  - Relieve serrano, vegetación multiespecie instanciada (chopos ribereños, encinas castellanas, cipreses), más de 1.200 matas de hierba con balanceo por viento, muros de piedra seca, bandada de aves serranas animadas y motas de polvo iluminadas.
- **Exportación directa a 3D (`.glb` y `.gltf`):**
  - Exporta el estado actualmente visible (ruinas o reconstrucción) en formato binario `.glb` o `.gltf` con texturas PBR embebidas, listo para importar en **Blender**, **Unreal Engine**, **Unity** o visores 3D nativos.
- **Puntos de interés históricos:**
  - 7 anotaciones 3D conmutables con fichas descriptivas en español.

---

## Instalación y uso local

Requisitos: **Node.js 18+** y **npm**.

```bash
# 1. Clonar el repositorio
git clone https://github.com/javierb507/Bonaval.git
cd Bonaval

# 2. Instalar dependencias
npm install

# 3. Iniciar servidor de desarrollo
npm run dev
```

Abrir en el navegador la URL local que muestre Vite (por defecto `http://localhost:5173`).

### Compilación de producción

```bash
npm run build
npm run preview
```

---

## Estructura del proyecto

```text
Bonaval/
├── index.html                          # Interfaz HUD, barra de tour interior y controles
├── docs/
│   ├── FUENTES_Y_REFERENCIAS.md        # Fuentes históricas, IGN/LiDAR y fotos CC reutilizables
│   └── screenshots/                    # Capturas de alta resolución del visor 3D
└── src/
    ├── main.ts                         # Escena, cámara, postprocesado, vuelo dron y eventos UI
    ├── style.css                       # Estilos HUD glassmórficos
    ├── materials.ts                    # Generador PBR procedural (albedo, normales Sobel, rugosidad)
    ├── annotations.ts                  # 7 puntos de interés históricos en 3D
    ├── interiorTour.ts                 # Tour interior guiado, puntos de suelo 3D y control WASD
    ├── exporter.ts                     # Exportador a .glb y .gltf (GLTFExporter)
    ├── architecture/
    │   ├── geometryHelpers.ts          # Arcos ojivales, bóvedas de crucería, canecillos, rosetón, escalera
    │   └── bonavalModel.ts             # Ensamblaje dual completo (ruinas + reconstrucción)
    └── environment/
        └── valleyEnvironment.ts        # Cielo físico, shader río Jarama, relieve, árboles y aves
```

---

## Fuentes, rigor histórico y licencias de imágenes

Toda la documentación sobre las fuentes históricas y patrimoniales consultadas, criterios de reconstrucción, datos abiertos del **IGN / CNIG (LiDAR y PNOA)** y galerías de fotografías reales con licencias abiertas (**Wikimedia Commons / Creative Commons**) está detallada en:

- [docs/FUENTES_Y_REFERENCIAS.md](docs/FUENTES_Y_REFERENCIAS.md)

---

## Controles rápidos

| Acción | Control |
| --- | --- |
| Rotar vista / Mirar 360° (en tour interior) | Arrastrar clic izquierdo |
| Zoom | Rueda del ratón |
| Desplazar cámara (exterior) | Arrastrar clic derecho |
| Caminar a pie (en tour interior) | `W` `A` `S` `D` o flechas `↑` `↓` `←` `→` |
| Avanzar a otra estancia (en tour interior) | Clic en los anillos dorados del suelo |

---

## Licencia

Proyecto de reconstrucción y divulgación patrimonial 3D. Todas las texturas PBR incluidas en el código son generadas proceduralmente en tiempo de ejecución.

import * as THREE from 'three';

export interface HotspotData {
  id: string;
  number: number;
  title: string;
  tag: string;
  description: string;
  position: THREE.Vector3;
}

export const BONAVAL_HOTSPOTS: HotspotData[] = [
  {
    id: 'cabecera',
    number: 1,
    title: 'Cabecera triabsidal cisterciense',
    tag: 'Transición Románico–Gótico (s. XII–XIII)',
    description:
      'Compuesta por tres ábsides escalonados en sillería caliza: capilla mayor con tramo recto abovedado y cierre poligonal semihexagonal reforzado por contrafuertes, flanqueada por dos ábsides laterales de testero recto comunicados mediante arcos apuntados.',
    position: new THREE.Vector3(12.2, 8.2, 0),
  },
  {
    id: 'portada-sur',
    number: 2,
    title: 'Portada Sur abocinada',
    tag: 'Fachada del crucero meridional',
    description:
      'Uno de los elementos escultóricos más destacados de Bonaval: portada abocinada de cuatro arquivoltas apuntadas sobre columnillas con capiteles vegetales y guardapolvo protector.',
    position: new THREE.Vector3(0, 3.2, 14.3),
  },
  {
    id: 'roseton',
    number: 3,
    title: 'Ventanal / Rosetón del Crucero',
    tag: 'Iluminación litúrgica',
    description:
      'Situado sobre la Portada Sur, este gran óculo abocinado con tracería radial iluminaba el espacio central del crucero siguiendo la estética de luz pura propia del Císter.',
    position: new THREE.Vector3(0, 9.1, 14.2),
  },
  {
    id: 'torre-caracol',
    number: 4,
    title: 'Torre y Escalera de Caracol',
    tag: 'Acceso a cubiertas y defensa',
    description:
      'Cuerpo cilíndrico saliente junto al brazo sur del crucero iluminado por saeteras. En su interior alberga una escalera helicoidal de piedra que permitía acceder a las partes altas del templo.',
    position: new THREE.Vector3(-5.65, 9.5, 12.6),
  },
  {
    id: 'sacristia',
    number: 5,
    title: 'Sacristía abovedada',
    tag: 'Espacio mejor conservado',
    description:
      'Estancia rectangular adosada al lado norte de la cabecera (lado del Evangelio), cubierta por una sólida bóveda de cañón apuntado que ha resistido en pie hasta la actualidad.',
    position: new THREE.Vector3(7.4, 5.4, -12.6),
  },
  {
    id: 'naves',
    number: 6,
    title: 'Cuerpo de tres naves',
    tag: 'Planta de cruz latina (42 × 37 m)',
    description:
      'Originalmente constaba de tres naves separadas por pilares octogonales con columnas adosadas y cubiertas con bóvedas de crucería ojival. En el estado actual sobrevive parcialmente la nave meridional.',
    position: new THREE.Vector3(-14.6, 7.2, 0),
  },
  {
    id: 'claustro',
    number: 7,
    title: 'Claustro Norte (Hipótesis)',
    tag: 'Reconstrucción monástica cisterciense',
    description:
      'Bonaval presenta singularidades atípicas y apenas conserva trazas arqueológicas de sus dependencias claustrales. En modo reconstrucción se representa una hipótesis cisterciense clásica con arquerías apuntadas, fuente central y sala capitular.',
    position: new THREE.Vector3(-14.5, 2.8, -18.0),
  },
];

export class AnnotationManager {
  private container: HTMLElement;
  private infoCard: HTMLElement;
  private infoTag: HTMLElement;
  private infoTitle: HTMLElement;
  private infoBody: HTMLElement;
  private elements: Map<string, HTMLButtonElement> = new Map();
  private visible = true;
  private tempVec = new THREE.Vector3();

  constructor(onSelect?: (hotspot: HotspotData) => void) {
    this.container = document.getElementById('annotations-layer')!;
    this.infoCard = document.getElementById('info-card')!;
    this.infoTag = document.getElementById('info-tag')!;
    this.infoTitle = document.getElementById('info-title')!;
    this.infoBody = document.getElementById('info-body')!;

    document.getElementById('info-close')?.addEventListener('click', () => {
      this.infoCard.hidden = true;
    });

    for (const hs of BONAVAL_HOTSPOTS) {
      const btn = document.createElement('button');
      btn.className = 'hotspot';
      btn.innerHTML = `<span class="hotspot-num">${hs.number}</span><span>${hs.title}</span>`;
      btn.addEventListener('click', () => {
        this.showCard(hs);
        onSelect?.(hs);
      });
      this.container.appendChild(btn);
      this.elements.set(hs.id, btn);
    }
  }

  public setVisible(show: boolean): void {
    this.visible = show;
    this.container.style.display = show ? 'block' : 'none';
    if (!show) this.infoCard.hidden = true;
  }

  public showCard(hs: HotspotData): void {
    this.infoTag.textContent = hs.tag;
    this.infoTitle.textContent = hs.title;
    this.infoBody.textContent = hs.description;
    this.infoCard.hidden = false;
  }

  public update(camera: THREE.Camera, width: number, height: number): void {
    if (!this.visible) return;

    for (const hs of BONAVAL_HOTSPOTS) {
      const btn = this.elements.get(hs.id)!;
      this.tempVec.copy(hs.position).project(camera);

      // Hide if behind camera
      if (this.tempVec.z > 1) {
        btn.style.display = 'none';
        continue;
      }

      const x = (this.tempVec.x * 0.5 + 0.5) * width;
      const y = (-this.tempVec.y * 0.5 + 0.5) * height;

      if (x < -80 || x > width + 80 || y < -40 || y > height + 40) {
        btn.style.display = 'none';
      } else {
        btn.style.display = 'flex';
        btn.style.left = `${x}px`;
        btn.style.top = `${y}px`;
      }
    }
  }
}

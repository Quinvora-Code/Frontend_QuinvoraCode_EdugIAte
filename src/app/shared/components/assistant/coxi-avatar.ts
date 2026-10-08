import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type CoxiAnimo =
  | 'reposo'
  | 'saludo'
  | 'atento'
  | 'pensando'
  | 'hablando'
  | 'feliz'
  | 'confundido'
  | 'dormido'
  | 'despedida';

export type CoxiVariante = 'cabeza' | 'cuerpo';

interface Geometria {
  src: string;
  ancho: number;
  alto: number;
  ojos: [number, number];
  ojoY: number;
  escala: number;
  boca: { x: number; y: number };
  zeta: { x: number; y: number };
  antena?: { x: number; y: number; r: number };
}

const GEOMETRIA: Record<CoxiVariante, Geometria> = {
  cabeza: {
    src: 'coxi/coxi-cabeza.webp',
    ancho: 360,
    alto: 320,
    ojos: [110.4, 219.3],
    ojoY: 150.5,
    escala: 1,
    boca: { x: 164.9, y: 204 },
    zeta: { x: 250, y: 104 },
    antena: { x: 166.8, y: 55.2, r: 9 },
  },
  cuerpo: {
    src: 'coxi/coxi-cuerpo.webp',
    ancho: 420,
    alto: 431,
    ojos: [175.8, 246.4],
    ojoY: 98.3,
    escala: 0.648,
    boca: { x: 211.1, y: 131 },
    zeta: { x: 266, y: 72 },
  },
};

const BARRAS = [-30, -15, 0, 15, 30];
const PUNTOS = [-19, 0, 19];

let instancias = 0;

@Component({
  selector: 'app-coxi-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  styles: [
    `
      .coxi-figura {
        --inclinacion: 0deg;
        position: relative;
        transform-origin: 50% 85%;
        transform: rotate(var(--inclinacion));
        transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .coxi-figura img {
        display: block;
        width: 100%;
        height: auto;
        user-select: none;
        -webkit-user-drag: none;
        filter: drop-shadow(0 6px 8px rgb(16 40 30 / 0.22));
      }
      .coxi-figura svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
        pointer-events: none;
      }
      .coxi-led {
        fill: #72f4ec;
        stroke: #72f4ec;
        transition: opacity 0.4s ease;
      }
      .coxi-mirada,
      .coxi-parpado,
      .coxi-ojo-abierto,
      .coxi-ojo-feliz,
      .coxi-barra,
      .coxi-punto,
      .coxi-zeta {
        transform-box: fill-box;
        transform-origin: center;
        transition:
          transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1),
          opacity 0.25s ease;
      }
      .coxi-ojo-abierto {
        stroke: none;
      }
      .coxi-ojo-feliz {
        fill: none;
        stroke-width: 15;
        stroke-linecap: round;
        opacity: 0;
        transform: scaleY(0.4);
      }
      .coxi-barra,
      .coxi-punto,
      .coxi-zeta {
        stroke: none;
        opacity: 0;
      }
      .coxi-zeta {
        font: 800 30px/1 system-ui, sans-serif;
      }
      .coxi-antena {
        fill: #b8ff8f;
        opacity: 0;
        transition: opacity 0.4s ease;
      }

      [data-animo='saludo'] .coxi-ojo-abierto,
      [data-animo='feliz'] .coxi-ojo-abierto,
      [data-animo='despedida'] .coxi-ojo-abierto {
        opacity: 0;
        transform: scaleY(0.3);
      }
      [data-animo='saludo'] .coxi-ojo-feliz,
      [data-animo='feliz'] .coxi-ojo-feliz,
      [data-animo='despedida'] .coxi-ojo-feliz {
        opacity: 1;
        transform: none;
      }
      [data-animo='atento'] .coxi-mirada {
        transform: translate(-4px, 8px) scale(1.06);
      }
      [data-animo='pensando'] .coxi-ojo-abierto {
        transform: scale(0.82);
      }
      [data-animo='pensando'] .coxi-mirada {
        transform: translate(7px, -9px);
      }
      [data-animo='pensando'] .coxi-punto,
      [data-animo='hablando'] .coxi-barra {
        opacity: 1;
      }
      [data-animo='pensando'] .coxi-antena {
        opacity: 0.9;
      }
      [data-animo='confundido'] .coxi-figura {
        --inclinacion: -7deg;
      }
      [data-animo='confundido'] .coxi-ojo-izquierdo .coxi-ojo-abierto {
        transform: scaleY(0.45);
      }
      [data-animo='confundido'] .coxi-ojo-derecho .coxi-ojo-abierto {
        transform: scale(1.12);
      }
      [data-animo='dormido'] .coxi-figura {
        --inclinacion: 5deg;
      }
      [data-animo='dormido'] .coxi-ojo-abierto {
        transform: scaleY(0.13);
      }
      [data-animo='dormido'] .coxi-led {
        opacity: 0.6;
      }
      [data-animo='dormido'] .coxi-zeta {
        opacity: 1;
      }

      @keyframes coxi-flotar {
        0%,
        100% {
          transform: translateY(0) rotate(var(--inclinacion));
        }
        50% {
          transform: translateY(-3%) rotate(var(--inclinacion));
        }
      }
      @keyframes coxi-respirar {
        0%,
        100% {
          transform: scale(1) rotate(var(--inclinacion));
        }
        50% {
          transform: scale(1.025, 0.985) rotate(var(--inclinacion));
        }
      }
      @keyframes coxi-saludar {
        0%,
        100% {
          transform: rotate(0deg);
        }
        20% {
          transform: rotate(-9deg) translateY(-4%);
        }
        45% {
          transform: rotate(8deg) translateY(-2%);
        }
        70% {
          transform: rotate(-5deg);
        }
      }
      @keyframes coxi-saltar {
        0%,
        100% {
          transform: translateY(0) scale(1);
        }
        35% {
          transform: translateY(-9%) scale(0.97, 1.03);
        }
        65% {
          transform: translateY(0) scale(1.04, 0.96);
        }
      }
      @keyframes coxi-asentir {
        0%,
        100% {
          transform: translateY(0) rotate(0deg);
        }
        50% {
          transform: translateY(1.5%) rotate(-1.5deg);
        }
      }
      @keyframes coxi-despedir {
        0% {
          transform: rotate(0deg);
        }
        30% {
          transform: rotate(10deg) translateY(-3%);
        }
        60% {
          transform: rotate(-6deg);
        }
        100% {
          transform: rotate(0deg) translateY(2%);
        }
      }
      @keyframes coxi-parpadear {
        0%,
        92%,
        100% {
          transform: scaleY(1);
        }
        95% {
          transform: scaleY(0.08);
        }
      }
      @keyframes coxi-mirar {
        0%,
        30%,
        100% {
          transform: translate(0, 0);
        }
        38%,
        52% {
          transform: translate(-7px, 1px);
        }
        60%,
        78% {
          transform: translate(7px, -2px);
        }
      }
      @keyframes coxi-cavilar {
        0%,
        100% {
          transform: translate(8px, -9px);
        }
        50% {
          transform: translate(-8px, -9px);
        }
      }
      @keyframes coxi-barra {
        0%,
        100% {
          transform: scaleY(0.3);
        }
        50% {
          transform: scaleY(1);
        }
      }
      @keyframes coxi-punto {
        0%,
        60%,
        100% {
          transform: translateY(0);
          opacity: 0.45;
        }
        30% {
          transform: translateY(-7px);
          opacity: 1;
        }
      }
      @keyframes coxi-zeta {
        0% {
          transform: translate(0, 0) scale(0.6);
          opacity: 0;
        }
        30% {
          opacity: 1;
        }
        100% {
          transform: translate(14px, -26px) scale(1.1);
          opacity: 0;
        }
      }
      @keyframes coxi-antena {
        0%,
        100% {
          opacity: 0.25;
        }
        50% {
          opacity: 1;
        }
      }

      .coxi-vivo .coxi-figura {
        animation: coxi-flotar 3.6s ease-in-out infinite;
      }
      .coxi-vivo .coxi-parpado {
        animation: coxi-parpadear 5.2s ease-in-out infinite;
      }
      .coxi-vivo .coxi-ojo-derecho.coxi-parpado {
        animation-delay: 0.04s;
      }
      .coxi-vivo[data-animo='reposo'] .coxi-mirada {
        animation: coxi-mirar 9s ease-in-out infinite;
      }
      .coxi-vivo[data-animo='saludo'] .coxi-figura {
        animation: coxi-saludar 1.3s ease-in-out 2;
      }
      .coxi-vivo[data-animo='feliz'] .coxi-figura {
        animation: coxi-saltar 0.7s ease-out 2;
      }
      .coxi-vivo[data-animo='despedida'] .coxi-figura {
        animation: coxi-despedir 1.2s ease-in-out both;
      }
      .coxi-vivo[data-animo='hablando'] .coxi-figura {
        animation: coxi-asentir 0.9s ease-in-out infinite;
      }
      .coxi-vivo[data-animo='dormido'] .coxi-figura {
        animation: coxi-respirar 4.5s ease-in-out infinite;
      }
      .coxi-vivo[data-animo='dormido'] .coxi-parpado,
      .coxi-vivo[data-animo='saludo'] .coxi-parpado,
      .coxi-vivo[data-animo='feliz'] .coxi-parpado,
      .coxi-vivo[data-animo='despedida'] .coxi-parpado {
        animation: none;
      }
      .coxi-vivo[data-animo='pensando'] .coxi-mirada {
        animation: coxi-cavilar 2.4s ease-in-out infinite;
      }
      .coxi-vivo[data-animo='pensando'] .coxi-antena {
        animation: coxi-antena 1.2s ease-in-out infinite;
      }
      .coxi-vivo[data-animo='pensando'] .coxi-punto {
        animation: coxi-punto 1.1s ease-in-out infinite;
      }
      .coxi-vivo[data-animo='hablando'] .coxi-barra {
        animation: coxi-barra 0.55s ease-in-out infinite;
      }
      .coxi-vivo[data-animo='dormido'] .coxi-zeta {
        animation: coxi-zeta 2.8s ease-out infinite;
      }

      @media (prefers-reduced-motion: reduce) {
        .coxi-vivo .coxi-figura,
        .coxi-vivo .coxi-parpado,
        .coxi-vivo .coxi-mirada,
        .coxi-vivo .coxi-barra,
        .coxi-vivo .coxi-punto,
        .coxi-vivo .coxi-zeta,
        .coxi-vivo .coxi-antena {
          animation: none !important;
        }
      }
    `,
  ],
  template: `
    <div [attr.data-animo]="animo()" [class.coxi-vivo]="vivo()" [attr.role]="etiqueta() ? 'img' : null" [attr.aria-label]="etiqueta() || null">
      <div class="coxi-figura">
        <img [src]="geometria().src" [attr.width]="geometria().ancho" [attr.height]="geometria().alto" alt="" draggable="false" />
        <svg [attr.viewBox]="caja()" aria-hidden="true">
          <defs>
            <filter [attr.id]="filtro" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="4" result="brillo" />
              <feMerge>
                <feMergeNode in="brillo" />
                <feMergeNode in="brillo" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          @if (geometria().antena; as antena) {
            <circle class="coxi-antena" [attr.cx]="antena.x" [attr.cy]="antena.y" [attr.r]="antena.r" [attr.filter]="url()" />
          }

          <g class="coxi-led" [attr.filter]="url()">
            @for (x of geometria().ojos; track $index) {
              <g [attr.transform]="'translate(' + x + ' ' + geometria().ojoY + ') scale(' + geometria().escala + ')'">
                <g class="coxi-mirada">
                  <g class="coxi-parpado" [class.coxi-ojo-izquierdo]="$index === 0" [class.coxi-ojo-derecho]="$index === 1">
                    <rect class="coxi-ojo-abierto" x="-15" y="-22" width="30" height="44" rx="15" />
                    <path class="coxi-ojo-feliz" d="M-28 11 Q0 -33 28 11" />
                  </g>
                </g>
              </g>
            }

            <g [attr.transform]="'translate(' + geometria().boca.x + ' ' + geometria().boca.y + ') scale(' + geometria().escala + ')'">
              @for (x of barras; track x) {
                <rect
                  class="coxi-barra"
                  [attr.x]="x - 4.5"
                  y="-13"
                  width="9"
                  height="26"
                  rx="4.5"
                  [style.animation-delay.s]="($index % 3) * 0.12 + ($index === 2 ? 0.05 : 0)"
                />
              }
              @for (x of puntos; track x) {
                <circle class="coxi-punto" [attr.cx]="x" cy="0" r="6.5" [style.animation-delay.s]="$index * 0.15" />
              }
            </g>

            <g [attr.transform]="'translate(' + geometria().zeta.x + ' ' + geometria().zeta.y + ') scale(' + geometria().escala + ')'">
              <text class="coxi-zeta" x="0" y="0">z</text>
              <text class="coxi-zeta" x="-16" y="16" style="animation-delay: 1.4s; font-size: 22px">z</text>
            </g>
          </g>
        </svg>
      </div>
    </div>
  `,
})
export class CoxiAvatar {
  readonly variante = input<CoxiVariante>('cabeza');
  readonly animo = input<CoxiAnimo>('reposo');
  readonly vivo = input(true);
  readonly etiqueta = input('');

  protected readonly barras = BARRAS;
  protected readonly puntos = PUNTOS;
  protected readonly filtro = `coxi-brillo-${++instancias}`;
  protected readonly url = computed(() => `url(#${this.filtro})`);
  protected readonly geometria = computed(() => GEOMETRIA[this.variante()]);
  protected readonly caja = computed(() => `0 0 ${this.geometria().ancho} ${this.geometria().alto}`);
}

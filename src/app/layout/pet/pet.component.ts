import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';

/** Pointer distance (px) at which the owl looks as far sideways as it can. */
const FULL_LOOK_DISTANCE = 240;
/** Pointer travel (px) that turns a press into a drag instead of a click. */
const DRAG_THRESHOLD = 5;
/** Gap (px) kept between the dragged owl and the viewport edges. */
const EDGE_GAP = 8;
/** Steepest lean (deg) while flying sideways. */
const MAX_TILT = 20;

/** Draggable corner owl that watches the pointer and links to the contact page. */
@Component({
  selector: 'app-pet',
  standalone: true,
  imports: [RouterLink, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/contact" class="pet">
      <span class="pet__bubble">{{ 'pet.cta' | translate }}</span>
      <svg class="pet__owl" viewBox="0 0 100 104" aria-hidden="true" focusable="false">
        <g class="pet__feet">
          <ellipse cx="39" cy="98" rx="8" ry="4.5" />
          <ellipse cx="61" cy="98" rx="8" ry="4.5" />
        </g>
        <path class="pet__body" d="M50 34c24 0 34 16 34 34S70 98 50 98 16 86 16 68s10-34 34-34Z" />
        <ellipse class="pet__belly" cx="50" cy="80" rx="19" ry="16" />
        <path class="pet__feathers" d="M46 73q4 4 8 0M39 80q4 4 8 0M53 80q4 4 8 0M46 87q4 4 8 0" />
        <path class="pet__wing pet__wing--left" d="M20 58c-9 9-9 23-1 31 8-6 10-20 1-31Z" />
        <path class="pet__wing pet__wing--right" d="M80 58c9 9 9 23 1 31-8-6-10-20-1-31Z" />

        <g class="pet__head">
          <path
            class="pet__body"
            d="M17 8c9 0 16 3 21 7q12-3 24 0c5-4 12-7 21-7-1 7 0 11 2 16 8 24-9 43-35 43S7 48 15 24c2-5 3-9 2-16Z"
          />
          <g class="pet__face">
            <circle class="pet__eye-ring" cx="33" cy="38" r="17" />
            <circle class="pet__eye-ring" cx="67" cy="38" r="17" />
            <g class="pet__eyes">
              <circle class="pet__eye" cx="33" cy="38" r="13" />
              <circle class="pet__eye" cx="67" cy="38" r="13" />
              <g class="pet__pupils">
                <circle class="pet__pupil" cx="33" cy="38" r="7.5" />
                <circle class="pet__pupil" cx="67" cy="38" r="7.5" />
                <circle class="pet__glint" cx="35.5" cy="35" r="2.4" />
                <circle class="pet__glint" cx="69.5" cy="35" r="2.4" />
              </g>
            </g>
            <path class="pet__beak" d="M45 47q5-4 10 0-1 7-5 10-4-3-5-10Z" />
          </g>
        </g>
      </svg>
    </a>
  `,
  styles: `
    @use 'styles/mixins';

    /* --look-x / --look-y run from -1 to 1 and are set from the pointer position. */
    :host {
      --look-x: 0;
      --look-y: 0;
      position: fixed;
      right: calc(1rem + env(safe-area-inset-right, 0px));
      bottom: calc(0.75rem + env(safe-area-inset-bottom, 0px));
      z-index: 90;
      touch-action: none;
      user-select: none;
    }

    .pet {
      position: relative;
      display: block;
      width: 56px;
      border-radius: var(--radius-lg);
      @include mixins.focus-ring;

      @include mixins.respond-to(md) {
        width: 76px;
      }
    }

    .pet__owl {
      display: block;
      width: 100%;
      height: auto;
      overflow: visible;
      filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.3));
      transition: transform var(--transition-base);
    }

    .pet__body {
      fill: #9a6238;
    }

    .pet__wing {
      fill: #744525;
      transform-box: fill-box;
      transition: transform var(--transition-base);
    }

    .pet__wing--left {
      transform-origin: 80% 0;
    }

    .pet__wing--right {
      transform-origin: 20% 0;
    }

    .pet__belly,
    .pet__eye-ring {
      fill: #f3d9b1;
    }

    .pet__feathers {
      fill: none;
      stroke: #c58d57;
      stroke-width: 2;
      stroke-linecap: round;
    }

    .pet__feet,
    .pet__beak {
      fill: #ff9d3d;
    }

    .pet__eye,
    .pet__glint {
      fill: #fff;
    }

    .pet__pupil {
      fill: #211303;
    }

    .pet__head,
    .pet__face,
    .pet__pupils {
      transition: transform 120ms ease-out;
    }

    .pet__head {
      transform-origin: 50px 60px;
      transform: rotate(calc(var(--look-x) * 7deg));
    }

    .pet__face {
      transform: translate(calc(var(--look-x) * 2.5px), calc(var(--look-y) * 2.5px));
    }

    .pet__pupils {
      transform: translate(calc(var(--look-x) * 5px), calc(var(--look-y) * 5px));
    }

    .pet__eyes {
      transform-origin: 50px 38px;
      animation: pet-blink 5s infinite;
    }

    .pet__bubble {
      position: absolute;
      right: 100%;
      top: 0;
      margin-right: 0.625rem;
      padding: 0.5rem 0.875rem;
      white-space: nowrap;
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--tooltip-text);
      background: var(--tooltip-bg);
      border: 1px solid var(--tooltip-border);
      border-radius: var(--radius-md) var(--radius-md) 4px var(--radius-md);
      box-shadow: var(--tooltip-shadow);
      opacity: 0;
      transform: translateX(6px);
      pointer-events: none;
      transition:
        opacity var(--transition-fast),
        transform var(--transition-fast);
    }

    .pet:hover,
    .pet:focus-visible {
      .pet__bubble {
        opacity: 1;
        transform: none;
      }

      .pet__owl {
        transform: translateY(-4px);
      }

      .pet__wing--left {
        transform: rotate(28deg);
      }

      .pet__wing--right {
        transform: rotate(-28deg);
      }
    }

    /* On the left half of the screen the bubble opens to the right instead. */
    :host(.pet-on-left) .pet__bubble {
      right: auto;
      left: 100%;
      margin: 0 0 0 0.625rem;
      border-radius: var(--radius-md) var(--radius-md) var(--radius-md) 4px;
    }

    :host(.pet-dragging) {
      .pet {
        cursor: grabbing;
      }

      .pet__bubble {
        opacity: 0;
      }

      /* Flying: --tilt is the lean in degrees, set from the drag speed. */
      .pet__owl {
        transform: rotate(calc(var(--tilt, 0) * 1deg));
        animation: pet-hover 440ms ease-in-out infinite alternate;
      }

      .pet__wing--left {
        animation: pet-flap-left 110ms ease-in-out infinite alternate;
      }

      .pet__wing--right {
        animation: pet-flap-right 110ms ease-in-out infinite alternate;
      }

      .pet__feet {
        transform: translateY(5px);
      }
    }

    .pet__feet {
      transition: transform var(--transition-base);
    }

    @keyframes pet-hover {
      from {
        translate: 0 -3px;
      }

      to {
        translate: 0 3px;
      }
    }

    @keyframes pet-flap-left {
      from {
        transform: rotate(35deg) scale(1.25, 1.35);
      }

      to {
        transform: rotate(125deg) scale(1.25, 1.35);
      }
    }

    @keyframes pet-flap-right {
      from {
        transform: rotate(-35deg) scale(1.25, 1.35);
      }

      to {
        transform: rotate(-125deg) scale(1.25, 1.35);
      }
    }

    @keyframes pet-blink {
      0%,
      94%,
      100% {
        transform: scaleY(1);
      }

      97% {
        transform: scaleY(0.08);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .pet__eyes {
        animation: none;
      }
    }
  `,
})
export class PetComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  private rafId = 0;
  /** Distance the owl has been dragged from its corner. */
  private offset = { x: 0, y: 0 };

  constructor() {
    afterNextRender(() => {
      this.watchPointer();
      this.enableDrag();
    });
  }

  private enableDrag(): void {
    const host = this.host;
    let press: { id: number; x: number; y: number; offset: { x: number; y: number } } | null = null;
    let dragged = false;
    let lastX = 0;
    let levelOut: ReturnType<typeof setTimeout> | undefined;
    const setTilt = (deg: number) => host.style.setProperty('--tilt', deg.toFixed(1));

    host.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !e.isPrimary) {
        return;
      }
      dragged = false;
      lastX = e.clientX;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, offset: this.offset };
    });

    const onMove = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) {
        return;
      }
      const dx = e.clientX - press.x;
      const dy = e.clientY - press.y;
      if (!dragged) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD) {
          return;
        }
        dragged = true;
        host.setPointerCapture(e.pointerId);
        host.classList.add('pet-dragging');
      }
      this.moveTo(press.offset.x + dx, press.offset.y + dy);

      setTilt(Math.max(-MAX_TILT, Math.min(MAX_TILT, (e.clientX - lastX) * 2)));
      lastX = e.clientX;
      clearTimeout(levelOut);
      levelOut = setTimeout(() => setTilt(0), 120);
    };

    const onEnd = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) {
        return;
      }
      press = null;
      host.classList.remove('pet-dragging');
      // The click that ends a drag fires before this timer, so only that click is blocked.
      setTimeout(() => (dragged = false));
    };

    host.addEventListener(
      'click',
      (e) => {
        if (dragged) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      { capture: true },
    );
    // Stop the browser's own link dragging from taking over.
    host.addEventListener('dragstart', (e) => e.preventDefault());

    const onResize = () => this.moveTo(this.offset.x, this.offset.y);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    window.addEventListener('resize', onResize);

    this.destroyRef.onDestroy(() => {
      clearTimeout(levelOut);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      window.removeEventListener('resize', onResize);
    });
  }

  /** Moves the owl to an offset from its corner, kept on screen and below the header. */
  private moveTo(x: number, y: number): void {
    if (!x && !y && !this.offset.x && !this.offset.y) {
      return;
    }
    const root = document.documentElement;
    // Layout position, which ignores `translate` even while it is still transitioning.
    const { offsetLeft: homeLeft, offsetTop: homeTop, offsetWidth, offsetHeight } = this.host;
    const header = parseFloat(getComputedStyle(root).getPropertyValue('--header-height')) || 0;
    const clamp = (value: number, min: number, max: number) =>
      Math.max(min, Math.min(max, value));

    const left = clamp(homeLeft + x, EDGE_GAP, root.clientWidth - offsetWidth - EDGE_GAP);
    const top = clamp(homeTop + y, header + EDGE_GAP, root.clientHeight - offsetHeight - EDGE_GAP);
    this.offset = { x: left - homeLeft, y: top - homeTop };
    this.host.style.translate = `${this.offset.x}px ${this.offset.y}px`;
    this.host.classList.toggle('pet-on-left', left + offsetWidth / 2 < root.clientWidth / 2);
  }

  private watchPointer(): void {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const root = document.documentElement;
    const onPointer = (e: PointerEvent) => this.schedule(() => this.lookAt(e.clientX, e.clientY));
    const onLeave = () => this.schedule(() => this.setLook(0, 0));

    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    root.addEventListener('pointerleave', onLeave);

    this.destroyRef.onDestroy(() => {
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      root.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(this.rafId);
    });
  }

  /** Runs only the latest update, at most once per frame. */
  private schedule(update: () => void): void {
    cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame(update);
  }

  private lookAt(x: number, y: number): void {
    const rect = this.host.getBoundingClientRect();
    const dx = x - (rect.left + rect.width / 2);
    const dy = y - (rect.top + rect.height * 0.37); // eye line
    const reach = Math.max(Math.hypot(dx, dy), FULL_LOOK_DISTANCE);
    this.setLook(dx / reach, dy / reach);
  }

  private setLook(x: number, y: number): void {
    this.host.style.setProperty('--look-x', x.toFixed(3));
    this.host.style.setProperty('--look-y', y.toFixed(3));
  }
}

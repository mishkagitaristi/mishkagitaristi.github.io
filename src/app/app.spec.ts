import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { vi } from 'vitest';

import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      disconnect() {}
    });
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([{ path: 'contact', children: [] }]),
        provideNoopAnimations(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService({
          loader: provideTranslateHttpLoader({
            prefix: './assets/i18n/',
            suffix: '.json',
          }),
        }),
      ],
    }).compileComponents();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('localizes header controls and restores focus when Escape closes the mobile menu', () => {
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('ka', {
      a11y: {
        openMenu: 'მენიუს გახსნა',
        closeMenu: 'მენიუს დახურვა',
        mobileNavigation: 'მობილური ნავიგაცია',
        switchToLight: 'ნათელ თემაზე გადასვლა',
      },
    });
    translate.use('ka');

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const menuButton = root.querySelector<HTMLButtonElement>('.header__menu-btn')!;

    expect(menuButton.getAttribute('aria-label')).toBe('მენიუს გახსნა');
    expect(root.querySelector('.theme-toggle')?.getAttribute('aria-label')).toBe(
      'ნათელ თემაზე გადასვლა',
    );
    menuButton.click();
    fixture.detectChanges();
    const menu = root.querySelector<HTMLElement>('#mobile-menu')!;
    expect(menuButton.getAttribute('aria-label')).toBe('მენიუს დახურვა');
    expect(menu.getAttribute('aria-label')).toBe('მობილური ნავიგაცია');

    const link = menu.querySelector<HTMLAnchorElement>('a')!;
    link.focus();
    expect(document.activeElement).toBe(link);
    link.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(menuButton);
  });

  it('shows a pet that links to the contact page and looks toward the pointer', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const pet = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('app-pet')!;
    expect(pet.querySelector('a')?.getAttribute('href')).toBe('/contact');

    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 500, clientY: 0 }));
    await vi.waitFor(() =>
      expect(Number(pet.style.getPropertyValue('--look-x'))).toBeGreaterThan(0.9),
    );
  });

  it('drags the pet without following its link', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const pet = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('app-pet')!;
    pet.setPointerCapture = vi.fn();
    const fire = (target: EventTarget, type: string, clientX: number) =>
      target.dispatchEvent(
        new PointerEvent(type, { clientX, clientY: 0, pointerId: 1, isPrimary: true, bubbles: true }),
      );
    const click = () => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      const reachedLink = vi.fn((e: Event) => e.preventDefault());
      const link = pet.querySelector('a')!;
      link.addEventListener('click', reachedLink, { once: true });
      link.dispatchEvent(event);
      link.removeEventListener('click', reachedLink);
      return reachedLink.mock.calls.length;
    };

    fire(pet, 'pointerdown', 0);
    fire(window, 'pointermove', 60);
    expect(pet.style.translate).not.toBe('');
    fire(window, 'pointerup', 60);
    expect(click()).toBe(0);

    fire(pet, 'pointerdown', 60);
    fire(window, 'pointermove', 62);
    fire(window, 'pointerup', 62);
    expect(click()).toBe(1);
  });
});

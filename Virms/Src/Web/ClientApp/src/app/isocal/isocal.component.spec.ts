import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { IsocalComponent } from './isocal.component';
import { IsocalService } from './isocal.service';
import { IsocalEngine3dService } from './isocalengine3d.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MatSidenavModule } from '@angular/material/sidenav';

describe('IsocalComponent', () => {
  const engine3dMock = {
    createScene: vi.fn(),
    animate: vi.fn(),
    requestRender: vi.fn(),
    setSize: vi.fn(),
    setXray: vi.fn(),
    ngOnDestroy: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [MatSidenavModule, IsocalComponent],
      providers: [provideZonelessChangeDetection(), IsocalService],
    })
      .overrideComponent(IsocalComponent, {
        set: {
          providers: [
            {
              provide: IsocalEngine3dService,
              useValue: engine3dMock,
            },
          ],
        },
      })
      .compileComponents();
  });

  it('should create the component', () => {
    const fixture = TestBed.createComponent(IsocalComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should initialize via ngOnInit and render slider panel', () => {
    const fixture = TestBed.createComponent(IsocalComponent);
    fixture.detectChanges();

    expect(engine3dMock.createScene).toHaveBeenCalledTimes(1);
    expect(engine3dMock.animate).toHaveBeenCalledTimes(1);
    expect(engine3dMock.setXray).toHaveBeenCalledTimes(1);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('mat-sidenav')).toBeTruthy();
    expect(compiled.querySelector('mat-slider')).toBeTruthy();
  });
});

import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EMPTY } from 'rxjs';
import { NotLoadedObject } from 'threeobject';
import { MarkerComponent } from './marker.component';
import { MarkerService } from './marker.service';
import { MarkerEngine3dService } from './markerengine3d.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MatSidenavModule } from '@angular/material/sidenav';
import { BASE_URL, PROD_MODE } from '../shared/tokens';
import { GatingEngine3dService } from '../shared/ui/gatingengine3d.service';
import { MotionSystemsService } from '../shared/remote/motionsystems.service';

describe('MarkerComponent', () => {
  const engine3dMock = {
    createScene: vi.fn(),
    animate: vi.fn(),
    requestRender: vi.fn(),
    setSize: vi.fn(),
    setXray: vi.fn(),
    ngOnDestroy: vi.fn(),
    body: new NotLoadedObject(),
    cylinderLeftUpper: new NotLoadedObject(),
    cylinderLeftLower: new NotLoadedObject(),
    cylinderRightUpper: new NotLoadedObject(),
    cylinderRightLower: new NotLoadedObject(),
    markerLeftUpper: new NotLoadedObject(),
    markerLeftLower: new NotLoadedObject(),
    markerRightUpper: new NotLoadedObject(),
    markerRightLower: new NotLoadedObject(),
  };

  const gatingEngine3dMock = {
    createScene: vi.fn(),
    animate: vi.fn(),
    requestRender: vi.fn(),
    ngOnDestroy: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [MatSidenavModule, MarkerComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: BASE_URL, useValue: '/api' },
        { provide: PROD_MODE, useValue: false },
        MarkerService,
        {
          provide: MotionSystemsService,
          useValue: {
            getMotionSystemData: vi.fn(() => EMPTY),
            getMotionSystem: vi.fn(() => EMPTY),
            patch: vi.fn(() => EMPTY),
            patchMotionPattern: vi.fn(() => EMPTY),
            patchServoPositions: vi.fn(),
            liveImageUrl: '',
          },
        },
      ],
    })
      .overrideComponent(MarkerComponent, {
        set: {
          providers: [
            {
              provide: MarkerEngine3dService,
              useValue: engine3dMock,
            },
            {
              provide: GatingEngine3dService,
              useValue: gatingEngine3dMock,
            },
          ],
        },
      })
      .compileComponents();
  });

  it('should create the component', () => {
    const fixture = TestBed.createComponent(MarkerComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should initialize via ngOnInit and render slider panel', () => {
    const fixture = TestBed.createComponent(MarkerComponent);
    fixture.detectChanges();

    expect(engine3dMock.createScene).toHaveBeenCalledTimes(1);
    expect(engine3dMock.animate).toHaveBeenCalledTimes(1);
    expect(gatingEngine3dMock.createScene).toHaveBeenCalledTimes(1);
    expect(gatingEngine3dMock.animate).toHaveBeenCalledTimes(1);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('mat-sidenav')).toBeTruthy();
    expect(compiled.querySelector('mat-slider')).toBeTruthy();
  });
});

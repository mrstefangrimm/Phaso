import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EMPTY } from 'rxjs';
import { NotLoadedObject } from 'threeobject';
import { LungComponent } from './lung.component';
import { LungService } from './lung.service';
import { LungEngine3dService } from './lungengine3d.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MatSidenavModule } from '@angular/material/sidenav';
import { BASE_URL, PROD_MODE } from '../shared/tokens';
import { GatingEngine3dService } from '../shared/ui/gatingengine3d.service';
import { MotionSystemsService } from '../shared/remote/motionsystems.service';

describe('LungComponent', () => {
  const engine3dMock = {
    createScene: vi.fn(),
    animate: vi.fn(),
    requestRender: vi.fn(),
    setSize: vi.fn(),
    setXray: vi.fn(),
    ngOnDestroy: vi.fn(),
    chest: new NotLoadedObject(),
    skeleton: new NotLoadedObject(),
    lungRight: new NotLoadedObject(),
    lungLeft: new NotLoadedObject(),
    lungLeftInsert: new NotLoadedObject(),
    upperCylinder: new NotLoadedObject(),
    lowerCylinder: new NotLoadedObject(),
    target: new NotLoadedObject(),
    secondTarget: new NotLoadedObject(),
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
      imports: [MatSidenavModule, LungComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: BASE_URL, useValue: '/api' },
        { provide: PROD_MODE, useValue: false },
        LungService,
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
      .overrideComponent(LungComponent, {
        set: {
          providers: [
            {
              provide: LungEngine3dService,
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
    const fixture = TestBed.createComponent(LungComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should initialize via ngOnInit and render slider panel', () => {
    const fixture = TestBed.createComponent(LungComponent);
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

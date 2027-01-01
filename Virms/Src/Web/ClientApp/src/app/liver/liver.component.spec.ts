import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EMPTY } from 'rxjs';
import { NotLoadedObject } from 'threeobject';
import { LiverComponent } from './liver.component';
import { LiverService } from './liver.service';
import { LiverEngine3dService } from './liverengine3d.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MatSidenavModule } from '@angular/material/sidenav';
import { BASE_URL, PROD_MODE } from '../shared/tokens';
import { GatingEngine3dService } from '../shared/ui/gatingengine3d.service';
import { MotionSystemsService } from '../shared/remote/motionsystems.service';

describe('LiverComponent', () => {
  const engine3dMock = {
    createScene: vi.fn(),
    animate: vi.fn(),
    requestRender: vi.fn(),
    setSize: vi.fn(),
    setXray: vi.fn(),
    ngOnDestroy: vi.fn(),
    body: new NotLoadedObject(),
    bodyInsertCenter: new NotLoadedObject(),
    bodyInsertBack: new NotLoadedObject(),
    cylinderLeft: new NotLoadedObject(),
    cylinderLeftCylinder: new NotLoadedObject(),
    cylinderLeftInsertCenter: new NotLoadedObject(),
    cylinderLeftInsertBack: new NotLoadedObject(),
    cylinderLeftMarkers: new NotLoadedObject(),
    cylinderRight: new NotLoadedObject(),
    cylinderRightCylinderCenter: new NotLoadedObject(),
    cylinderRightCylinderBack: new NotLoadedObject(),
    cylinderRightInsertCenter: new NotLoadedObject(),
    cylinderRightInsertBack: new NotLoadedObject(),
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
      imports: [MatSidenavModule, LiverComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: BASE_URL, useValue: '/api' },
        { provide: PROD_MODE, useValue: false },
        LiverService,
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
      .overrideComponent(LiverComponent, {
        set: {
          providers: [
            {
              provide: LiverEngine3dService,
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
    const fixture = TestBed.createComponent(LiverComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should initialize via ngOnInit and render slider panel', () => {
    const fixture = TestBed.createComponent(LiverComponent);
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

import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LnrComponent } from './lnr.component';
import { LnrService } from './lnr.service';
import { LnrEngine3dService } from './lnrengine3d.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MatSidenavModule } from '@angular/material/sidenav';
import { NotLoadedObject } from 'threeobject';

describe('LnrComponent', () => {
  const engine3dMock = {
    createScene: vi.fn(),
    animate: vi.fn(),
    requestRender: vi.fn(),
    setSize: vi.fn(),
    setTransparent: vi.fn(),
    ngOnDestroy: vi.fn(),
    groupStaticCoverBlue: new NotLoadedObject(),
    groupStaticCoverSilver: new NotLoadedObject(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [MatSidenavModule, LnrComponent],
      providers: [provideZonelessChangeDetection(), LnrService],
    })
      .overrideComponent(LnrComponent, {
        set: {
          providers: [
            {
              provide: LnrEngine3dService,
              useValue: engine3dMock,
            },
          ],
        },
      })
      .compileComponents();
  });

  it('should create the component', () => {
    const fixture = TestBed.createComponent(LnrComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should initialize via ngOnInit and render slider panel', () => {
    const fixture = TestBed.createComponent(LnrComponent);
    fixture.detectChanges();

    expect(engine3dMock.createScene).toHaveBeenCalledTimes(1);
    expect(engine3dMock.animate).toHaveBeenCalledTimes(1);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('mat-sidenav')).toBeTruthy();
    expect(compiled.querySelector('mat-slider')).toBeTruthy();
  });
});

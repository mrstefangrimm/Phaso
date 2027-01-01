import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LungComponent } from './lung.component';
import { LungService } from './lung.service';
import { LungEngine3dService } from './lungengine3d.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MatSidenavModule } from '@angular/material/sidenav';
import { BASE_URL, PROD_MODE } from '../shared/tokens';
import { GatingEngine3dService } from '../shared/ui/gatingengine3d.service';

describe('LungComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MatSidenavModule, LungComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: BASE_URL, useValue: '/api' },
        { provide: PROD_MODE, useValue: false },
        LungService,
      ],
    })
      .overrideComponent(LungComponent, {
        set: {
          providers: [
            {
              provide: LungEngine3dService,
              useValue: {
                createScene: vi.fn(),
                animate: vi.fn(),
                requestRender: vi.fn(),
                setTransparent: vi.fn(),
                ngOnDestroy: vi.fn(),
              },
            },
            {
              provide: GatingEngine3dService,
              useValue: {
                createScene: vi.fn(),
                animate: vi.fn(),
                requestRender: vi.fn(),
                setTransparent: vi.fn(),
                ngOnDestroy: vi.fn(),
              },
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
});

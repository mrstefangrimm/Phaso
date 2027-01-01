import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LnrComponent } from './lnr.component';
import { LnrService } from './lnr.service';
import { LnrEngine3dService } from './lnrengine3d.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MatSidenavModule } from '@angular/material/sidenav';

describe('LnrComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MatSidenavModule, LnrComponent],
      providers: [provideZonelessChangeDetection(), LnrService],
    })
      .overrideComponent(LnrComponent, {
        set: {
          providers: [
            {
              provide: LnrEngine3dService,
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
    const fixture = TestBed.createComponent(LnrComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });
});

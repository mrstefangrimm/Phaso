import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NotLoadedObject } from 'threeobject';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BASE_URL } from '../tokens';
import { LnrEngine3dService } from '../../lnr/lnrengine3d.service';
import { LiverEngine3dService } from '../../liver/liverengine3d.service';
import { LungEngine3dService } from '../../lung/lungengine3d.service';
import { IsocalEngine3dService } from '../../isocal/isocalengine3d.service';
import { MarkerEngine3dService } from '../../marker/markerengine3d.service';
import { GatingEngine3dService } from './gatingengine3d.service';

describe('Phaso 3D Engine Services', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: BASE_URL, useValue: '/' },
        LnrEngine3dService,
        LiverEngine3dService,
        LungEngine3dService,
        IsocalEngine3dService,
        MarkerEngine3dService,
        GatingEngine3dService,
      ],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('initializes LnrEngine3dService LoadableObject fields to NotLoadedObject', () => {
    const service = TestBed.inject(LnrEngine3dService);
    const fields = [
      service.groupStaticCoverBlue,
      service.groupStaticCoverSilver,
      service.groupCarriageSilver,
      service.groupCarriageBlue,
      service.groupCarriageGold,
      service.groupCarriageAnthracite,
      service.groupServoArmGold,
      service.groupServoArmSilver,
      service.groupServoArmAnthracite,
      service.groupServoArmBlue,
      service.groupRotationWhite,
      service.groupRotationWood,
      service.groupRotationBlue,
      service.groupRotationSilver,
      service.groupExtensionArm,
    ];
    for (const field of fields) {
      expect(field).toBeInstanceOf(NotLoadedObject);
      expect(() => field.setVisible(true)).not.toThrow();
    }
    expect(() => service.ngOnDestroy()).not.toThrow();
  });

  it('initializes LiverEngine3dService LoadableObject fields to NotLoadedObject', () => {
    const service = TestBed.inject(LiverEngine3dService);
    const fields = [
      service.body,
      service.bodyInsertCenter,
      service.bodyInsertBack,
      service.cylinderLeft,
      service.cylinderLeftCylinder,
      service.cylinderLeftInsertCenter,
      service.cylinderLeftInsertBack,
      service.cylinderLeftMarkers,
      service.cylinderRight,
      service.cylinderRightCylinderCenter,
      service.cylinderRightCylinderBack,
      service.cylinderRightInsertCenter,
      service.cylinderRightInsertBack,
    ];
    for (const field of fields) {
      expect(field).toBeInstanceOf(NotLoadedObject);
      expect(() => field.setVisible(true)).not.toThrow();
    }
    expect(() => service.ngOnDestroy()).not.toThrow();
  });

  it('initializes LungEngine3dService LoadableObject fields to NotLoadedObject', () => {
    const service = TestBed.inject(LungEngine3dService);
    const fields = [
      service.chest,
      service.skeleton,
      service.lungRight,
      service.lungLeft,
      service.lungLeftInsert,
      service.upperCylinder,
      service.lowerCylinder,
      service.target,
      service.secondTarget,
    ];
    for (const field of fields) {
      expect(field).toBeInstanceOf(NotLoadedObject);
      expect(() => field.setVisible(true)).not.toThrow();
    }
    expect(() => service.ngOnDestroy()).not.toThrow();
  });

  it('initializes IsocalEngine3dService LoadableObject fields to NotLoadedObject', () => {
    const service = TestBed.inject(IsocalEngine3dService);
    const fields = [service.drum, service.markers, service.couch];
    for (const field of fields) {
      expect(field).toBeInstanceOf(NotLoadedObject);
      expect(() => field.setVisible(true)).not.toThrow();
    }
    expect(() => service.ngOnDestroy()).not.toThrow();
  });

  it('initializes MarkerEngine3dService LoadableObject fields to NotLoadedObject', () => {
    const service = TestBed.inject(MarkerEngine3dService);
    expect(service.bodyRigidMarkers).toBeInstanceOf(NotLoadedObject);
    expect(() => service.bodyRigidMarkers.setVisible(true)).not.toThrow();
    expect(() => service.ngOnDestroy()).not.toThrow();
  });

  it('initializes GatingEngine3dService and does not register a window resize listener', () => {
    const service = TestBed.inject(GatingEngine3dService);
    expect(service.gatingPlatform).toBeInstanceOf(NotLoadedObject);
    expect(() => service.gatingPlatform.setVisible(true)).not.toThrow();

    const addListenerSpy = vi.spyOn(window, 'addEventListener');
    service.animate();
    expect(addListenerSpy).not.toHaveBeenCalledWith('resize', expect.anything());
    expect(() => service.ngOnDestroy()).not.toThrow();
  });
});

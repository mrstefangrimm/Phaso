// Copyright (c) 2021-2023 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//
import * as THREE from 'three';
import { Vector3 } from 'three';
import { ElementRef, Injectable, NgZone, OnDestroy, inject } from '@angular/core';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LoadableObject, NotLoadedObject } from 'threeobject';
import { BASE_URL } from '../shared/tokens';
import { GroupEntry, GroupLoadConfig, loadOrReuseGroup } from '../shared/ui/loadgroup.helper';

@Injectable()
export class LnrEngine3dService implements OnDestroy {
  private ngZone = inject(NgZone);
  private readonly baseUrl = inject(BASE_URL);

  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private scene: THREE.Scene;
  private controls: OrbitControls;
  private frameId: number | null = null;
  private renderScheduled = false;

  private readonly onDomContentLoaded = () => this.requestRender();
  private readonly onControlsChange = () => this.requestRender();

  private meshes: THREE.Object3D[] = [];
  private groups: GroupEntry[] = [];
  private materials: THREE.Material[] = [];
  private destroyed = false;

  private backGround: THREE.Color | null = null;
  private backGroundXray: THREE.Color | null = null;

  private materialBlue: THREE.Material;
  private materialWhite: THREE.Material;
  private materialAnthracite: THREE.Material;
  private materialSilver: THREE.Material;
  private materialGold: THREE.Material;
  private materialWood: THREE.Material;
  private materialXray: THREE.Material;

  private groupStaticBaseSilver: LoadableObject = new NotLoadedObject();
  private groupStaticBaseGold: LoadableObject = new NotLoadedObject();
  private groupStaticBaseAnthracite: LoadableObject = new NotLoadedObject();
  private groupStaticBaseBlue: LoadableObject = new NotLoadedObject();
  groupStaticCoverBlue: LoadableObject = new NotLoadedObject();
  groupStaticCoverSilver: LoadableObject = new NotLoadedObject();
  groupCarriageSilver: LoadableObject = new NotLoadedObject();
  groupCarriageBlue: LoadableObject = new NotLoadedObject();
  groupCarriageGold: LoadableObject = new NotLoadedObject();
  groupCarriageAnthracite: LoadableObject = new NotLoadedObject();
  groupServoArmGold: LoadableObject = new NotLoadedObject();
  groupServoArmSilver: LoadableObject = new NotLoadedObject();
  groupServoArmAnthracite: LoadableObject = new NotLoadedObject();
  groupServoArmBlue: LoadableObject = new NotLoadedObject();
  groupRotationWhite: LoadableObject = new NotLoadedObject();
  groupRotationWood: LoadableObject = new NotLoadedObject();
  groupRotationBlue: LoadableObject = new NotLoadedObject();
  groupRotationSilver: LoadableObject = new NotLoadedObject();
  groupExtensionArm: LoadableObject = new NotLoadedObject();

  public constructor() {
    console.info(LnrEngine3dService.name, 'constructor', 'base url', this.baseUrl);
  }

  ngOnDestroy() {
    console.info(LnrEngine3dService.name, 'ngOnDestroy');
    this.destroyed = true;
    if (this.frameId != null) {
      cancelAnimationFrame(this.frameId);
    }
    this.frameId = null;
    this.renderScheduled = false;
    window.removeEventListener('DOMContentLoaded', this.onDomContentLoaded);
    this.controls?.removeEventListener('change', this.onControlsChange);
    this.controls?.dispose();
    this.meshes.forEach((m) => this.scene?.remove(m));
    this.meshes = [];
    this.materials.forEach((m) => m.dispose());
    this.materials = [];
    this.groups.forEach((g) => g.object.dispose());
    this.groups = [];
    this.renderer?.dispose();
  }

  createScene(canvas: ElementRef<HTMLCanvasElement>, width: number, height: number) {
    console.info(LnrEngine3dService.name, 'createScene');
    this.destroyed = false;

    // The first step is to get the reference of the canvas element from our HTML document
    this.canvas = canvas.nativeElement;

    const w = width;
    const h = height;
    console.debug(w, h);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.5; // < 1 to darken
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);

    // create the scene
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(75, w / h, 0.1, 500);
    this.camera.position.set(100, 150, 150);
    this.scene.add(this.camera);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.minDistance = 0;
    this.controls.maxDistance = 500;
    this.controls.addEventListener('change', this.onControlsChange);

    const light = new THREE.PointLight(0xffffff, 8, 0, 0);
    light.position.set(300, -700, 0);
    this.scene.add(light);

    const light2 = new THREE.PointLight(0xffffff, 8, 0, 0);
    light2.position.set(0, 500, 300);
    this.scene.add(light2);

    const hemiLight = new THREE.HemisphereLight();
    this.scene.add(hemiLight);

    // var light3 = new THREE.AmbientLight(0xffffff);
    // this.scene.add(light3);

    this.backGround = null;
    this.backGroundXray = null;

    this.materialBlue = new THREE.MeshStandardMaterial({
      color: 0x0000ff,
      roughness: 0.5,
    });
    this.materialWhite = new THREE.MeshStandardMaterial({
      color: 0xffffff,
    });
    this.materialAnthracite = new THREE.MeshStandardMaterial({
      color: 0x383e42,
      roughness: 0.5,
    });
    this.materialSilver = new THREE.MeshStandardMaterial({
      color: 0xaaa9ad,
      roughness: 0.5,
      metalness: 1.0,
    });
    this.materialGold = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      roughness: 0.5,
      metalness: 1.0,
    });
    this.materialWood = new THREE.MeshStandardMaterial({
      color: 0xba8c63,
      roughness: 0.5,
    });
    this.materialXray = new THREE.MeshPhysicalMaterial({
      color: 0x0000ff,
      metalness: 0,
      roughness: 0,
      alphaTest: 0.5,
      depthWrite: false,
      transmission: 0.6,
      opacity: 0.5,
      transparent: true,
    });
    this.materials = [
      this.materialBlue,
      this.materialWhite,
      this.materialAnthracite,
      this.materialSilver,
      this.materialGold,
      this.materialWood,
      this.materialXray,
    ];
    this.groups = [];

    const originOffset = new Vector3(0, 0, 0);
    const servoArmOrigin = new Vector3(10.14, -46.93, 0);
    const rotationOrigin = new Vector3(8.43, 0, -19);
    const extensionArmOrigin = new Vector3(0.65, 2.41, 0);

    const groupConfigs: GroupLoadConfig[] = [
      {
        current: this.groupStaticCoverBlue,
        origin: originOffset,
        position: originOffset,
        material: this.materialBlue,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupStaticCoverBlue.obj',
        visible: false,
        label: 'cover',
        assign: (obj) => (this.groupStaticCoverBlue = obj),
      },
      {
        current: this.groupStaticCoverSilver,
        origin: originOffset,
        position: originOffset,
        material: this.materialSilver,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupStaticCoverSilver.obj',
        visible: false,
        label: 'cover',
        assign: (obj) => (this.groupStaticCoverSilver = obj),
      },
      {
        current: this.groupStaticBaseSilver,
        origin: originOffset,
        position: originOffset,
        material: this.materialSilver,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupStaticBaseSilver.obj',
        label: 'base',
        assign: (obj) => (this.groupStaticBaseSilver = obj),
      },
      {
        current: this.groupStaticBaseGold,
        origin: originOffset,
        position: originOffset,
        material: this.materialGold,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupStaticBaseGold.obj',
        label: 'base',
        assign: (obj) => (this.groupStaticBaseGold = obj),
      },
      {
        current: this.groupStaticBaseAnthracite,
        origin: originOffset,
        position: originOffset,
        material: this.materialAnthracite,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupStaticBaseAnthracite.obj',
        label: 'base',
        assign: (obj) => (this.groupStaticBaseAnthracite = obj),
      },
      {
        current: this.groupStaticBaseBlue,
        origin: originOffset,
        position: originOffset,
        material: this.materialBlue,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupStaticBaseBlue.obj',
        label: 'base',
        assign: (obj) => (this.groupStaticBaseBlue = obj),
      },
      {
        current: this.groupCarriageSilver,
        origin: originOffset,
        position: originOffset,
        material: this.materialSilver,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupCarriageSilver.obj',
        label: 'carriage',
        assign: (obj) => (this.groupCarriageSilver = obj),
      },
      {
        current: this.groupCarriageBlue,
        origin: originOffset,
        position: originOffset,
        material: this.materialBlue,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupCarriageBlue.obj',
        label: 'carriage',
        assign: (obj) => (this.groupCarriageBlue = obj),
      },
      {
        current: this.groupCarriageGold,
        origin: originOffset,
        position: originOffset,
        material: this.materialGold,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupCarriageGold.obj',
        label: 'carriage',
        assign: (obj) => (this.groupCarriageGold = obj),
      },
      {
        current: this.groupCarriageAnthracite,
        origin: originOffset,
        position: originOffset,
        material: this.materialAnthracite,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupCarriageAnthracite.obj',
        label: 'carriage',
        assign: (obj) => (this.groupCarriageAnthracite = obj),
      },
      {
        current: this.groupServoArmGold,
        origin: servoArmOrigin,
        position: originOffset,
        material: this.materialGold,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupServoArmGold.obj',
        label: 'servo',
        assign: (obj) => (this.groupServoArmGold = obj),
      },
      {
        current: this.groupServoArmSilver,
        origin: servoArmOrigin,
        position: originOffset,
        material: this.materialSilver,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupServoArmSilver.obj',
        label: 'servo',
        assign: (obj) => (this.groupServoArmSilver = obj),
      },
      {
        current: this.groupServoArmAnthracite,
        origin: servoArmOrigin,
        position: originOffset,
        material: this.materialAnthracite,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupServoArmAnthracite.obj',
        label: 'servo',
        assign: (obj) => (this.groupServoArmAnthracite = obj),
      },
      {
        current: this.groupServoArmBlue,
        origin: servoArmOrigin,
        position: originOffset,
        material: this.materialBlue,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupServoArmBlue.obj',
        label: 'servo',
        assign: (obj) => (this.groupServoArmBlue = obj),
      },
      {
        current: this.groupRotationWhite,
        origin: rotationOrigin,
        position: originOffset,
        material: this.materialWhite,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupRotationWhite.obj',
        label: 'rotation group',
        assign: (obj) => (this.groupRotationWhite = obj),
      },
      {
        current: this.groupRotationWood,
        origin: rotationOrigin,
        position: originOffset,
        material: this.materialWood,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupRotationWood.obj',
        label: 'rotation group',
        assign: (obj) => (this.groupRotationWood = obj),
      },
      {
        current: this.groupRotationBlue,
        origin: rotationOrigin,
        position: originOffset,
        material: this.materialBlue,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupRotationBlue.obj',
        label: 'rotation group',
        assign: (obj) => (this.groupRotationBlue = obj),
      },
      {
        current: this.groupRotationSilver,
        origin: rotationOrigin,
        position: originOffset,
        material: this.materialSilver,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupRotationSilver.obj',
        label: 'rotation group',
        assign: (obj) => (this.groupRotationSilver = obj),
      },
      {
        current: this.groupExtensionArm,
        origin: extensionArmOrigin,
        position: originOffset,
        material: this.materialBlue,
        xrayMaterial: this.materialXray,
        assetUrl: this.baseUrl + 'assets/LnR-VirmsGroupExtensionArm.obj',
        label: 'extension arm',
        assign: (obj) => (this.groupExtensionArm = obj),
      },
    ];

    for (const cfg of groupConfigs) {
      void loadOrReuseGroup(
        this.scene,
        this.meshes,
        this.groups,
        () => this.destroyed,
        LnrEngine3dService.name,
        cfg,
        () => this.requestRender(),
      );
    }
  }

  setSize(width: number, height: number) {
    if (this.camera && height > 0) {
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
    }
    this.renderer?.setSize(width, height, true);
    this.requestRender();
  }

  animate() {
    console.debug(LnrEngine3dService.name, 'animate');

    // Run outside angular zones, because it could trigger heavy changeDetection cycles.
    this.ngZone.runOutsideAngular(() => {
      if (document.readyState !== 'loading') {
        this.requestRender();
      } else {
        window.addEventListener('DOMContentLoaded', this.onDomContentLoaded);
      }
    });
  }

  requestRender() {
    if (this.renderScheduled || !this.renderer || !this.scene || !this.camera) {
      return;
    }
    this.renderScheduled = true;
    this.ngZone.runOutsideAngular(() => {
      this.frameId = requestAnimationFrame(() => {
        this.renderScheduled = false;
        this.frameId = null;
        this.renderer.render(this.scene, this.camera);
      });
    });
  }

  setTransparent(transparent: boolean) {
    console.info(LnrEngine3dService.name, 'setTransparent', transparent);
    this.scene.background = transparent ? this.backGroundXray : this.backGround;
    for (const { object, material, xrayMaterial } of this.groups) {
      object.setMaterial(transparent ? xrayMaterial : material);
    }
    this.requestRender();
  }
}

// Copyright (c) 2021-2023 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//
import * as THREE from 'three';
import { Vector3 } from 'three';
import { ElementRef, Injectable, NgZone, OnDestroy, inject } from '@angular/core';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LoadableObject, LoadedObject, NotLoadedObject, ThreeObject } from 'threeobject';
import { BASE_URL } from '../shared/tokens';

@Injectable()
export class MarkerEngine3dService implements OnDestroy {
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
  private destroyed = false;

  private backGround: THREE.Color | null = null;
  private backGroundXray: THREE.Color | null = null;
  private materialTissue: THREE.Material;
  private woodTexture: THREE.CanvasTexture | null = null;
  private materialTissueBodyXray: THREE.Material;
  private materialTissueCylinderXray: THREE.Material;
  private materialMarker: THREE.Material;
  private materialMarkerXray: THREE.Material;
  private materialGraphite: THREE.Material;
  private materialGraphiteXray: THREE.Material;

  body: ThreeObject;
  bodyRigidMarkers: LoadableObject = new NotLoadedObject();

  // TODO - target was added for testing, please remove
  //target: LoadableObject

  cylinderLeftUpper: ThreeObject;
  markerLeftUpper: ThreeObject;
  cylinderLeftLower: ThreeObject;
  markerLeftLower: ThreeObject;
  cylinderRightUpper: ThreeObject;
  markerRightUpper: ThreeObject;
  cylinderRightLower: ThreeObject;
  markerRightLower: ThreeObject;

  public constructor() {
    console.info(MarkerEngine3dService.name, 'constructor', 'base url', this.baseUrl);
  }

  ngOnDestroy() {
    console.info(MarkerEngine3dService.name, 'ngOnDestroy');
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
    this.materialTissue?.dispose();
    this.woodTexture?.dispose();
    this.materialTissueBodyXray?.dispose();
    this.materialTissueCylinderXray?.dispose();
    this.materialMarker?.dispose();
    this.materialMarkerXray?.dispose();
    this.materialGraphite?.dispose();
    this.materialGraphiteXray?.dispose();
    this.cylinderLeftUpper?.dispose();
    this.markerLeftUpper?.dispose();
    this.cylinderLeftLower?.dispose();
    this.markerLeftLower?.dispose();
    this.cylinderRightUpper?.dispose();
    this.markerRightUpper?.dispose();
    this.cylinderRightLower?.dispose();
    this.markerRightLower?.dispose();
    this.renderer?.dispose();
  }

  createScene(canvas: ElementRef<HTMLCanvasElement>, width: number, height: number) {
    console.info(MarkerEngine3dService.name, 'createScene');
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
    this.renderer.toneMappingExposure = 1; // < 1 to darken
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);

    // create the scene
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(30, w / h, 1, 3000);
    this.camera.position.set(300, 300, -300);
    this.scene.add(this.camera);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.minDistance = 0;
    this.controls.maxDistance = 2000;
    this.controls.addEventListener('change', this.onControlsChange);

    //var axesHelper = new THREE.AxesHelper(50)
    //this.scene.add(axesHelper)

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x8d6e53, 0.9);
    this.scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff6ea, 1.4);
    dirLight.position.set(200, 300, -250);
    this.scene.add(dirLight);

    this.backGround = null;
    this.backGroundXray = new THREE.Color(0x000000);
    this.materialMarker = new THREE.MeshStandardMaterial({
      color: 0xffd740,
      metalness: 0.55,
      roughness: 0.25,
      emissive: 0x7a5400,
      transparent: false,
    });
    this.materialMarkerXray = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: false,
    });
    this.materialGraphite = new THREE.MeshStandardMaterial({
      color: 0x3b3d42,
      metalness: 0.45,
      roughness: 0.42,
      transparent: false,
    });
    this.materialGraphiteXray = new THREE.MeshBasicMaterial({
      color: 0xb0b0b0,
      opacity: 0.82,
      transparent: true,
      depthWrite: false,
    });

    this.woodTexture = this.createWoodTexture();
    this.materialTissue = new THREE.MeshPhysicalMaterial({
      color: this.woodTexture ? 0xffffff : 0xc89468,
      map: this.woodTexture,
      bumpMap: this.woodTexture,
      bumpScale: 0.35,
      metalness: 0,
      roughness: 0.92,
      specularIntensity: 0,
      depthWrite: false,
      opacity: 0.45,
      transparent: true,
    });

    this.materialTissueBodyXray = new THREE.MeshBasicMaterial({
      color: 0x787878,
      opacity: 0.55,
      transparent: true,
      depthWrite: false,
    });

    this.materialTissueCylinderXray = new THREE.MeshBasicMaterial({
      color: 0x484848,
      opacity: 0.35,
      transparent: true,
      depthWrite: false,
    });

    this.body = new ThreeObject();
    this.body.fromWorldToLocalOrigin = new Vector3(0, 0, 0);
    this.body.position = new Vector3(0, 0, 0);
    this.body.geometry = new THREE.BoxGeometry(118, 142, 96);
    this.body.material = this.materialTissue;
    void this.buildThreeObject(this.body);

    this.cylinderLeftUpper = new ThreeObject();
    this.cylinderLeftUpper.fromWorldToLocalOrigin = new Vector3(-25, 25, 0);
    this.cylinderLeftUpper.position = new Vector3(0, 0, 0);
    this.cylinderLeftUpper.geometry = new THREE.CylinderGeometry(15, 15, 96, 32);
    this.cylinderLeftUpper.geometry.rotateX(Math.PI / 2);
    this.cylinderLeftUpper.material = this.materialTissue;
    void this.buildThreeObject(this.cylinderLeftUpper);

    this.markerLeftUpper = new ThreeObject();
    this.markerLeftUpper.fromWorldToLocalOrigin = new Vector3(-25, 25, 0);
    this.markerLeftUpper.position = new Vector3(10.606, -10.606, 2);
    this.markerLeftUpper.geometry = new THREE.CylinderGeometry(1, 1, 8, 32);
    this.markerLeftUpper.geometry.rotateX(Math.PI / 2);
    this.markerLeftUpper.material = this.materialMarker;
    void this.buildThreeObject(this.markerLeftUpper);

    this.cylinderLeftLower = new ThreeObject();
    this.cylinderLeftLower.fromWorldToLocalOrigin = new Vector3(-25, -25, 0);
    this.cylinderLeftLower.position = new Vector3(0, 0, 0);
    this.cylinderLeftLower.geometry = new THREE.CylinderGeometry(15, 15, 96, 32);
    this.cylinderLeftLower.geometry.rotateX(Math.PI / 2);
    this.cylinderLeftLower.material = this.materialTissue;
    void this.buildThreeObject(this.cylinderLeftLower);

    this.markerLeftLower = new ThreeObject();
    this.markerLeftLower.fromWorldToLocalOrigin = new Vector3(-25, -25, 0);
    this.markerLeftLower.position = new Vector3(10.606, 10.606, 22);
    this.markerLeftLower.geometry = new THREE.CylinderGeometry(1, 1, 8, 32);
    this.markerLeftLower.geometry.rotateX(Math.PI / 2);
    this.markerLeftLower.material = this.materialMarker;
    void this.buildThreeObject(this.markerLeftLower);

    this.cylinderRightUpper = new ThreeObject();
    this.cylinderRightUpper.fromWorldToLocalOrigin = new Vector3(25, 25, 0);
    this.cylinderRightUpper.position = new Vector3(0, 0, 0);
    this.cylinderRightUpper.geometry = new THREE.CylinderGeometry(15, 15, 96, 32);
    this.cylinderRightUpper.geometry.rotateX(Math.PI / 2);
    this.cylinderRightUpper.material = this.materialTissue;
    void this.buildThreeObject(this.cylinderRightUpper);

    this.markerRightUpper = new ThreeObject();
    this.markerRightUpper.fromWorldToLocalOrigin = new Vector3(25, 25, 0);
    this.markerRightUpper.position = new Vector3(-10.606, -10.606, -18);
    this.markerRightUpper.geometry = new THREE.CylinderGeometry(1, 1, 8, 32);
    this.markerRightUpper.geometry.rotateX(Math.PI / 2);
    this.markerRightUpper.material = this.materialMarker;
    void this.buildThreeObject(this.markerRightUpper);

    this.cylinderRightLower = new ThreeObject();
    this.cylinderRightLower.fromWorldToLocalOrigin = new Vector3(25, -25, 0);
    this.cylinderRightLower.position = new Vector3(0, 0, 0);
    this.cylinderRightLower.geometry = new THREE.CylinderGeometry(15, 15, 96, 32);
    this.cylinderRightLower.geometry.rotateX(Math.PI / 2);
    this.cylinderRightLower.material = this.materialTissue;
    void this.buildThreeObject(this.cylinderRightLower);

    this.markerRightLower = new ThreeObject();
    this.markerRightLower.fromWorldToLocalOrigin = new Vector3(25, -25, 0);
    this.markerRightLower.position = new Vector3(-10.606, 10.606, -2);
    this.markerRightLower.geometry = new THREE.CylinderGeometry(1, 1, 8, 32);
    this.markerRightLower.geometry.rotateX(Math.PI / 2);
    this.markerRightLower.material = this.materialMarker;
    void this.buildThreeObject(this.markerRightLower);

    const cadDirection = new Vector3(0, -1, 0);
    void this.loadBodyRigidMarkers(cadDirection);
  }

  private createWoodTexture(): THREE.CanvasTexture | null {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return null;
    }

    // Warm natural wood base
    ctx.fillStyle = '#c89468';
    ctx.fillRect(0, 0, size, size);

    // Subtle growth-ring bands and longitudinal wood fibers
    for (let y = 0; y < size; y++) {
      const ring = Math.sin(y * 0.12 + Math.sin(y * 0.035) * 2.5);
      const fiber = Math.sin(y * 0.85) * 0.35 + Math.cos(y * 1.9) * 0.2;
      const tone = ring * 0.65 + fiber * 0.35;

      if (tone > 0) {
        ctx.fillStyle = `rgba(222, 180, 138, ${(tone * 0.22).toFixed(3)})`;
      } else {
        ctx.fillStyle = `rgba(138, 90, 52, ${(-tone * 0.24).toFixed(3)})`;
      }
      ctx.fillRect(0, y, size, 1);
    }

    // Fine longitudinal streaks for natural grain variation
    for (let i = 0; i < 60; i++) {
      const y = (i * 4.3) % size;
      const x = (i * 37) % size;
      const length = 40 + ((i * 23) % 90);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 82, 46, 0.14)' : 'rgba(230, 192, 152, 0.12)';
      ctx.fillRect(x, y, length, 1);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private async buildThreeObject(target: ThreeObject): Promise<void> {
    const object3d = await target.build();
    if (this.destroyed) {
      return;
    }
    this.scene.add(object3d);
    this.requestRender();
    this.meshes.push(object3d);
  }

  private async loadBodyRigidMarkers(cadDirection: Vector3): Promise<void> {
    try {
      const existing = await LoadedObject.tryAdd(this.bodyRigidMarkers);
      if (this.destroyed) {
        return;
      }
      this.scene.add(existing);
    } catch {
      this.bodyRigidMarkers = new LoadedObject();
      this.bodyRigidMarkers.origin = new Vector3(0, 0, 0);
      this.bodyRigidMarkers.directionVector = cadDirection;
      this.bodyRigidMarkers.position = new Vector3(0, 0, 0);
      this.bodyRigidMarkers.material = this.materialGraphite;
      try {
        const object3d = await this.bodyRigidMarkers.load(
          this.baseUrl + 'assets/Gris5A-BodyRigidMarkers.obj',
        );
        if (this.destroyed) {
          this.bodyRigidMarkers.dispose();
          return;
        }
        this.scene.add(object3d);
        this.requestRender();
        this.meshes.push(object3d);
      } catch {
        this.bodyRigidMarkers = new NotLoadedObject();
        // prettier-ignore
        console.warn(MarkerEngine3dService.name, 'createScene', 'rigid markers are not shown');
      }
    }

    //LoadedObject.tryAdd(this.target).subscribe(existing => this.scene.add(existing),
    //  () => {
    //    this.target = new LoadedObject()
    //    this.target.origin = new Vector3(-35.2, 0, -45)
    //    this.target.directionVector = cadDirection
    //    this.target.position = new Vector3(-35.2 + 25, -45 + 25, 0)
    //    this.target.material = this.materialMarker
    //    this.target.load(this.baseUrl + 'assets/No3-LungLeftUpperCylinderInsert.obj').subscribe(
    //      object3d => {
    //        this.scene.add(object3d)
    //        this.meshes.push(object3d)
    //      },
    //      () => {
    //        this.target = new NotLoadedObject()
    //        console.warn(MarkerEngine3dService.name, "createScene", "primary target is not shown")
    //      })
    //  })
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
    console.debug(MarkerEngine3dService.name, 'animate');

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

  setXray(xray: boolean) {
    console.info(MarkerEngine3dService.name, 'setXray', xray);
    if (xray) {
      this.scene.background = this.backGroundXray;

      this.body.setMaterial(this.materialTissueBodyXray);
      this.bodyRigidMarkers.setMaterial(this.materialGraphiteXray);

      this.cylinderLeftUpper.setMaterial(this.materialTissueCylinderXray);
      this.cylinderLeftLower.setMaterial(this.materialTissueCylinderXray);
      this.cylinderRightUpper.setMaterial(this.materialTissueCylinderXray);
      this.cylinderRightLower.setMaterial(this.materialTissueCylinderXray);

      this.markerLeftUpper.setMaterial(this.materialMarkerXray);
      this.markerLeftLower.setMaterial(this.materialMarkerXray);
      this.markerRightUpper.setMaterial(this.materialMarkerXray);
      this.markerRightLower.setMaterial(this.materialMarkerXray);
    } else {
      this.scene.background = this.backGround;

      this.body.setMaterial(this.materialTissue);
      this.bodyRigidMarkers.setMaterial(this.materialGraphite);

      this.cylinderLeftUpper.setMaterial(this.materialTissue);
      this.cylinderLeftLower.setMaterial(this.materialTissue);
      this.cylinderRightUpper.setMaterial(this.materialTissue);
      this.cylinderRightLower.setMaterial(this.materialTissue);

      this.markerLeftUpper.setMaterial(this.materialMarker);
      this.markerLeftLower.setMaterial(this.materialMarker);
      this.markerRightUpper.setMaterial(this.materialMarker);
      this.markerRightLower.setMaterial(this.materialMarker);
    }
    this.requestRender();
  }
}

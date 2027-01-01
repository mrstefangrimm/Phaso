// Copyright (c) 2021-2023 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//
import * as THREE from 'three';
import { Vector3 } from 'three';
import { ElementRef, Injectable, NgZone, OnDestroy, inject } from '@angular/core';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Subscription } from 'rxjs';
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

  private readonly onResize = () => this.resize();
  private readonly onDomContentLoaded = () => this.requestRender();
  private readonly onControlsChange = () => this.requestRender();

  private meshes: THREE.Object3D[] = [];
  private subscriptions = new Subscription();

  private backGround: THREE.Color | null = null;
  private backGroundXray: THREE.Color | null = null;
  private materialTissue: THREE.Material;
  private materialTissueBodyXray: THREE.Material;
  private materialTissueCylinderXray: THREE.Material;
  private materialMarker: THREE.Material;
  private materialMarkerXray: THREE.Material;
  private materialGraphite: THREE.Material;
  private materialGraphiteXray: THREE.Material;

  body: ThreeObject;
  bodyRigidMarkers: LoadableObject;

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
    if (this.frameId != null) {
      cancelAnimationFrame(this.frameId);
    }
    this.frameId = null;
    this.renderScheduled = false;
    this.subscriptions.unsubscribe();
    this.subscriptions = new Subscription();
    window.removeEventListener('DOMContentLoaded', this.onDomContentLoaded);
    window.removeEventListener('resize', this.onResize);
    this.controls?.removeEventListener('change', this.onControlsChange);
    this.controls?.dispose();
    this.meshes.forEach((m) => this.scene?.remove(m));
    this.meshes = [];
    this.materialTissue?.dispose();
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

    const hemiLight = new THREE.HemisphereLight();
    this.scene.add(hemiLight);

    this.backGround = null;
    this.backGroundXray = new THREE.Color(0x000000);
    this.materialMarker = new THREE.MeshBasicMaterial({ color: 0xffff00, transparent: false });
    this.materialMarkerXray = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: false });
    this.materialGraphite = new THREE.MeshBasicMaterial({
      color: 0xaaaaaa,
      opacity: 0.6,
      transparent: false,
    });
    this.materialGraphiteXray = new THREE.MeshBasicMaterial({
      color: 0x999999,
      opacity: 0.6,
      transparent: false,
    });

    this.materialTissue = new THREE.MeshPhysicalMaterial({
      color: 0xc89d7c,
      metalness: 0,
      roughness: 0,
      alphaTest: 0.5,
      depthWrite: false,
      transmission: 0.6,
      opacity: 1,
      transparent: true,
    });

    this.materialTissueBodyXray = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      opacity: 0.8,
      transparent: true,
    });

    this.materialTissueCylinderXray = new THREE.MeshPhysicalMaterial({
      color: 0x555555,
      metalness: 0,
      roughness: 0,
      alphaTest: 0.5,
      depthWrite: false,
      transmission: 0.7,
      opacity: 0.7,
      transparent: true,
    });

    this.body = new ThreeObject();
    this.body.fromWorldToLocalOrigin = new Vector3(0, 0, 0);
    this.body.position = new Vector3(0, 0, 0);
    this.body.geometry = new THREE.BoxGeometry(118, 142, 96);
    this.body.material = this.materialTissue;
    this.subscriptions.add(
      this.body.build().subscribe((object3d) => {
        this.scene.add(object3d);
              this.requestRender();
        this.meshes.push(object3d);
      }),
    );

    this.cylinderLeftUpper = new ThreeObject();
    this.cylinderLeftUpper.fromWorldToLocalOrigin = new Vector3(-25, 25, 0);
    this.cylinderLeftUpper.position = new Vector3(0, 0, 0);
    this.cylinderLeftUpper.geometry = new THREE.CylinderGeometry(15, 15, 96, 32);
    this.cylinderLeftUpper.geometry.rotateX(Math.PI / 2);
    this.cylinderLeftUpper.material = this.materialTissue;
    this.subscriptions.add(
      this.cylinderLeftUpper.build().subscribe((object3d) => {
        this.scene.add(object3d);
              this.requestRender();
        this.meshes.push(object3d);
      }),
    );

    this.markerLeftUpper = new ThreeObject();
    this.markerLeftUpper.fromWorldToLocalOrigin = new Vector3(-25, 25, 0);
    this.markerLeftUpper.position = new Vector3(10.606, -10.606, 2);
    this.markerLeftUpper.geometry = new THREE.CylinderGeometry(1, 1, 8, 32);
    this.markerLeftUpper.geometry.rotateX(Math.PI / 2);
    this.markerLeftUpper.material = this.materialMarker;
    this.subscriptions.add(
      this.markerLeftUpper.build().subscribe((object3d) => {
        this.scene.add(object3d);
              this.requestRender();
        this.meshes.push(object3d);
      }),
    );

    this.cylinderLeftLower = new ThreeObject();
    this.cylinderLeftLower.fromWorldToLocalOrigin = new Vector3(-25, -25, 0);
    this.cylinderLeftLower.position = new Vector3(0, 0, 0);
    this.cylinderLeftLower.geometry = new THREE.CylinderGeometry(15, 15, 96, 32);
    this.cylinderLeftLower.geometry.rotateX(Math.PI / 2);
    this.cylinderLeftLower.material = this.materialTissue;
    this.subscriptions.add(
      this.cylinderLeftLower.build().subscribe((object3d) => {
        this.scene.add(object3d);
              this.requestRender();
        this.meshes.push(object3d);
      }),
    );

    this.markerLeftLower = new ThreeObject();
    this.markerLeftLower.fromWorldToLocalOrigin = new Vector3(-25, -25, 0);
    this.markerLeftLower.position = new Vector3(10.606, 10.606, 22);
    this.markerLeftLower.geometry = new THREE.CylinderGeometry(1, 1, 8, 32);
    this.markerLeftLower.geometry.rotateX(Math.PI / 2);
    this.markerLeftLower.material = this.materialMarker;
    this.subscriptions.add(
      this.markerLeftLower.build().subscribe((object3d) => {
        this.scene.add(object3d);
              this.requestRender();
        this.meshes.push(object3d);
      }),
    );

    this.cylinderRightUpper = new ThreeObject();
    this.cylinderRightUpper.fromWorldToLocalOrigin = new Vector3(25, 25, 0);
    this.cylinderRightUpper.position = new Vector3(0, 0, 0);
    this.cylinderRightUpper.geometry = new THREE.CylinderGeometry(15, 15, 96, 32);
    this.cylinderRightUpper.geometry.rotateX(Math.PI / 2);
    this.cylinderRightUpper.material = this.materialTissue;
    this.subscriptions.add(
      this.cylinderRightUpper.build().subscribe((object3d) => {
        this.scene.add(object3d);
              this.requestRender();
        this.meshes.push(object3d);
      }),
    );

    this.markerRightUpper = new ThreeObject();
    this.markerRightUpper.fromWorldToLocalOrigin = new Vector3(25, 25, 0);
    this.markerRightUpper.position = new Vector3(-10.606, -10.606, -18);
    this.markerRightUpper.geometry = new THREE.CylinderGeometry(1, 1, 8, 32);
    this.markerRightUpper.geometry.rotateX(Math.PI / 2);
    this.markerRightUpper.material = this.materialMarker;
    this.subscriptions.add(
      this.markerRightUpper.build().subscribe((object3d) => {
        this.scene.add(object3d);
              this.requestRender();
        this.meshes.push(object3d);
      }),
    );

    this.cylinderRightLower = new ThreeObject();
    this.cylinderRightLower.fromWorldToLocalOrigin = new Vector3(25, -25, 0);
    this.cylinderRightLower.position = new Vector3(0, 0, 0);
    this.cylinderRightLower.geometry = new THREE.CylinderGeometry(15, 15, 96, 32);
    this.cylinderRightLower.geometry.rotateX(Math.PI / 2);
    this.cylinderRightLower.material = this.materialTissue;
    this.subscriptions.add(
      this.cylinderRightLower.build().subscribe((object3d) => {
        this.scene.add(object3d);
              this.requestRender();
        this.meshes.push(object3d);
      }),
    );

    this.markerRightLower = new ThreeObject();
    this.markerRightLower.fromWorldToLocalOrigin = new Vector3(25, -25, 0);
    this.markerRightLower.position = new Vector3(-10.606, 10.606, -2);
    this.markerRightLower.geometry = new THREE.CylinderGeometry(1, 1, 8, 32);
    this.markerRightLower.geometry.rotateX(Math.PI / 2);
    this.markerRightLower.material = this.materialMarker;
    this.subscriptions.add(
      this.markerRightLower.build().subscribe((object3d) => {
        this.scene.add(object3d);
              this.requestRender();
        this.meshes.push(object3d);
      }),
    );

    const cadDirection = new Vector3(0, -1, 0);

    LoadedObject.tryAdd(this.bodyRigidMarkers).subscribe(
      (existing) => this.scene.add(existing),
      () => {
        this.bodyRigidMarkers = new LoadedObject();
        this.bodyRigidMarkers.origin = new Vector3(0, 0, 0);
        this.bodyRigidMarkers.directionVector = cadDirection;
        this.bodyRigidMarkers.position = new Vector3(0, 0, 0);
        this.bodyRigidMarkers.material = this.materialGraphite;
        this.subscriptions.add(
          this.bodyRigidMarkers.load(this.baseUrl + 'assets/Gris5A-BodyRigidMarkers.obj').subscribe(
            (object3d) => {
              this.scene.add(object3d);
              this.requestRender();
              this.meshes.push(object3d);
            },
            () => {
              this.bodyRigidMarkers = new NotLoadedObject();
              console.warn(
                MarkerEngine3dService.name,
                'createScene',
                'rigid markers are not shown',
              );
            },
          ),
        );
      },
    );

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
    this.renderer.setSize(width, height, true);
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
      window.addEventListener('resize', this.onResize);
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

  private resize() {
    const w = this.canvas.width;
    const h = this.canvas.width;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(w, h);
    this.requestRender();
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

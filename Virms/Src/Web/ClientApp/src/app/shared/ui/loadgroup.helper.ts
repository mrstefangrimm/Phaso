// Copyright (c) 2021-2023 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//
import * as THREE from 'three';
import { Vector3 } from 'three';
import { LoadableObject, LoadedObject, NotLoadedObject } from 'threeobject';

export interface GroupEntry {
  object: LoadableObject;
  material: THREE.Material;
  xrayMaterial: THREE.Material;
}

export interface GroupLoadConfig {
  current: LoadableObject;
  origin: Vector3;
  position: Vector3;
  material: THREE.Material;
  xrayMaterial: THREE.Material;
  assetUrl: string;
  visible?: boolean;
  label: string;
  assign: (obj: LoadableObject) => void;
}

/** Reuses an already-loaded group or loads it from `assetUrl` and registers it for disposal/xray toggling. */
export async function loadOrReuseGroup(
  scene: THREE.Scene,
  meshes: THREE.Object3D[],
  groups: GroupEntry[],
  isDestroyed: () => boolean,
  serviceName: string,
  config: GroupLoadConfig,
  onLoaded?: () => void,
): Promise<void> {
  try {
    const existing = await LoadedObject.tryAdd(config.current);
    if (isDestroyed()) {
      return;
    }
    scene.add(existing);
    if (config.current) {
      groups.push({
        object: config.current,
        material: config.material,
        xrayMaterial: config.xrayMaterial,
      });
    }
    onLoaded?.();
  } catch {
    const model = LoadedObject.createFromSketchup(config.origin, config.position, config.material);
    config.assign(model);
    try {
      const object3d = await (config.visible === false
        ? model.loadInvisible(config.assetUrl)
        : model.load(config.assetUrl));
      if (isDestroyed()) {
        model.dispose();
        return;
      }
      scene.add(object3d);
      meshes.push(object3d);
      groups.push({
        object: model,
        material: config.material,
        xrayMaterial: config.xrayMaterial,
      });
      onLoaded?.();
    } catch {
      config.assign(new NotLoadedObject());
      console.warn(serviceName, 'createScene', `${config.label} is not shown`);
    }
  }
}

import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

import octaneModel from "../../../assets/car_models/octane_-_rocket_league_car.glb";

// Get the team colour.
function getTeamColour(team) {
  if (team === 0 || team === "0") return "#247bff";
  if (team === 1 || team === "1") return "#ff8a24";

  return null;
}

export default function OctaneModel({ team }) {
  const { scene } = useGLTF(octaneModel);

  // Create an independent model for each car.
  const teamScene = useMemo(() => {
    const clone = scene.clone(true);
    const teamColour = getTeamColour(team);

    if (!teamColour) return clone;

    clone.traverse((object) => {
      if (!object.isMesh) return;

      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];

      const updatedMaterials = materials.map((material) => {
        const clonedMaterial = material.clone();

        // Only change the primary paint material.
        if (clonedMaterial.name === "Octane_Body") {
          clonedMaterial.color.set(teamColour);
        }

        return clonedMaterial;
      });

      object.material = Array.isArray(object.material)
        ? updatedMaterials
        : updatedMaterials[0];
    });

    return clone;
  }, [scene, team]);

  // Find the centre of the model.
  const modelCentre = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const centre = new THREE.Vector3();

    box.getCenter(centre);

    return centre;
  }, [scene]);

  return (
    <group position={[-modelCentre.x, -modelCentre.y, -modelCentre.z]}>
      <primitive object={teamScene} />
    </group>
  );
}

useGLTF.preload(octaneModel);

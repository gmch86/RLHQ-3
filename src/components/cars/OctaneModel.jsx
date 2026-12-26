import { useMemo } from "react";
import { useGLTF, Clone } from "@react-three/drei";
import * as THREE from "three";

// Load the Octane model from the assets folder.
import octaneModel from "../../assets/car_models/octane_-_rocket_league_car.glb";

export default function OctaneModel() {
  const { scene } = useGLTF(octaneModel);

  // Find the centre of the model so its origin is positioned correctly.
  const modelCentre = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const centre = new THREE.Vector3();

    box.getCenter(centre);

    return centre;
  }, [scene]);

  return (
    <group position={[-modelCentre.x, -modelCentre.y, -modelCentre.z]}>
      <Clone object={scene} />
    </group>
  );
}

// Start loading the model before it is first needed.
useGLTF.preload(octaneModel);

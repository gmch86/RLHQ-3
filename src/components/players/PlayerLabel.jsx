import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import * as THREE from "three";

function PlayerLabel3D({
  name,
  boost,
  offsetX,
  offsetY,
  offsetZ,
  nameSize,
  font,
  fontWeight,
  textColor,
  outlineColor,
  outlineWidth,
  barWidth,
  barHeight,
  barColor,
  barBackground,
  nameOffsetY,
  barOffsetY,
  scaleWithCamera,
}) {
  const labelGroupRef = useRef();

  useFrame(({ camera }) => {
    if (!labelGroupRef.current || !scaleWithCamera) return;

    const cameraDistance = camera.position.length();
    const scale = Math.max(2, cameraDistance / 4000);

    labelGroupRef.current.scale.setScalar(scale);
  });

  const boostPercentage = Math.round(
    THREE.MathUtils.clamp(((boost ?? 0) / 255) * 100, 0, 100),
  );

  const filledWidth = barWidth * (boostPercentage / 100);

  return (
    <Billboard position={[offsetX, offsetY, offsetZ]}>
      <group ref={labelGroupRef}>
        <Text
          position={[0, nameOffsetY, 0]}
          font={font}
          fontSize={nameSize}
          fontWeight={fontWeight}
          color={textColor}
          anchorX="center"
          anchorY="bottom"
          outlineWidth={outlineWidth}
          outlineColor={outlineColor}
        >
          {name}
        </Text>

        <mesh position={[0, barOffsetY, 0]}>
          <planeGeometry args={[barWidth, barHeight]} />
          <meshBasicMaterial color={barBackground} depthTest={false} />
        </mesh>

        {filledWidth > 0 && (
          <mesh position={[-barWidth / 2 + filledWidth / 2, barOffsetY, 0.1]}>
            <planeGeometry args={[filledWidth, barHeight]} />
            <meshBasicMaterial color={barColor} depthTest={false} />
          </mesh>
        )}
      </group>
    </Billboard>
  );
}

function PlayerLabel2D({
  name,
  boost,
  offsetX,
  offsetY,
  nameSize,
  fontFamily,
  fontWeight,
  textColor,
  outlineColor,
  outlineWidth,
  barWidth,
  barHeight,
  barColor,
  barBackground,
  nameOffsetY,
  barOffsetY,
  counterRotate,
}) {
  const boostPercentage = Math.round(
    Math.max(0, Math.min(100, ((boost ?? 0) / 255) * 100)),
  );

  const filledWidth = barWidth * (boostPercentage / 100);

  return (
    <g transform={`translate(${offsetX} ${offsetY})`}>
      <g transform={counterRotate ? "rotate(-90)" : undefined}>
        <text
          x="0"
          y={nameOffsetY}
          textAnchor="middle"
          fill={textColor}
          fontSize={nameSize}
          fontFamily={fontFamily}
          fontWeight={fontWeight}
          stroke={outlineColor}
          strokeWidth={outlineWidth}
          paintOrder="stroke"
        >
          {name}
        </text>

        <rect
          x={-barWidth / 2}
          y={barOffsetY}
          width={barWidth}
          height={barHeight}
          fill={barBackground}
        />

        {filledWidth > 0 && (
          <rect
            x={-barWidth / 2}
            y={barOffsetY}
            width={filledWidth}
            height={barHeight}
            fill={barColor}
          />
        )}
      </g>
    </g>
  );
}

export default function PlayerLabel({
  mode = "3d",
  name,
  boost,

  offsetX = 0,
  offsetY = 0,
  offsetZ = 0,

  nameSize = 60,
  font,
  fontFamily = "Arial, sans-serif",
  fontWeight = "bold",
  textColor = "white",
  outlineColor = "black",
  outlineWidth = 3,

  barWidth = 150,
  barHeight = 12,
  barColor = "#c58722",
  barBackground = "#374151",

  nameOffsetY = 8,
  barOffsetY = 0,

  counterRotate = false,
  scaleWithCamera = true,
}) {
  const props = {
    name,
    boost,
    offsetX,
    offsetY,
    offsetZ,
    nameSize,
    font,
    fontFamily,
    fontWeight,
    textColor,
    outlineColor,
    outlineWidth,
    barWidth,
    barHeight,
    barColor,
    barBackground,
    nameOffsetY,
    barOffsetY,
  };

  if (mode === "2d") {
    return <PlayerLabel2D {...props} counterRotate={counterRotate} />;
  }

  return <PlayerLabel3D {...props} scaleWithCamera={scaleWithCamera} />;
}

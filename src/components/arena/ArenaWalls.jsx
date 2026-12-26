export default function ArenaWalls({ geometry }) {
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color="#737d8c"
        side={2}
        transparent
        opacity={0.25}
        depthWrite={false}
      />
    </mesh>
  );
}

export default function Ball({ ball }) {
  if (!ball?.position) {
    return null;
  }

  const { x, y, z } = ball.position;

  return (
    <mesh position={[x, z, y]}>
      <sphereGeometry args={[91.25, 32, 32]} />
      <meshStandardMaterial color="#ffffff" roughness={0.5} />
    </mesh>
  );
}

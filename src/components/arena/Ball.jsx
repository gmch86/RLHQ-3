export default function Ball({ ball }) {
  if (!ball?.position) {
    return null;
  }

  const BALL_RADIUS = 120; // 91.25 default
  const { x, y, z } = ball.position;

  return (
    <mesh position={[x, z, y]}>
      <sphereGeometry args={[BALL_RADIUS, 32, 32]} />
      <meshStandardMaterial color="#ffffff" roughness={0.5} />
    </mesh>
  );
}

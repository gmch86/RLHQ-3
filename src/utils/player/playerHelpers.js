// ==========================================
// PLAYER PHYSICS
// ==========================================

export function getPlayerPosition(frame) {
  return frame?.Data?.rigid_body?.location ?? null;
}

export function getPlayerRotation(frame) {
  return frame?.Data?.rigid_body?.rotation ?? null;
}

export function getPlayerLinearVelocity(frame) {
  return frame?.Data?.rigid_body?.linear_velocity ?? null;
}

export function getPlayerAngularVelocity(frame) {
  return frame?.Data?.rigid_body?.angular_velocity ?? null;
}

export function isPlayerSleeping(frame) {
  return frame?.Data?.rigid_body?.sleeping ?? false;
}

// ==========================================
// PLAYER GAMEPLAY
// ==========================================

export function getPlayerBoost(frame) {
  return frame?.Data?.boost_amount ?? 0;
}

export function isPlayerBoosting(frame) {
  return frame?.Data?.boost_active ?? false;
}

export function isPlayerJumping(frame) {
  return frame?.Data?.jump_active ?? false;
}

export function isPlayerDoubleJumping(frame) {
  return frame?.Data?.double_jump_active ?? false;
}

export function isPlayerDodging(frame) {
  return frame?.Data?.dodge_active ?? false;
}

export function isPlayerPowersliding(frame) {
  return frame?.Data?.powerslide_active ?? false;
}

export function getPlayerCamera(frame) {
  return frame?.Data?.camera ?? null;
}

export interface LoginLockoutPolicy {
  maxFailedAttempts: number;
  lockoutMinutes: number;
}

type LockoutUser = {
  failedLoginAttempts?: number | null;
  lockedUntil?: Date | null;
};

export function isLoginLocked(user: LockoutUser, now = new Date()): boolean {
  return !!user.lockedUntil && user.lockedUntil.getTime() > now.getTime();
}

export function effectiveFailedAttempts(user: LockoutUser, now = new Date()): number {
  if (user.lockedUntil && user.lockedUntil.getTime() <= now.getTime()) return 0;
  return user.failedLoginAttempts ?? 0;
}

export function registerFailedLogin(
  user: LockoutUser,
  policy: LoginLockoutPolicy,
  now = new Date(),
): { failedLoginAttempts: number; lockedUntil: Date | null; locked: boolean } {
  const failedLoginAttempts = effectiveFailedAttempts(user, now) + 1;
  const locked = failedLoginAttempts >= policy.maxFailedAttempts;
  return {
    failedLoginAttempts,
    lockedUntil: locked ? new Date(now.getTime() + policy.lockoutMinutes * 60_000) : null,
    locked,
  };
}

export function clearFailedLogins(): { failedLoginAttempts: number; lockedUntil: null } {
  return { failedLoginAttempts: 0, lockedUntil: null };
}

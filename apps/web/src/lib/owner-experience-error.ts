/** A private owner read failed to establish the same authenticated session. */
export class OwnerExperienceSessionError extends Error {
  constructor() {
    super("Owner session unavailable");
    this.name = "OwnerExperienceSessionError";
  }
}
export function isOwnerExperienceSessionError(error: unknown): boolean {
  return error instanceof OwnerExperienceSessionError;
}

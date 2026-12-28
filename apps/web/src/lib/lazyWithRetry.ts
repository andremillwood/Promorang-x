import { ComponentType, lazy } from "react";

/** Legacy wrapper. Route failures are recovered by the shared explicit boundary. */
export function lazyWithRetry<T extends ComponentType<any>>(
  componentImport: () => Promise<{ default: T }>
) {
  return lazy(componentImport);
}

import { useState } from "react";

/**
 * One request at a time for an explicit action (Jinx write, Bilyoner fill).
 * A disabled button only takes effect after the next render, so two taps in
 * the same frame would both start a request; this gate closes at once. The
 * request's own state (pending, error) stays on its mutation.
 */
export function createSingleFlight() {
  let busy = false;
  return (run: () => Promise<unknown>): boolean => {
    if (busy) return false;
    busy = true;
    const release = () => { busy = false; };
    try {
      run().then(release, release);
    } catch {
      release();
    }
    return true;
  };
}

export function useSingleFlight() {
  const [gate] = useState(createSingleFlight);
  return gate;
}

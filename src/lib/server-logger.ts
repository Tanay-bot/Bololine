// The logger shape the server handlers use. `console` works as-is; tests pass
// spies. Kept in its own module so handlers do not depend on each other.
export type ServerLogger = {
  warn: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
};

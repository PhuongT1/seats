export function inspectorEnabled() {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.DATABASE_MODE === "embedded"
  );
}

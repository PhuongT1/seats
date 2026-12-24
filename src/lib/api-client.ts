export async function send<T>(url: string, data?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: data ? "POST" : "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Please try again.");
  return result;
}
export function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Please try again.";
}

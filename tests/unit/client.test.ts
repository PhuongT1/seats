import { vi, it, expect } from "vitest";
import { createEvent } from "@/features/events/event.api";
const http = vi.hoisted(() => vi.fn());
vi.mock("axios", () => ({
  default: {
    create: () => ({ request: http }),
    isCancel: () => false,
    isAxiosError: () => true,
  },
}));
const submit = () =>
  createEvent({
    title: "Launch",
    startsAt: "2035-12-01T12:00:00Z",
    capacity: 1,
  });
it("unwraps validated data only when status, code and schema agree", async () => {
  const data = { success: true, code: "EVENT_CREATED", data: { id: 5 } };
  http.mockResolvedValueOnce({ status: 201, data });
  expect(await submit()).toEqual({ id: 5 });
  for (const invalid of [
    { status: 200, data },
    { status: 201, data: { ...data, code: "EVENT_FOUND" } },
    { status: 201, data: { ...data, data: { id: "5" } } },
  ]) {
    http.mockResolvedValueOnce(invalid);
    await expect(submit()).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  }
});
it("distinguishes validation, network and timeout without retrying a write", async () => {
  http.mockClear();
  http.mockResolvedValueOnce({
    status: 400,
    data: {
      success: false,
      code: "INVALID_INPUT",
      message: "Invalid",
      fields: { capacity: "Too small" },
    },
  });
  await expect(submit()).rejects.toMatchObject({
    status: 400,
    code: "INVALID_INPUT",
    fields: { capacity: "Too small" },
  });
  http.mockRejectedValueOnce({ code: "ERR_NETWORK" });
  await expect(submit()).rejects.toMatchObject({ code: "NETWORK_ERROR" });
  http.mockRejectedValueOnce({ code: "ECONNABORTED" });
  await expect(submit()).rejects.toMatchObject({ code: "TIMEOUT" });
  expect(http).toHaveBeenCalledTimes(3);
});

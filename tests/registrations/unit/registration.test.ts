import { it, expect, vi } from "vitest";
import {
  registrationWorkflow,
  type LockedQueue,
} from "@/features/registrations/server/registration.workflow";

function fixture() {
  const queue: LockedQueue = {
    capacity: 1,
    startsAt: new Date(1000),
    append: vi.fn(async () => 24),
    countBefore: vi.fn(async () => 3),
    removeOwned: vi.fn(async () => true),
    lastSeat: vi.fn(async () => ({ id: 15, name: "Alex" })),
  };
  const service = registrationWorkflow(
    (_, run) => run(queue),
    () => 999,
  );
  return { queue, ...service };
}
it("checks the cutoff after acquiring the lock and before any write", async () => {
  const { queue, register, cancel } = fixture();
  queue.startsAt = new Date(999);
  await expect(
    register(1, "owner", { name: "Alex", email: "a@example.org" }),
  ).rejects.toMatchObject({ code: "REGISTRATION_CLOSED" });
  await expect(cancel(1, 10, "owner")).rejects.toMatchObject({
    code: "REGISTRATION_CLOSED",
  });
  expect(queue.append).not.toHaveBeenCalled();
  expect(queue.removeOwned).not.toHaveBeenCalled();
});
it("normalizes before inserting and calculates a rank from earlier rows", async () => {
  const { queue, register } = fixture();
  await expect(
    register(1, "owner", { name: " Alex ", email: "A@example.org" }),
  ).resolves.toEqual({ registrationId: 24, position: 3 });
  expect(queue.append).toHaveBeenCalledWith(
    { name: "Alex", email: "a@example.org" },
    "owner",
  );
  expect(queue.countBefore).toHaveBeenCalledWith(24);
});
it("never reports promotion on an unauthorized or waitlisted cancellation", async () => {
  const { queue, cancel } = fixture();
  vi.mocked(queue.removeOwned).mockResolvedValueOnce(false);
  await expect(cancel(1, 10, "other")).rejects.toMatchObject({
    code: "REGISTRATION_NOT_FOUND",
  });
  expect(queue.lastSeat).not.toHaveBeenCalled();
  await expect(cancel(1, 24, "owner")).resolves.toEqual({ promoted: null });
});

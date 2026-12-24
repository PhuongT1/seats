import { db } from "../src/lib/db";
const samples = [
  ["Sunrise Hiking Club", 12, 9],
  ["Vinyl Listening Night", 8, 10],
  ["Clay & Coffee", 10, 6],
  ["Type in Motion", 24, 14],
  ["After Dark Astronomy", 15, 12],
  ["Morning Run Club", 20, 16],
] as const;
const names = [
  "Maya Chen",
  "Luca Rossi",
  "Alex Tran",
  "Nina Patel",
  "Mia Park",
  "Noah Jones",
  "Lily Pham",
  "Ben Carter",
  "Zoe Nguyen",
  "Sam Kim",
  "Mila Le",
  "Ava Huynh",
  "Jules Lee",
  "Leon Wu",
  "Ari Mai",
  "An Do",
];
const archiveTitle = "Sunset Sketch Club";
function sample(
  title: string,
  capacity: number,
  count: number,
  cover: number,
  days: number,
  hour: number,
) {
  const startsAt = new Date();
  startsAt.setUTCDate(startsAt.getUTCDate() + days);
  startsAt.setUTCHours(hour, 30, 0, 0);
  return {
    title,
    startsAt,
    capacity,
    cover,
    registrations: {
      create: names.slice(0, count).map((name, i) => ({
        name,
        email: "guest" + i + "@example.org",
        ownerHash: "sample",
      })),
    },
  };
}
async function seed() {
  await db.$transaction(async (tx) => {
    const existing = await tx.event.count();
    if (!existing) {
      for (const [cover, [title, capacity, count]] of samples.entries()) {
        await tx.event.create({
          data: sample(
            title,
            capacity,
            count,
            cover,
            3 + cover * 2,
            [23, 12, 2, 7, 13, 23][cover],
          ),
        });
      }
    } else {
      // Upgrade only local demo databases with the original seeded registrations.
      if (process.env.DATABASE_MODE !== "embedded") return;
      const seeded = await tx.registration.findFirst({
        where: { ownerHash: "sample", event: { title: samples[0][0] } },
        select: { id: true },
      });
      if (!seeded) return;
    }
    // Give fresh and existing demo databases a second page without resetting bookings.
    const extras = [
      sample(archiveTitle, 8, 6, 0, -2, 10),
      sample("Coffee Tasting", 10, 3, 2, 16, 3),
      sample("Listening Room", 12, 5, 1, 18, 12),
      sample("Weekend Trail Walk", 15, 7, 0, 20, 1),
    ];
    for (const data of extras) {
      if (
        !(await tx.event.findFirst({
          where: { title: data.title },
          select: { id: true },
        }))
      )
        await tx.event.create({ data });
    }
  });
}
seed().finally(() => db.$disconnect());

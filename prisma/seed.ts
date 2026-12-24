import { db } from "../src/lib/db";
const samples = [
  ["Sunrise Hiking Club", 12, 9],
  ["Vinyl Listening Night", 8, 10],
  ["Clay & Coffee", 10, 6],
  ["Type in Motion", 24, 14],
  ["After Dark Astronomy", 15, 12],
  ["Sunday Run Club", 20, 16],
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
async function seed() {
  if (await db.event.count()) return;
  await db.$transaction(
    samples.map(([title, capacity, count], cover) => {
      const startsAt = new Date();
      startsAt.setUTCDate(startsAt.getUTCDate() + 3 + cover * 2);
      startsAt.setUTCHours([23, 12, 2, 7, 13, 23][cover], 30, 0, 0);
      return db.event.create({
        data: {
          title,
          startsAt,
          capacity,
          cover,
          registrations: {
            create: names
              .slice(0, count)
              .map((name, i) => ({
                name,
                email: "guest" + i + "@example.org",
                ownerHash: "sample",
              })),
          },
        },
      });
    }),
  );
}
seed().finally(() => db.$disconnect());

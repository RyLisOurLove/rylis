import { PrismaClient } from "@prisma/client";
import plan from "../data/bible-reading-plan-v2.json";

const prisma = new PrismaClient();

type Reminder = { title: string; description: string; startAt: string; endAt: string };
type Reading = {
  date: string;
  dayNumber: number;
  passage: string;
  verseReference: string;
  verseText: string;
  morning: Reminder;
  evening: Reminder;
};

function dayStart(date: string) {
  return new Date(`${date}T00:00:00+07:00`);
}

async function main() {
  const users = await prisma.user.findMany({ select: { id: true }, orderBy: { loginId: "asc" } });
  if (!users.length) throw new Error("Buat akun RyLis dulu sebelum mengimpor rencana baca.");
  const creatorId = users[0].id;
  const readings = (plan as { readings: Reading[] }).readings;

  for (const reading of readings) {
    const day = await prisma.bibleReadingDay.upsert({
      where: { date: dayStart(reading.date) },
      update: {
        dayNumber: reading.dayNumber,
        passage: reading.passage,
        verseReference: reading.verseReference,
        verseText: reading.verseText,
      },
      create: {
        date: dayStart(reading.date),
        dayNumber: reading.dayNumber,
        passage: reading.passage,
        verseReference: reading.verseReference,
        verseText: reading.verseText,
      },
    });

    for (const [slot, reminder] of [["morning", reading.morning], ["evening", reading.evening]] as const) {
      await prisma.event.upsert({
        where: { sourceKey: `bible-reading-v2:${reading.date}:${slot}` },
        update: {
          title: reminder.title,
          description: reminder.description,
          category: "spiritual",
          allDay: false,
          startAt: new Date(reminder.startAt),
          endAt: new Date(reminder.endAt),
          bibleReadingDayId: day.id,
        },
        create: {
          sourceKey: `bible-reading-v2:${reading.date}:${slot}`,
          title: reminder.title,
          description: reminder.description,
          category: "spiritual",
          allDay: false,
          startAt: new Date(reminder.startAt),
          endAt: new Date(reminder.endAt),
          createdById: creatorId,
          bibleReadingDayId: day.id,
          attendees: { create: users.map(({ id }) => ({ userId: id })) },
        },
      });
    }
  }

  console.log(`Rencana baca diimpor: ${readings.length} hari, ${readings.length * 2} agenda, ${readings[0].date}–${readings.at(-1)?.date} (Asia/Jakarta).`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

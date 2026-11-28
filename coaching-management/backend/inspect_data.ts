import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const sCount = await prisma.student.count();
  const cCount = await prisma.course.count();
  const bCount = await prisma.academicBatch.count();
  console.log('Students count:', sCount);
  console.log('Courses count:', cCount);
  console.log('Batches count:', bCount);

  const courses = await prisma.course.findMany({
    select: { id: true, name: true, academicBatch: true }
  });
  console.log('Courses:', JSON.stringify(courses, null, 2));

  const batches = await prisma.academicBatch.findMany();
  console.log('Batches:', JSON.stringify(batches, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

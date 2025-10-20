const { PrismaClient } = require('../services/blog-service/prisma/generated/client');

async function checkCategories() {
  const prisma = new PrismaClient();

  try {
    console.log('🔍 Checking categories in database...\n');

    const totalCategories = await prisma.category.count();
    console.log(`📊 Total categories: ${totalCategories}`);

    if (totalCategories > 0) {
      const categories = await prisma.category.findMany({
        select: {
          id: true,
          name: true,
          slug: true,
          createdAt: true
        },
        take: 5
      });

      console.log('\n📝 Categories:');
      categories.forEach(cat => {
        console.log(`  - ${cat.name} (ID: ${cat.id})`);
      });
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkCategories();

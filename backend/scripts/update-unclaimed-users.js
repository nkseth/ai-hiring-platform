import prisma from '../lib/prisma.js';

async function updateUnclaimedUsers() {
  try {
    console.log('Checking for unclaimed users...');
    
    const unclaimedCount = await prisma.user.count({
      where: {
        claimed: false,
        deletedAt: null
      }
    });
    
    console.log(`Found ${unclaimedCount} unclaimed users`);
    
    if (unclaimedCount === 0) {
      console.log('All users are already claimed!');
      await prisma.$disconnect();
      return;
    }
    
    // Show the unclaimed users
    const unclaimedUsers = await prisma.user.findMany({
      where: {
        claimed: false,
        deletedAt: null
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        claimed: true,
        createdAt: true
      }
    });
    
    console.log('\nUnclaimed users:');
    console.table(unclaimedUsers);
    
    console.log('\nUpdating users to claimed: true...');
    
    const result = await prisma.user.updateMany({
      where: {
        claimed: false,
        deletedAt: null
      },
      data: {
        claimed: true
      }
    });
    
    console.log(`✅ Successfully updated ${result.count} users to claimed: true`);
    
    await prisma.$disconnect();
  } catch (error) {
    console.error('❌ Error:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

updateUnclaimedUsers();

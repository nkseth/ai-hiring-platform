import prisma from '../lib/prisma.js';

async function checkCurrencyRates() {
  try {
    console.log('Checking currency rates in database...\n');
    
    const count = await prisma.currencyRates.count();
    console.log(`Total currency rates: ${count}\n`);
    
    if (count === 0) {
      console.log('❌ No currency rates found in the database!');
      console.log('You need to create some currency rates first.\n');
    } else {
      const rates = await prisma.currencyRates.findMany({
        orderBy: {
          currency: 'asc'
        }
      });
      
      console.log('Currency rates:');
      console.table(rates);
    }
    
    await prisma.$disconnect();
  } catch (error) {
    console.error('❌ Error:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

checkCurrencyRates();

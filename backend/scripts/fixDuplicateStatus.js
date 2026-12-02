/**
 * Script to fix existing analyses that were marked as FAILED but were actually duplicates
 */
import prisma from '../lib/prisma.js';

async function fixDuplicateStatus() {
    console.log('Checking for duplicate analyses marked as FAILED...');
    
    // Find failed analyses that were actually duplicates
    const duplicates = await prisma.analysisQueue.findMany({
        where: { 
            status: 'FAILED',
            OR: [
                { error: { contains: 'Duplicate' } },
                { error: { contains: 'already exists for' } }
            ]
        },
        select: { id: true, error: true }
    });
    
    console.log(`Found ${duplicates.length} duplicate errors marked as FAILED`);
    
    if (duplicates.length > 0) {
        // Update them to DUPLICATE status
        const result = await prisma.analysisQueue.updateMany({
            where: { 
                status: 'FAILED',
                OR: [
                    { error: { contains: 'Duplicate' } },
                    { error: { contains: 'already exists for' } }
                ]
            },
            data: { status: 'DUPLICATE' }
        });
        console.log(`✅ Updated ${result.count} analyses to DUPLICATE status`);
    }
    
    // Show new counts
    const counts = await prisma.analysisQueue.groupBy({
        by: ['status'],
        _count: { status: true }
    });
    
    console.log('\nUpdated Status Counts:');
    counts.forEach(c => {
        console.log(`  ${c.status}: ${c._count.status}`);
    });
    
    await prisma.$disconnect();
}

fixDuplicateStatus()
    .then(() => {
        console.log('\n✅ Done!');
        process.exit(0);
    })
    .catch(e => {
        console.error('Error:', e);
        process.exit(1);
    });

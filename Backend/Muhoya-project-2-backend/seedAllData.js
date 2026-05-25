/**
 * Master Seed Script: Run All Seeds in Correct Order
 * 
 * This script runs all seed scripts in the correct order:
 * 1. Base data (organizations, vehicles, parts with batches)
 * 2. Service records (deducts stock using FIFO)
 */

const { execSync } = require('child_process');

const SEEDS = [
  // Phase 1: Base Data
  { name: 'Pwani Oil - Base Data', script: 'seedPwaniOil.js', phase: 1 },
  { name: 'Nyewasco - Base Data', script: 'checkAndSeedNyewasco.js', phase: 1 },
  { name: 'Maguna - Base Data', script: 'checkAndSeedMaguna.js', phase: 1 },
  { name: 'Walk-in Clients - Base Data', script: 'checkAndSeedWalkIn.js', phase: 1 },
  { name: 'DeKUT - Base Data', script: 'seedDeKUT.js', phase: 1 },
  
  // Phase 2: Service Records
  { name: 'Pwani Oil - Services', script: 'seedPwaniOilServices.js', phase: 2 },
  { name: 'Nyewasco - Services', script: 'seedNyewascoServices.js', phase: 2 },
  { name: 'Maguna - Services', script: 'seedMagunaServices.js', phase: 2 },
  { name: 'Walk-in Clients - Services', script: 'seedWalkInServices.js', phase: 2 },
  { name: 'DeKUT - Services', script: 'seedDeKUTServices.js', phase: 2 },
];

const runSeed = (seed) => {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`🚀 Running: ${seed.name}`);
  console.log(`   Script: ${seed.script}`);
  console.log(`${'='.repeat(70)}\n`);

  try {
    execSync(`node ${seed.script}`, { 
      stdio: 'inherit',
      cwd: __dirname 
    });
    console.log(`\n✅ ${seed.name} completed successfully!\n`);
    return true;
  } catch (error) {
    console.error(`\n❌ ${seed.name} failed!`);
    console.error(`   Error: ${error.message}\n`);
    return false;
  }
};

const main = async () => {
  console.log('\n');
  console.log('╔' + '═'.repeat(68) + '╗');
  console.log('║' + ' '.repeat(15) + 'MASTER SEED SCRIPT - ALL DATA' + ' '.repeat(24) + '║');
  console.log('╚' + '═'.repeat(68) + '╝');
  console.log('\n');

  const results = {
    phase1: { success: 0, failed: 0 },
    phase2: { success: 0, failed: 0 },
  };

  // Phase 1: Base Data
  console.log('\n📦 PHASE 1: Seeding Base Data (Organizations, Vehicles, Parts)\n');
  console.log('-'.repeat(70));

  for (const seed of SEEDS.filter(s => s.phase === 1)) {
    const success = runSeed(seed);
    if (success) {
      results.phase1.success++;
    } else {
      results.phase1.failed++;
      console.log('\n⚠️  Phase 1 seed failed. Stopping before Phase 2.\n');
      process.exit(1);
    }
  }

  console.log('\n' + '='.repeat(70));
  console.log(`✅ Phase 1 Complete: ${results.phase1.success} succeeded, ${results.phase1.failed} failed`);
  console.log('='.repeat(70));

  // Phase 2: Service Records
  console.log('\n\n🔧 PHASE 2: Seeding Service Records (with FIFO stock deduction)\n');
  console.log('-'.repeat(70));

  for (const seed of SEEDS.filter(s => s.phase === 2)) {
    const success = runSeed(seed);
    if (success) {
      results.phase2.success++;
    } else {
      results.phase2.failed++;
      console.log(`\n⚠️  ${seed.name} failed, but continuing with other seeds...\n`);
    }
  }

  console.log('\n' + '='.repeat(70));
  console.log(`✅ Phase 2 Complete: ${results.phase2.success} succeeded, ${results.phase2.failed} failed`);
  console.log('='.repeat(70));

  // Final Summary
  console.log('\n\n');
  console.log('╔' + '═'.repeat(68) + '╗');
  console.log('║' + ' '.repeat(25) + 'FINAL SUMMARY' + ' '.repeat(30) + '║');
  console.log('╠' + '═'.repeat(68) + '╣');
  console.log(`║  Phase 1 (Base Data):      ${results.phase1.success} succeeded, ${results.phase1.failed} failed` + ' '.repeat(68 - 45 - results.phase1.success.toString().length - results.phase1.failed.toString().length) + '║');
  console.log(`║  Phase 2 (Services):       ${results.phase2.success} succeeded, ${results.phase2.failed} failed` + ' '.repeat(68 - 45 - results.phase2.success.toString().length - results.phase2.failed.toString().length) + '║');
  console.log('╠' + '═'.repeat(68) + '╣');
  console.log(`║  Total:                    ${results.phase1.success + results.phase2.success} succeeded, ${results.phase1.failed + results.phase2.failed} failed` + ' '.repeat(68 - 45 - (results.phase1.success + results.phase2.success).toString().length - (results.phase1.failed + results.phase2.failed).toString().length) + '║');
  console.log('╚' + '═'.repeat(68) + '╝');
  console.log('\n');

  if (results.phase1.failed > 0 || results.phase2.failed > 0) {
    console.log('⚠️  Some seeds failed. Please check the logs above for details.\n');
    process.exit(1);
  } else {
    console.log('🎉 All seeds completed successfully!\n');
    console.log('Your database now contains:');
    console.log('  ✅ Organizations and clients');
    console.log('  ✅ Vehicles');
    console.log('  ✅ Parts with stock batches');
    console.log('  ✅ Historical service records');
    console.log('  ✅ Accurate profit tracking');
    console.log('  ✅ FIFO stock deduction\n');
    process.exit(0);
  }
};

main();

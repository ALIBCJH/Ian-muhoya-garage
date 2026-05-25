/**
 * Fix Selling Prices
 * 
 * This script resets selling prices that were incorrectly updated by the old trigger.
 * It sets them back to reasonable values based on buying price.
 */

const db = require('./config/database');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const askQuestion = (question) => {
    return new Promise((resolve) => {
        rl.question(question, (answer) => {
            resolve(answer);
        });
    });
};

const fixPrices = async () => {
    console.log('🔧 Fix Selling Prices\n');
    console.log('='.repeat(60));

    try {
        await db.transaction(async (client) => {
            // Show current parts with their prices
            console.log('\n📊 Current Parts and Prices:\n');

            const parts = await client.query(`
                SELECT 
                    id,
                    part_code,
                    part_name,
                    buying_price,
                    selling_price_clients,
                    selling_price_organizations
                FROM parts
                ORDER BY part_code
            `);

            if (parts.rows.length === 0) {
                console.log('No parts found.\n');
                throw new Error('NO_PARTS');
            }

            parts.rows.forEach((p, idx) => {
                console.log(`${idx + 1}. ${p.part_code} - ${p.part_name}`);
                console.log(`   ├─ Buying: KSh ${parseFloat(p.buying_price).toLocaleString()}`);
                console.log(`   ├─ Selling (Clients): KSh ${parseFloat(p.selling_price_clients).toLocaleString()}`);
                console.log(`   └─ Selling (Orgs): KSh ${parseFloat(p.selling_price_organizations).toLocaleString()}`);
                console.log('');
            });

            console.log('='.repeat(60));
            console.log('\n💡 Options:\n');
            console.log('1. Auto-fix: Set selling prices based on buying price');
            console.log('   - Clients: buying_price × 1.5 (50% markup)');
            console.log('   - Organizations: buying_price × 2.0 (100% markup)');
            console.log('');
            console.log('2. Manual: You enter the prices for each part');
            console.log('');
            console.log('3. Cancel');
            console.log('');

            rl.close();

            const choice = await askQuestion('Choose option (1/2/3): ');

            if (choice === '1') {
                // Auto-fix
                console.log('\n🔄 Auto-fixing prices...\n');

                for (const part of parts.rows) {
                    const buyingPrice = parseFloat(part.buying_price);
                    const newClientPrice = Math.round(buyingPrice * 1.5);
                    const newOrgPrice = Math.round(buyingPrice * 2.0);

                    await client.query(`
                        UPDATE parts
                        SET selling_price_clients = $1,
                            selling_price_organizations = $2,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE id = $3
                    `, [newClientPrice, newOrgPrice, part.id]);

                    console.log(`✅ ${part.part_code} - ${part.part_name}`);
                    console.log(`   Updated to: Clients=${newClientPrice}, Orgs=${newOrgPrice}`);
                }

                console.log('\n✨ All prices fixed!\n');

            } else if (choice === '2') {
                // Manual fix
                console.log('\n✏️  Manual price entry:\n');

                for (const part of parts.rows) {
                    console.log(`\n${part.part_code} - ${part.part_name}`);
                    console.log(`Current buying price: KSh ${parseFloat(part.buying_price).toLocaleString()}`);

                    const clientPrice = await askQuestion(`Enter selling price for CLIENTS (current: ${part.selling_price_clients}): `);
                    const orgPrice = await askQuestion(`Enter selling price for ORGANIZATIONS (current: ${part.selling_price_organizations}): `);

                    if (clientPrice && orgPrice) {
                        await client.query(`
                            UPDATE parts
                            SET selling_price_clients = $1,
                                selling_price_organizations = $2,
                                updated_at = CURRENT_TIMESTAMP
                            WHERE id = $3
                        `, [parseFloat(clientPrice), parseFloat(orgPrice), part.id]);

                        console.log(`✅ Updated!`);
                    }
                }

                console.log('\n✨ All prices updated!\n');

            } else {
                console.log('\n❌ Cancelled.\n');
                throw new Error('CANCELLED');
            }

            // Show final prices
            console.log('='.repeat(60));
            console.log('\n📊 Final Prices:\n');

            const finalParts = await client.query(`
                SELECT 
                    part_code,
                    part_name,
                    buying_price,
                    selling_price_clients,
                    selling_price_organizations
                FROM parts
                ORDER BY part_code
            `);

            finalParts.rows.forEach((p, idx) => {
                console.log(`${idx + 1}. ${p.part_code} - ${p.part_name}`);
                console.log(`   ├─ Buying: KSh ${parseFloat(p.buying_price).toLocaleString()}`);
                console.log(`   ├─ Selling (Clients): KSh ${parseFloat(p.selling_price_clients).toLocaleString()}`);
                console.log(`   └─ Selling (Orgs): KSh ${parseFloat(p.selling_price_organizations).toLocaleString()}`);
                console.log('');
            });

            console.log('='.repeat(60) + '\n');
        });

        process.exit(0);
    } catch (error) {
        if (error.message !== 'NO_PARTS' && error.message !== 'CANCELLED') {
            console.error('\n❌ Error:', error.message);
            console.error(error.stack);
        }
        process.exit(1);
    }
};

fixPrices();

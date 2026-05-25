/**
 * Parts Table Structure Inspector
 * 
 * This script displays the complete structure of the parts table
 * including all fields, data types, and sample data.
 * 
 * Usage: node Backend/scripts/inspect_parts_table.js
 */

const db = require('../config/database');

const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
    red: '\x1b[31m',
};

function printHeader(title) {
    console.log('\n' + colors.bright + colors.cyan + '='.repeat(80) + colors.reset);
    console.log(colors.bright + colors.cyan + title.toUpperCase() + colors.reset);
    console.log(colors.bright + colors.cyan + '='.repeat(80) + colors.reset + '\n');
}

function printSubHeader(title) {
    console.log('\n' + colors.bright + colors.blue + title + colors.reset);
    console.log(colors.blue + '-'.repeat(title.length) + colors.reset);
}

async function inspectPartsTable() {
    try {
        console.log(colors.bright + '\n🔍 PARTS TABLE STRUCTURE INSPECTOR\n' + colors.reset);

        // 1. Show all columns with data types
        printHeader('1. Table Columns and Data Types');
        const columnsQuery = `
      SELECT 
        column_name,
        data_type,
        character_maximum_length,
        column_default,
        is_nullable,
        ordinal_position
      FROM information_schema.columns
      WHERE table_name = 'parts'
      ORDER BY ordinal_position;
    `;
        const columns = await db.query(columnsQuery);

        console.log(colors.bright + 'Column Name'.padEnd(35) + 'Data Type'.padEnd(20) + 'Nullable'.padEnd(12) + 'Default' + colors.reset);
        console.log('-'.repeat(100));

        columns.rows.forEach(col => {
            const isPricingField = ['buying_price', 'selling_price_clients', 'selling_price_organizations'].includes(col.column_name);
            const color = isPricingField ? colors.yellow + colors.bright : '';
            const marker = isPricingField ? '⭐ ' : '   ';

            const colName = marker + col.column_name;
            const dataType = col.data_type + (col.character_maximum_length ? `(${col.character_maximum_length})` : '');
            const nullable = col.is_nullable === 'YES' ? 'YES' : 'NO';
            const defaultVal = col.column_default || '-';

            console.log(
                color + colName.padEnd(35) +
                dataType.padEnd(20) +
                nullable.padEnd(12) +
                defaultVal +
                colors.reset
            );
        });

        // 2. Check for old column names
        printHeader('2. Migration Status Check');
        const oldColumnsQuery = `
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'parts'
      AND column_name IN ('selling_price_min', 'selling_price_max');
    `;
        const oldColumns = await db.query(oldColumnsQuery);

        if (oldColumns.rows.length > 0) {
            console.log(colors.red + '⚠️  OLD COLUMNS STILL EXIST:' + colors.reset);
            oldColumns.rows.forEach(col => {
                console.log(colors.red + '   - ' + col.column_name + colors.reset);
            });
            console.log(colors.yellow + '\n   Migration has NOT been run yet!' + colors.reset);
        } else {
            console.log(colors.green + '✅ Migration completed successfully!' + colors.reset);
            console.log(colors.green + '   Old columns (selling_price_min, selling_price_max) have been renamed.' + colors.reset);
        }

        // 3. Show new column names
        printHeader('3. Pricing Fields Status');
        const pricingColumnsQuery = `
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'parts'
      AND column_name IN ('buying_price', 'selling_price_clients', 'selling_price_organizations')
      ORDER BY column_name;
    `;
        const pricingColumns = await db.query(pricingColumnsQuery);

        if (pricingColumns.rows.length === 3) {
            console.log(colors.green + '✅ All pricing fields exist:' + colors.reset);
            pricingColumns.rows.forEach(col => {
                console.log(colors.green + '   ✓ ' + col.column_name.padEnd(35) + col.data_type + colors.reset);
            });
        } else {
            console.log(colors.red + '⚠️  Missing pricing fields!' + colors.reset);
        }

        // 4. Show sample data
        printHeader('4. Sample Data (Latest 5 Records)');
        const sampleQuery = `
      SELECT 
        id,
        part_name,
        part_code,
        part_type,
        buying_price,
        selling_price_clients,
        selling_price_organizations,
        stock_quantity,
        supplier_name
      FROM parts
      ORDER BY id DESC
      LIMIT 5;
    `;
        const sample = await db.query(sampleQuery);

        if (sample.rows.length === 0) {
            console.log(colors.yellow + 'No data in parts table yet.' + colors.reset);
        } else {
            sample.rows.forEach((row, index) => {
                console.log(colors.bright + `\nRecord ${index + 1}:` + colors.reset);
                console.log('  ID:                    ' + row.id);
                console.log('  Part Name:             ' + row.part_name);
                console.log('  Part Code:             ' + row.part_code);
                console.log('  Type:                  ' + (row.part_type || 'solid'));
                console.log(colors.yellow + '  Buying Price:          KSh ' + (row.buying_price || 0).toFixed(2) + colors.reset);
                console.log(colors.yellow + '  Selling (Clients):     KSh ' + (row.selling_price_clients || 0).toFixed(2) + colors.reset);
                console.log(colors.yellow + '  Selling (Orgs):        KSh ' + (row.selling_price_organizations || 0).toFixed(2) + colors.reset);
                console.log('  Stock:                 ' + (row.stock_quantity || 0));
                console.log('  Supplier:              ' + (row.supplier_name || '-'));
            });
        }

        // 5. Show pricing statistics
        printHeader('5. Pricing Statistics');
        const statsQuery = `
      SELECT 
        COUNT(*) as total_parts,
        COUNT(buying_price) as has_buying_price,
        COUNT(selling_price_clients) as has_client_price,
        COUNT(selling_price_organizations) as has_org_price,
        MIN(buying_price) as min_buying,
        MAX(buying_price) as max_buying,
        AVG(buying_price) as avg_buying,
        MIN(selling_price_clients) as min_client,
        MAX(selling_price_clients) as max_client,
        AVG(selling_price_clients) as avg_client,
        MIN(selling_price_organizations) as min_org,
        MAX(selling_price_organizations) as max_org,
        AVG(selling_price_organizations) as avg_org
      FROM parts;
    `;
        const stats = await db.query(statsQuery);
        const s = stats.rows[0];

        console.log('Total Parts:           ' + s.total_parts);
        console.log('\nBuying Price:');
        console.log('  Records with value:  ' + s.has_buying_price);
        console.log('  Min:                 KSh ' + (parseFloat(s.min_buying) || 0).toFixed(2));
        console.log('  Max:                 KSh ' + (parseFloat(s.max_buying) || 0).toFixed(2));
        console.log('  Average:             KSh ' + (parseFloat(s.avg_buying) || 0).toFixed(2));

        console.log('\nSelling Price (Clients):');
        console.log('  Records with value:  ' + s.has_client_price);
        console.log('  Min:                 KSh ' + (parseFloat(s.min_client) || 0).toFixed(2));
        console.log('  Max:                 KSh ' + (parseFloat(s.max_client) || 0).toFixed(2));
        console.log('  Average:             KSh ' + (parseFloat(s.avg_client) || 0).toFixed(2));

        console.log('\nSelling Price (Organizations):');
        console.log('  Records with value:  ' + s.has_org_price);
        console.log('  Min:                 KSh ' + (parseFloat(s.min_org) || 0).toFixed(2));
        console.log('  Max:                 KSh ' + (parseFloat(s.max_org) || 0).toFixed(2));
        console.log('  Average:             KSh ' + (parseFloat(s.avg_org) || 0).toFixed(2));

        // 6. Check for pricing issues
        printHeader('6. Pricing Validation');
        const issuesQuery = `
      SELECT 
        id,
        part_name,
        buying_price,
        selling_price_clients,
        selling_price_organizations
      FROM parts
      WHERE 
        (selling_price_clients IS NOT NULL AND selling_price_clients < buying_price)
        OR (selling_price_organizations IS NOT NULL AND selling_price_organizations < buying_price)
      LIMIT 10;
    `;
        const issues = await db.query(issuesQuery);

        if (issues.rows.length === 0) {
            console.log(colors.green + '✅ No pricing issues found!' + colors.reset);
            console.log(colors.green + '   All selling prices are >= buying prices.' + colors.reset);
        } else {
            console.log(colors.red + '⚠️  Found ' + issues.rows.length + ' parts with pricing issues:' + colors.reset);
            issues.rows.forEach(row => {
                console.log(colors.red + '\n  Part: ' + row.part_name + ' (ID: ' + row.id + ')' + colors.reset);
                console.log('    Buying:  KSh ' + (row.buying_price || 0).toFixed(2));
                if (row.selling_price_clients < row.buying_price) {
                    console.log(colors.red + '    Client:  KSh ' + (row.selling_price_clients || 0).toFixed(2) + ' ⚠️  TOO LOW' + colors.reset);
                }
                if (row.selling_price_organizations < row.buying_price) {
                    console.log(colors.red + '    Org:     KSh ' + (row.selling_price_organizations || 0).toFixed(2) + ' ⚠️  TOO LOW' + colors.reset);
                }
            });
        }

        // 7. Show parts by type
        printHeader('7. Parts by Type');
        const typeQuery = `
      SELECT 
        COALESCE(part_type, 'solid') as type,
        COUNT(*) as count,
        AVG(buying_price) as avg_buying,
        AVG(selling_price_clients) as avg_client,
        AVG(selling_price_organizations) as avg_org
      FROM parts
      GROUP BY part_type
      ORDER BY type;
    `;
        const types = await db.query(typeQuery);

        types.rows.forEach(row => {
            console.log('\n' + colors.bright + row.type.toUpperCase() + ' Parts:' + colors.reset);
            console.log('  Count:               ' + row.count);
            console.log('  Avg Buying:          KSh ' + (parseFloat(row.avg_buying) || 0).toFixed(2));
            console.log('  Avg Client Price:    KSh ' + (parseFloat(row.avg_client) || 0).toFixed(2));
            console.log('  Avg Org Price:       KSh ' + (parseFloat(row.avg_org) || 0).toFixed(2));
        });

        // 8. Show table constraints
        printHeader('8. Table Constraints');
        const constraintsQuery = `
      SELECT
        tc.constraint_name,
        tc.constraint_type,
        kcu.column_name
      FROM information_schema.table_constraints tc
      LEFT JOIN information_schema.key_column_usage kcu 
        ON tc.constraint_name = kcu.constraint_name
      WHERE tc.table_name = 'parts'
      ORDER BY tc.constraint_type, tc.constraint_name;
    `;
        const constraints = await db.query(constraintsQuery);

        const grouped = {};
        constraints.rows.forEach(row => {
            if (!grouped[row.constraint_type]) {
                grouped[row.constraint_type] = [];
            }
            grouped[row.constraint_type].push(row);
        });

        Object.keys(grouped).forEach(type => {
            console.log('\n' + colors.bright + type + ':' + colors.reset);
            grouped[type].forEach(c => {
                console.log('  - ' + c.constraint_name + (c.column_name ? ' (' + c.column_name + ')' : ''));
            });
        });

        printHeader('Inspection Complete');
        console.log(colors.green + '✅ Parts table structure inspection completed successfully!\n' + colors.reset);

    } catch (error) {
        console.error(colors.red + '\n❌ Error inspecting parts table:' + colors.reset);
        console.error(error);
    } finally {
        await db.end();
        process.exit(0);
    }
}

// Run the inspection
inspectPartsTable();

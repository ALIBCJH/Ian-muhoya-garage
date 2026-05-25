require('dotenv').config();
const { up } = require('./migrations/add_user_roles');

console.log('🚀 Running User Roles Migration...\n');

up()
    .then(() => {
        console.log('\n✅ Migration completed successfully!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n❌ Migration failed:', error);
        process.exit(1);
    });

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function forceResetDatabase() {
  console.log('🔄 Force Resetting Database...\n');

  const adminPool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: 'postgres',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
  });

  try {
    // Step 1: Terminate all connections to the database
    console.log('1️⃣  Terminating all connections...');
    await adminPool.query(`
      SELECT pg_terminate_backend(pg_stat_activity.pid)
      FROM pg_stat_activity
      WHERE pg_stat_activity.datname = 'community_moderator'
        AND pid <> pg_backend_pid();
    `);
    console.log('   ✓ All connections terminated\n');

    // Wait a moment for connections to close
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Step 2: Drop existing database
    console.log('2️⃣  Dropping existing database...');
    await adminPool.query('DROP DATABASE IF EXISTS community_moderator');
    console.log('   ✓ Database dropped\n');

    // Step 3: Create fresh database
    console.log('3️⃣  Creating fresh database...');
    await adminPool.query('CREATE DATABASE community_moderator');
    console.log('   ✓ Database created\n');

    await adminPool.end();

    // Step 4: Connect to new database and run schema
    const pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: 'community_moderator',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
    });

    console.log('4️⃣  Running schema...');
    const schemaPath = path.join(__dirname, 'src', 'config', 'schema.sql');
    
    if (!fs.existsSync(schemaPath)) {
      throw new Error(`Schema file not found at: ${schemaPath}`);
    }
    
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    await pool.query(schema);
    console.log('   ✓ Schema executed\n');

    // Step 5: Verify tables
    console.log('5️⃣  Verifying tables...');
    const tablesResult = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);

    console.log('   📋 Tables created:');
    tablesResult.rows.forEach(row => {
      console.log(`      ✓ ${row.table_name}`);
    });
    console.log();

    // Step 6: Verify users table structure
    console.log('6️⃣  Verifying users table structure...');
    const columnsResult = await pool.query(`
      SELECT column_name, data_type, character_maximum_length
      FROM information_schema.columns 
      WHERE table_name = 'users'
      ORDER BY ordinal_position;
    `);

    console.log('   👤 Users table columns:');
    columnsResult.rows.forEach(row => {
      const length = row.character_maximum_length ? `(${row.character_maximum_length})` : '';
      console.log(`      - ${row.column_name}: ${row.data_type}${length}`);
    });
    console.log();

    // Step 7: Create test admin user
    console.log('7️⃣  Creating test admin user...');
    const bcrypt = require('bcryptjs');
    const adminPassword = await bcrypt.hash('admin123', 10);
    
    await pool.query(`
      INSERT INTO users (email, username, password_hash, role)
      VALUES ($1, $2, $3, $4)
    `, ['admin@test.com', 'admin', adminPassword, 'admin']);
    
    console.log('   ✓ Admin user created');
    console.log('     Email: admin@test.com');
    console.log('     Password: admin123');
    console.log('     Role: admin\n');

    // Step 8: Create test moderator
    console.log('8️⃣  Creating test moderator...');
    const modPassword = await bcrypt.hash('mod123', 10);
    
    await pool.query(`
      INSERT INTO users (email, username, password_hash, role)
      VALUES ($1, $2, $3, $4)
    `, ['mod@test.com', 'moderator', modPassword, 'moderator']);
    
    console.log('   ✓ Moderator created');
    console.log('     Email: mod@test.com');
    console.log('     Password: mod123');
    console.log('     Role: moderator\n');

    // Step 9: Create test community
    console.log('9️⃣  Creating test community...');
    const communityResult = await pool.query(`
      INSERT INTO communities (name, description, rules, created_by)
      VALUES ($1, $2, $3, (SELECT id FROM users WHERE email = 'admin@test.com'))
      RETURNING id, name
    `, [
      'General Discussion',
      'A place for general discussion about anything',
      JSON.stringify([
        { name: 'Be respectful', description: 'Treat everyone with respect' },
        { name: 'No spam', description: 'Keep content relevant and meaningful' }
      ])
    ]);
    
    console.log('   ✓ Community created');
    console.log('     Name:', communityResult.rows[0].name);
    console.log('     ID:', communityResult.rows[0].id);
    console.log();

    await pool.end();

    console.log('═'.repeat(60));
    console.log('✅ Database force reset complete!');
    console.log('═'.repeat(60));
    console.log('\n📝 Test Accounts Created:');
    console.log('   👑 Admin:');
    console.log('      Email: admin@test.com');
    console.log('      Password: admin123\n');
    console.log('   🛡️  Moderator:');
    console.log('      Email: mod@test.com');
    console.log('      Password: mod123\n');
    console.log('   🏘️  Community:');
    console.log('      Name: General Discussion\n');
    console.log('📝 Next steps:');
    console.log('   1. Start server: npm run dev');
    console.log('   2. Run test: node test-full-flow.js\n');

    process.exit(0);

  } catch (error) {
    console.error('\n❌ Force reset failed:', error.message);
    console.error(error);
    process.exit(1);
  }
}

forceResetDatabase();
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function resetDatabase() {
  console.log('🔄 Resetting Database...\n');

  // First connect to 'postgres' database to drop/create
  const adminPool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: 'postgres', // Connect to default postgres database
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
  });

  try {
    // Step 1: Drop existing database
    console.log('1️⃣  Dropping existing database...');
    await adminPool.query('DROP DATABASE IF EXISTS community_moderator');
    console.log('   ✓ Database dropped\n');

    // Step 2: Create fresh database
    console.log('2️⃣  Creating fresh database...');
    await adminPool.query('CREATE DATABASE community_moderator');
    console.log('   ✓ Database created\n');

    await adminPool.end();

    // Now connect to the new database
    const pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: 'community_moderator',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
    });

    // Step 3: Run schema
    console.log('3️⃣  Running schema...');
    const schemaPath = path.join(__dirname, 'src', 'config', 'schema.sql');
    
    if (!fs.existsSync(schemaPath)) {
      throw new Error(`Schema file not found at: ${schemaPath}`);
    }
    
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    await pool.query(schema);
    console.log('   ✓ Schema executed\n');

    // Step 4: Verify tables
    console.log('4️⃣  Verifying tables...');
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

    // Step 5: Verify users table structure
    console.log('5️⃣  Verifying users table structure...');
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

    // Step 6: Insert test admin user (optional)
    console.log('6️⃣  Creating test admin user...');
    const bcrypt = require('bcryptjs');
    const adminPassword = await bcrypt.hash('admin123', 10);
    
    await pool.query(`
      INSERT INTO users (email, username, password_hash, role)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (email) DO NOTHING
    `, ['admin@test.com', 'admin', adminPassword, 'admin']);
    
    console.log('   ✓ Admin user created');
    console.log('     Email: admin@test.com');
    console.log('     Password: admin123');
    console.log('     Role: admin\n');

    await pool.end();

    console.log('═'.repeat(50));
    console.log('✅ Database reset complete!');
    console.log('═'.repeat(50));
    console.log('\n📝 Next steps:');
    console.log('   1. Start server: npm run dev');
    console.log('   2. Test login with admin@test.com / admin123');
    console.log('   3. Create communities and posts\n');

    process.exit(0);

  } catch (error) {
    console.error('\n❌ Reset failed:', error.message);
    console.error(error);
    process.exit(1);
  }
}

// Check if schema file exists
const schemaPath = path.join(__dirname, 'src', 'config', 'schema.sql');
if (!fs.existsSync(schemaPath)) {
  console.error('❌ Schema file not found!');
  console.error(`   Expected at: ${schemaPath}`);
  console.error('\n   Make sure schema.sql exists in src/config/');
  process.exit(1);
}

resetDatabase();
require('dotenv').config();
const db = require('./src/config/database');

async function getTestData() {
  console.log('📋 Getting Test Data\n');

  try {
    // Get communities
    console.log('🏘️  Communities:');
    const commRes = await db.query('SELECT id, name FROM communities');
    
    if (commRes.rows.length === 0) {
      console.log('   ❌ No communities found!\n');
      console.log('   Run: node force-reset-database.js\n');
      process.exit(1);
    }
    
    commRes.rows.forEach(c => {
      console.log(`   - ${c.name}`);
      console.log(`     ID: ${c.id}`);
    });
    console.log();

    // Get users
    console.log('👥 Users:');
    const usersRes = await db.query('SELECT email, username, role FROM users');
    usersRes.rows.forEach(u => {
      console.log(`   - ${u.username} (${u.email})`);
      console.log(`     Role: ${u.role}`);
    });
    console.log();

    // Create a complete curl command
    const communityId = commRes.rows[0].id;
    
    console.log('═'.repeat(70));
    console.log('📝 Complete Test Commands:\n');
    
    console.log('1️⃣  Login:');
    console.log('curl -X POST http://localhost:3000/api/auth/login \\');
    console.log('  -H "Content-Type: application/json" \\');
    console.log('  -d \'{"email":"admin@test.com","password":"admin123"}\'');
    console.log();
    
    console.log('2️⃣  Create Post (copy token from step 1):');
    console.log('curl -X POST http://localhost:3000/api/posts \\');
    console.log('  -H "Content-Type: application/json" \\');
    console.log('  -H "Authorization: Bearer YOUR_TOKEN_HERE" \\');
    console.log(`  -d '{"community_id":"${communityId}","title":"Test Post","content":"Hello world!"}'`);
    console.log();
    
    console.log('3️⃣  Get All Posts:');
    console.log('curl "http://localhost:3000/api/posts?status=all"');
    console.log();
    console.log('═'.repeat(70));

    process.exit(0);
  } catch (error) {
    console.error('❌ Failed:', error.message);
    process.exit(1);
  }
}

getTestData();
const postgres = require('postgres');
const sql = postgres('postgresql://zerotohero_owner:SPVe2rokvBf6@ep-bitter-shadow-a5lbwa60.us-east-2.aws.neon.tech/zerotohero?sslmode=require');
(async () => {
  try {
    const cols = await sql`select column_name from information_schema.columns where table_name = 'users' order by ordinal_position`;
    console.log('columns', cols);
    const rows = await sql`select id, email, wallet_address, wallet_private_key from users limit 5`;
    console.log('rows', rows);
  } catch (err) {
    console.error('error', err);
  } finally {
    await sql.end();
  }
})();

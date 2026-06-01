const postgres = require('postgres');
const sql = postgres('postgresql://zerotohero_owner:SPVe2rokvBf6@ep-bitter-shadow-a5lbwa60.us-east-2.aws.neon.tech/zerotohero?sslmode=require');
(async () => {
  try {
    const email = 'phuct5042@gmail.com'.trim().toLowerCase();
    const result = await sql`select walletAddress from Users where email = ${email}`;
    console.log('result', result);
  } catch (err) {
    console.error('db error', err);
  } finally {
    await sql.end();
  }
})();

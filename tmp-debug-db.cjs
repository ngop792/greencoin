const postgres = require('postgres');
const sql = postgres('postgresql://zerotohero_owner:SPVe2rokvBf6@ep-bitter-shadow-a5lbwa60.us-east-2.aws.neon.tech/zerotohero?sslmode=require');
(async () => {
  try {
    const result = await sql`select 1 as value`;
    console.log(result);
  } catch (err) {
    console.error('db error', err);
  } finally {
    await sql.end();
  }
})();

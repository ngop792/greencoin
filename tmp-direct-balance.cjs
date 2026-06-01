const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env.local') });
const { getTokenBalanceByEmail } = require('./src/utils/db/actions');
(async () => {
  try {
    console.time('balance');
    const balance = await getTokenBalanceByEmail('test-user@example.com');
    console.timeEnd('balance');
    console.log('balance result', balance);
  } catch (err) {
    console.error('error', err);
  }
})();

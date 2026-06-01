const http = require('http');
const options = {
  hostname: '127.0.0.1',
  port: 3000,
  path: '/api/transfer?email=phuct5042%40gmail.com',
  method: 'GET',
  timeout: 30000,
};
const req = http.request(options, res => {
  console.log('status', res.statusCode);
  console.log('headers', JSON.stringify(res.headers));
  let body = '';
  res.on('data', chunk => {
    console.log('chunk', chunk.toString());
    body += chunk;
  });
  res.on('end', () => {
    console.log('end');
    console.log('body', body);
  });
});
req.on('timeout', () => {
  console.log('req timeout');
  req.destroy();
});
req.on('error', err => console.error('req error', err.message));
req.end();

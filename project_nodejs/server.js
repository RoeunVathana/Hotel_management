const http = require('http');
const app = require('./app');

const startServer = () => {
  const port = Number(process.env.PORT || 3000);
  const server = http.createServer(app);
  server.listen(port, () => console.log(`Project Hotel API listening on port ${port}`));

  const shutdown = (signal) => {
    console.log(`${signal} received; closing API server.`);
    server.close(() => process.exit(0));
  };
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
  return server;
};

module.exports = { startServer };

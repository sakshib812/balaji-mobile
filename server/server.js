/**
 * Balaji Mobile - Server Entry Point
 */

const app = require('./app');

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`[Balaji Mobile] Server running at http://localhost:${PORT}`);
  console.log(`[Balaji Mobile] Health check: http://localhost:${PORT}/api/health`);
  console.log(`[Balaji Mobile] Styleguide: http://localhost:${PORT}/dev/styleguide`);
});

module.exports = server;

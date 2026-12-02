import app from './app.js';

const port = process.env.PORT || 5000;

async function startServer() {
  // Database connection will be called here before listening.
  app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
  });
}

startServer();

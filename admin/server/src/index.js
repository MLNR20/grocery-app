import { app } from './app.js';

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is missing. Set it in .env');
}

const port = process.env.PORT || 5001;

app.listen(port, () => {
  console.log(`Admin server listening on http://localhost:${port}`);
});

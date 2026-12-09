import cors from 'cors';
import express from 'express';

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// In-memory storage: the list resets when the server restarts.
let groceries = [];
let nextId = 1;

function parseItem(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const quantity = body?.quantity ?? 1;
  if (!name) return { error: 'name is required' };
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { error: 'quantity must be a whole number of 1 or more' };
  }
  return { name, quantity, isBought: body?.isBought === true };
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.get('/api/groceries', (_req, res) => res.json(groceries));

app.post('/api/groceries', (req, res) => {
  const { error, ...fields } = parseItem(req.body);
  if (error) return res.status(400).json({ error });

  const item = { id: nextId++, ...fields };
  groceries.push(item);
  res.status(201).json(item);
});

app.put('/api/groceries/:id', (req, res) => {
  const item = groceries.find((g) => g.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: 'not found' });

  const { error, ...fields } = parseItem(req.body);
  if (error) return res.status(400).json({ error });

  Object.assign(item, fields);
  res.json(item);
});

app.delete('/api/groceries/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!groceries.some((g) => g.id === id)) {
    return res.status(404).json({ error: 'not found' });
  }
  groceries = groceries.filter((g) => g.id !== id);
  res.status(204).end();
});

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});

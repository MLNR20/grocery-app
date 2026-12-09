import { Router } from 'express';

import { addressRepository } from './repositories/addressRepository.js';
import { GeocodeError, reverseGeocode } from './services/geocodeService.js';

// Every query is limited to the signed-in user (set by requireAuth).
export const addressRouter = Router();

// Deleted addresses stay in the table but are never shown or changed again.
const ownedBy = (req) => ({ userId: req.user.id, isActive: true });

const isPoint = (latitude, longitude) =>
  Number.isFinite(latitude) &&
  Number.isFinite(longitude) &&
  Math.abs(latitude) <= 90 &&
  Math.abs(longitude) <= 180;

function parseAddress(body) {
  const fields = {};
  for (const [key, max] of [['label', 50], ['address', 300]]) {
    const value = typeof body?.[key] === 'string' ? body[key].trim() : '';
    if (!value || value.length > max) {
      return { error: `${key} is required, up to ${max} characters` };
    }
    fields[key] = value;
  }

  // The map pin is optional, but needs both numbers.
  const latitude = body.latitude ?? null;
  const longitude = body.longitude ?? null;
  const noPin = latitude === null && longitude === null;
  if (!noPin && !isPoint(latitude, longitude)) {
    return { error: 'latitude and longitude must be a valid point' };
  }
  return { fields: { ...fields, latitude, longitude } };
}

addressRouter.param('id', (req, res, next, value) => {
  if (!/^[1-9]\d{0,8}$/.test(value)) {
    return res.status(404).json({ error: 'Not found' });
  }
  next();
});

addressRouter.get('/', async (req, res) => {
  res.json(await addressRepository.findAll(ownedBy(req)));
});

addressRouter.get('/lookup', async (req, res) => {
  const number = (value) => (value ? Number(value) : NaN);
  const latitude = number(req.query.lat);
  const longitude = number(req.query.lng);
  if (!isPoint(latitude, longitude)) {
    return res.status(400).json({ error: 'lat and lng are required' });
  }
  try {
    res.json({ address: await reverseGeocode(latitude, longitude) });
  } catch (err) {
    if (!(err instanceof GeocodeError)) throw err;
    res.status(502).json({ error: 'Address lookup is unavailable' });
  }
});

addressRouter.post('/', async (req, res) => {
  const { fields, error } = parseAddress(req.body);
  if (error) return res.status(400).json({ error });
  const created = await addressRepository.create({
    ...fields,
    userId: req.user.id,
  });
  res.status(201).json(created);
});

addressRouter.put('/:id', async (req, res) => {
  const { fields, error } = parseAddress(req.body);
  if (error) return res.status(400).json({ error });
  const updated = await addressRepository.update(
    Number(req.params.id),
    fields,
    ownedBy(req),
  );
  if (!updated) return res.status(404).json({ error: 'Not found' });
  res.json(updated);
});

// Soft delete: the row stays, with isActive = false.
addressRouter.delete('/:id', async (req, res) => {
  const removed = await addressRepository.update(
    Number(req.params.id),
    { isActive: false },
    ownedBy(req),
  );
  if (!removed) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

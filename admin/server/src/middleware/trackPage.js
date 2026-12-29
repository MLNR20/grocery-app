import { pageRepository } from '../repositories/pageRepository.js';

// Lower case, digits and hyphens: "products", "sign-in".
const NAME = /^[a-z0-9][a-z0-9-]{0,49}$/;
const MAX_TITLE = 100;

/** The page a request body reports, or null if it does not describe one. */
export function parsePage(body) {
  const name = body?.name;
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  if (typeof name !== 'string' || !NAME.test(name)) return null;
  if (!title || title.length > MAX_TITLE) return null;
  return { name, title };
}

/**
 * Stores the page the web app says it is showing. Like the audit log, it writes
 * after the request is answered, so it never slows or fails one: a page that
 * cannot be stored is reported to the console.
 */
export function trackPage({ repository = pageRepository } = {}) {
  return (req, res, next) => {
    const page = parsePage(req.body);
    if (!page) {
      return res.status(400).json({ error: 'name and title are required' });
    }
    res.on('finish', () => {
      repository
        .record(page)
        .catch((error) => console.error('Page not stored:', error));
    });
    next();
  };
}

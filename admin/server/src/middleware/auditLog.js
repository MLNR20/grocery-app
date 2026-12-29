import { auditLogRepository } from '../repositories/auditLogRepository.js';

const MUTATING = ['POST', 'PUT', 'PATCH', 'DELETE'];
const ID =
  /^(\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

// A request can hold anything, so every stored text has a limit.
const MAX_TEXT = 200;
const MAX_FIELDS = 20;
const cut = (text, max = MAX_TEXT) => String(text).slice(0, max);

/**
 * Splits "/api/admin/groceries/5?x=1" into the resource ("admin/groceries")
 * and the id of the record it names ("5"). The query string is dropped, since
 * it can hold tokens.
 */
export function parsePath(url) {
  const path = url.split('?')[0];
  const resource = [];
  let entityId = null;
  for (const segment of path.split('/').filter(Boolean)) {
    if (resource.length === 0 && segment === 'api') continue;
    if (ID.test(segment)) entityId ??= segment;
    else resource.push(segment);
  }
  return { path, resource: resource.join('/') || '/', entityId };
}

function actionOf(req, resource) {
  if (req.method === 'DELETE') return 'delete';
  if (req.method === 'POST') {
    // Sign-in and the like are named for what they do.
    return resource.startsWith('auth/') ? resource.split('/').pop() : 'create';
  }
  // Setting isActive = false is a soft delete, whatever the method.
  return req.body?.isActive === false ? 'delete' : 'update';
}

/** Only the names of the fields sent, never their values. */
function fieldNames(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return [];
  return Object.keys(body)
    .slice(0, MAX_FIELDS)
    .map((name) => cut(name, 50));
}

/**
 * Skips successful token renewals and page visits: every signed-in app does
 * both all the time, which would bury the entries that matter. A refused one is
 * still kept, since it can mean a stolen token is being tried.
 */
const ROUTINE = ['auth/refresh', 'pages/visit'];
const isRoutine = (entry) =>
  ROUTINE.includes(entry.resource) && entry.statusCode < 400;

/**
 * Records who made each request that changes data, once it has been answered.
 * Mount it before the routes. It never slows or fails a request: a log that
 * cannot be written is reported to the console and the request goes on.
 *
 * `skip(entry)` returns true for entries that are not worth keeping.
 *
 * The person is `req.user`, which requireAuth sets, or `res.locals.auditUserId`
 * for routes such as sign-in that find out who it is themselves.
 */
export function auditLog({
  methods = MUTATING,
  repository = auditLogRepository,
  skip = isRoutine,
} = {}) {
  return (req, res, next) => {
    if (!methods.includes(req.method)) return next();

    const started = Date.now();
    res.on('finish', () => {
      const { path, resource, entityId } = parsePath(req.originalUrl);
      const entry = {
        userId: req.user?.id ?? res.locals.auditUserId ?? null,
        action: actionOf(req, resource),
        method: req.method,
        resource: cut(resource),
        entityId: entityId && cut(entityId),
        path: cut(path),
        statusCode: res.statusCode,
        fields: fieldNames(req.body),
        ip: req.ip ? cut(req.ip, 64) : null,
        userAgent: req.get('user-agent') && cut(req.get('user-agent')),
        durationMs: Date.now() - started,
      };
      if (skip(entry)) return;
      repository
        .create(entry)
        .catch((error) => console.error('Audit log not written:', error));
    });
    next();
  };
}

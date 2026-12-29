-- date_created, date_updated and is_active mirror BaseEntity.
CREATE TABLE IF NOT EXISTS roles (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL UNIQUE,
  date_created TIMESTAMPTZ NOT NULL DEFAULT now(),
  date_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active    BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  first_name    TEXT NOT NULL,
  last_name     TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role_id       UUID NOT NULL REFERENCES roles (id),
  date_created  TIMESTAMPTZ NOT NULL DEFAULT now(),
  date_updated  TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active     BOOLEAN NOT NULL DEFAULT true
);

-- Roles used to have numbered ids. This swaps them for GUIDs and keeps each
-- user's role. It does nothing once the ids are GUIDs.
DO $$
BEGIN
  IF (SELECT data_type FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND table_name = 'roles' AND column_name = 'id') = 'integer' THEN
    ALTER TABLE roles ADD COLUMN guid UUID NOT NULL DEFAULT gen_random_uuid();
    ALTER TABLE users ADD COLUMN role_guid UUID;
    UPDATE users SET role_guid = roles.guid
      FROM roles WHERE roles.id = users.role_id;
    ALTER TABLE users DROP COLUMN role_id;
    ALTER TABLE roles DROP COLUMN id;
    ALTER TABLE roles RENAME COLUMN guid TO id;
    ALTER TABLE roles ADD PRIMARY KEY (id);
    ALTER TABLE users RENAME COLUMN role_guid TO role_id;
    ALTER TABLE users ALTER COLUMN role_id SET NOT NULL;
    ALTER TABLE users ADD FOREIGN KEY (role_id) REFERENCES roles (id);
  END IF;
END $$;

-- "Manager" and "manager" are the same role.
CREATE UNIQUE INDEX IF NOT EXISTS roles_name_lower ON roles (lower(name));

INSERT INTO roles (name) VALUES ('admin'), ('customer')
ON CONFLICT (name) DO NOTHING;

-- What a role may do with each resource. The admin role needs no rows.
CREATE TABLE IF NOT EXISTS permissions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id      UUID NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
  resource     TEXT NOT NULL,
  can_read     BOOLEAN NOT NULL DEFAULT false,
  can_write    BOOLEAN NOT NULL DEFAULT false,
  can_update   BOOLEAN NOT NULL DEFAULT false,
  can_delete   BOOLEAN NOT NULL DEFAULT false,
  date_created TIMESTAMPTZ NOT NULL DEFAULT now(),
  date_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active    BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (role_id, resource)
);

-- Deactivating used to be what can_delete allowed, so those grants carry over.
-- Only on the run that adds the column, so a later change is never undone.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_schema = current_schema()
                   AND table_name = 'permissions'
                   AND column_name = 'can_deactivate') THEN
    ALTER TABLE permissions
      ADD COLUMN can_deactivate BOOLEAN NOT NULL DEFAULT false;
    UPDATE permissions SET can_deactivate = can_delete;
  END IF;
END $$;
ALTER TABLE permissions
  ADD COLUMN IF NOT EXISTS can_export_pdf BOOLEAN NOT NULL DEFAULT false;

-- The admin role holds all six on every resource (RESOURCES in
-- entities/permission.js). It may do everything anyway; these rows show it.
INSERT INTO permissions (role_id, resource, can_read, can_write, can_update,
                         can_delete, can_deactivate, can_export_pdf)
SELECT roles.id, resource, true, true, true, true, true, true
FROM roles
CROSS JOIN unnest(ARRAY['categories', 'groceries', 'products', 'roles',
                        'users']) AS resource
WHERE roles.name = 'admin'
ON CONFLICT (role_id, resource) DO NOTHING;

CREATE TABLE IF NOT EXISTS groceries (
  id        SERIAL PRIMARY KEY,
  user_id   INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name      TEXT NOT NULL,
  quantity  INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  is_bought BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash   TEXT NOT NULL UNIQUE,
  expires_at   TIMESTAMPTZ NOT NULL,
  date_created TIMESTAMPTZ NOT NULL DEFAULT now(),
  date_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active    BOOLEAN NOT NULL DEFAULT true
);

-- For a groceries table made before items had owners. This fails, without
-- changing anything, if that table already holds rows.
ALTER TABLE groceries ADD COLUMN IF NOT EXISTS
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS groceries_user_id ON groceries (user_id);

-- Deleting an item only marks it inactive. Existing rows stay active.
ALTER TABLE groceries
  ADD COLUMN IF NOT EXISTS date_created TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS date_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS is_active    BOOLEAN NOT NULL DEFAULT true;

-- One active item per name on a user's list, ignoring case. This fails, without
-- changing anything, if the table already holds such duplicates.
CREATE UNIQUE INDEX IF NOT EXISTS groceries_one_active_name
  ON groceries (user_id, lower(name)) WHERE is_active;

CREATE TABLE IF NOT EXISTS products (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL UNIQUE,
  category     TEXT NOT NULL,
  unit         TEXT NOT NULL,
  date_created TIMESTAMPTZ NOT NULL DEFAULT now(),
  date_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active    BOOLEAN NOT NULL DEFAULT true
);

-- Starter products. To remove one, set is_active = false rather than deleting
-- it, or the next db:init adds it again.
INSERT INTO products (name, category, unit) VALUES
  ('Fresh Milk', 'Dairy', '1 L'),
  ('Eggs', 'Dairy', '12 pieces'),
  ('White Bread', 'Bakery', '1 loaf'),
  ('Rice', 'Pantry', '5 kg'),
  ('Bananas', 'Fruit', '1 kg'),
  ('Tomatoes', 'Vegetables', '500 g'),
  ('Chicken Breast', 'Meat', '500 g'),
  ('Ground Coffee', 'Pantry', '200 g')
ON CONFLICT (name) DO NOTHING;

-- What products are filed under. A name is unique among active categories, so
-- a deactivated one's name can be used again.
CREATE TABLE IF NOT EXISTS categories (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  date_created TIMESTAMPTZ NOT NULL DEFAULT now(),
  date_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active    BOOLEAN NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX IF NOT EXISTS categories_one_active_name
  ON categories (lower(name)) WHERE is_active;

-- An empty table starts as the categories products already name in text.
INSERT INTO categories (name)
SELECT DISTINCT ON (lower(category)) category FROM products
WHERE NOT EXISTS (SELECT 1 FROM categories)
ORDER BY lower(category), category
ON CONFLICT DO NOTHING;

-- Each product points at its category. The category text stays beside it, kept
-- in step by the API, so the app's product list reads the same as before. It is
-- nullable here so this can run on products made before categories existed.
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS category_id INTEGER REFERENCES categories (id);
CREATE INDEX IF NOT EXISTS products_category_id ON products (category_id);

-- Links any product not yet linked to the category its text names.
UPDATE products SET category_id = c.id, category = c.name
FROM categories c
WHERE products.category_id IS NULL
  AND c.is_active
  AND lower(c.name) = lower(products.category);

-- Where a user wants orders delivered. The map pin is optional.
CREATE TABLE IF NOT EXISTS addresses (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  label        TEXT NOT NULL,
  address      TEXT NOT NULL,
  latitude     DOUBLE PRECISION,
  longitude    DOUBLE PRECISION,
  date_created TIMESTAMPTZ NOT NULL DEFAULT now(),
  date_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active    BOOLEAN NOT NULL DEFAULT true,
  CHECK ((latitude IS NULL) = (longitude IS NULL))
);
CREATE INDEX IF NOT EXISTS addresses_user_id ON addresses (user_id);

-- A user's order. What was ordered is in order_items.
CREATE TABLE IF NOT EXISTS orders (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  date_created TIMESTAMPTZ NOT NULL DEFAULT now(),
  date_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active    BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS orders_user_id ON orders (user_id);

-- unit_price is what one unit cost when ordered, so it is kept here.
CREATE TABLE IF NOT EXISTS order_items (
  id           SERIAL PRIMARY KEY,
  order_id     INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id   INTEGER NOT NULL REFERENCES products (id),
  quantity     INTEGER NOT NULL CHECK (quantity > 0),
  unit_price   NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  date_created TIMESTAMPTZ NOT NULL DEFAULT now(),
  date_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active    BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS order_items_order_id ON order_items (order_id);

-- Forgotten-password links. Only a hash of each token is stored.
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash   TEXT NOT NULL UNIQUE,
  expires_at   TIMESTAMPTZ NOT NULL,
  date_created TIMESTAMPTZ NOT NULL DEFAULT now(),
  date_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active    BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS password_reset_tokens_user_id
  ON password_reset_tokens (user_id);

-- Who changed what. Written by the audit log middleware, never edited.
CREATE TABLE IF NOT EXISTS audit_logs (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER REFERENCES users (id) ON DELETE SET NULL,
  action       TEXT NOT NULL,
  method       TEXT NOT NULL,
  resource     TEXT NOT NULL,
  entity_id    TEXT,
  path         TEXT NOT NULL,
  status_code  INTEGER NOT NULL,
  fields       TEXT[] NOT NULL DEFAULT '{}',
  ip           TEXT,
  user_agent   TEXT,
  duration_ms  INTEGER NOT NULL,
  date_created TIMESTAMPTZ NOT NULL DEFAULT now(),
  date_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active    BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS audit_logs_user_id ON audit_logs (user_id);
CREATE INDEX IF NOT EXISTS audit_logs_record ON audit_logs (resource, entity_id);

-- Each screen the web app has shown, once. Written by the page middleware.
CREATE TABLE IF NOT EXISTS pages (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL UNIQUE,
  title        TEXT NOT NULL,
  date_created TIMESTAMPTZ NOT NULL DEFAULT now(),
  date_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active    BOOLEAN NOT NULL DEFAULT true
);

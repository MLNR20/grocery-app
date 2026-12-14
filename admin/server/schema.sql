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

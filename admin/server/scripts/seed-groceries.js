// Adds 50 sample grocery items to one account's list, for trying out the list,
// search and History. Safe to run again: names already on the list are skipped.
//
//   npm run db:seed-groceries -- someone@example.com
import { pool } from '../src/db.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: npm run db:seed-groceries -- <account email>');
  process.exit(1);
}

const NAMES = [
  'Apples', 'Avocados', 'Bananas', 'Blueberries', 'Broccoli',
  'Butter', 'Carrots', 'Cheddar Cheese', 'Chicken Thighs', 'Chickpeas',
  'Cooking Oil', 'Corn Flakes', 'Cucumbers', 'Dish Soap', 'Dried Pasta',
  'Eggs', 'Flour', 'Garlic', 'Ginger', 'Greek Yogurt',
  'Green Beans', 'Ground Beef', 'Honey', 'Ice Cream', 'Jasmine Rice',
  'Ketchup', 'Lemons', 'Lettuce', 'Mangoes', 'Milk',
  'Mushrooms', 'Oats', 'Olive Oil', 'Onions', 'Orange Juice',
  'Paper Towels', 'Peanut Butter', 'Pineapple', 'Potatoes', 'Salmon Fillets',
  'Salt', 'Soy Sauce', 'Spinach', 'Strawberries', 'Sugar',
  'Tea Bags', 'Tomatoes', 'Tuna Cans', 'White Bread', 'Zucchini',
];

const { rows: users } = await pool.query(
  'SELECT id FROM users WHERE email = $1 AND is_active',
  [email],
);
if (!users.length) {
  console.error(`No active account with the email ${email}`);
  await pool.end();
  process.exit(1);
}

let added = 0;
for (const [i, name] of NAMES.entries()) {
  const { rowCount } = await pool.query(
    `INSERT INTO groceries (user_id, name, quantity, is_bought)
     VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
    // Quantities 1 to 6; every fourth item is already bought.
    [users[0].id, name, (i % 6) + 1, i % 4 === 3],
  );
  added += rowCount;
}

console.log(`Added ${added} of ${NAMES.length} items to ${email}'s list.`);
await pool.end();

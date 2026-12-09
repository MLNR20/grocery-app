// Public sign-up only makes customers. Admins are created from this script.
import { createInterface } from 'node:readline/promises';

import { pool } from '../src/db.js';
import { ROLES } from '../src/entities/role.js';
import { userRepository } from '../src/repositories/userRepository.js';
import { checkNewUser, createUser } from '../src/services/userService.js';

const input = createInterface({ input: process.stdin, output: process.stdout });
const details = {
  firstName: await input.question('First name: '),
  lastName: await input.question('Last name: '),
  email: await input.question('Email: '),
  password: await input.question('Password (8+ characters): '),
};
input.close();

const error = checkNewUser(details);
if (error) {
  console.error(error);
  process.exitCode = 1;
} else if (await userRepository.findByEmail(details.email)) {
  console.error('That email already exists.');
  process.exitCode = 1;
} else {
  await createUser(details, ROLES.admin);
  console.log('Admin created.');
}

await pool.end();

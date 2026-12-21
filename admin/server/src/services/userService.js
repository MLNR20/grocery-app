import bcrypt from 'bcryptjs';

import { roleRepository } from '../repositories/roleRepository.js';
import { userRepository } from '../repositories/userRepository.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/** Returns an error message, or null when the details are usable. */
export function checkNewUser({ firstName, lastName, email, password }) {
  if (!text(firstName) || !text(lastName)) {
    return 'First name and last name are required';
  }
  if (!EMAIL.test(text(email))) return 'A valid email is required';
  return checkPassword(password);
}

/** Returns an error message, or null when the password is acceptable. */
export function checkPassword(password) {
  // bcrypt only reads the first 72 bytes.
  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  ) {
    return 'Password must be 8 to 72 characters';
  }
  return null;
}

export const hashPassword = (password) => bcrypt.hash(password, 12);

export async function createUser(details, roleName) {
  const role = await roleRepository.findByName(roleName);
  if (!role) throw new Error(`Role "${roleName}" is missing. Run npm run db:init`);

  const user = await userRepository.create({
    firstName: text(details.firstName),
    lastName: text(details.lastName),
    email: text(details.email).toLowerCase(),
    passwordHash: await hashPassword(details.password),
    roleId: role.id,
  });
  user.role = role;
  return user;
}

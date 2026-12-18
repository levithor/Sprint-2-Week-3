import bcrypt from "bcrypt"; // or "bcryptjs"

async function verifyPassword(plainPassword: string, storedHash: string): Promise<boolean> {
  return bcrypt.compare(plainPassword, storedHash);
}

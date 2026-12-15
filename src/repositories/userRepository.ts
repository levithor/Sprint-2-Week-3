import { eq } from 'drizzle-orm';
import { 
    db,
    type DatabaseExecutor,
} from '../db/index.js';
import { users } from '../db/schema.js';

export async function findById(
    id: number,
    executor: DatabaseExecutor = db
) {
    const result = await executor
        .select({
            id: users.id,
        })
        .from(users)
        .where(eq(users.id, id))
        .limit(1);
    
    return result[0] ?? null;
}
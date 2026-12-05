# Prisma Developer Guide

This guide provides instructions on how to manage the database schema and Prisma Client in the MenaTube project.

## Common Commands

| Command | Purpose | When to use |
|---------|---------|-------------|
| `npx prisma generate` | Updates the Prisma Client | After any change to `schema.prisma`. |
| `npx prisma migrate dev` | Creates and runs a migration | To update the database schema while **preserving data**. |
| `npx prisma db push` | Syncs schema without migrations | For quick prototyping. **Warning: May reset database.** |
| `npx prisma studio` | Opens a database GUI | To view or edit data in a browser. |
| `npx prisma db seed` | Seeds the database | To populate the DB with initial/test data. |

---

## 🛠 Workflow: Changing the Schema

When you need to add a new field, model, or relationship:

1.  **Edit the Schema**: Modify `src/prisma/schema.prisma`.
2.  **Create a Migration**:
    ```bash
    npx prisma migrate dev --name describe_your_change
    ```
    *This will generate a SQL file in `prisma/migrations` and update your database safely.*
3.  **Generate Client**: (Done automatically by `migrate dev`, but you can run it manually):
    ```bash
    npx prisma generate
    ```

---

## Important Considerations

### Data Loss Warning (`db push`)
Running `npx prisma db push` is fast but dangerous. If you make a breaking change (like adding a required field without a default), Prisma may ask to **reset the database**, which **deletes all data**. 
*   **Recommendation**: Use `migrate dev` for work you want to keep.

### Environment Variables
Ensure your `.env` file has a valid `DATABASE_URL`:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/menatube?schema=public"
```

### Team Collaboration
*   Always commit the `schema.prisma` AND the `migrations/` folder.
*   After pulling changes from others, run `npm install` and `npx prisma migrate dev` to sync your local DB.

---

## Debugging
If you see errors like `PrismaClientKnownRequestError` or "Column does not exist":
1.  Check if you forgot to run your migrations.
2.  Run `npx prisma generate` to ensure your TypeScript types match the schema.
3.  Use `npx prisma studio` to inspect the actual database structure.

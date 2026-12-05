import { createClerkClient } from '@clerk/clerk-sdk-node';
import prisma from '../database/prisma.js';
import User from '../entities/user.js';

const clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

export default class UserRepository {
  /**
   * @description find user by clerk id
   * @param clerkId clerk id
   * @returns user
   */
  async findByClerkId(clerkId: string) {
    let user = await prisma.user.findUnique({
      where: { clerkId },
      include: { channels: true }
    });

    // Auto-create user in local DB if authenticated in Clerk but missing locally
    if (!user) {
      try {
        const clerkUser = await clerkClient.users.getUser(clerkId);
        if (clerkUser) {
          const name = `${clerkUser.firstName ?? ''} ${clerkUser.lastName ?? ''}`.trim() || 'Unknown User';
          user = await prisma.user.create({
            data: {
              clerkId,
              name,
              image: clerkUser.imageUrl || '',
            },
            include: { channels: true }
          });
        }
      } catch (error) {
        console.error(`[UserRepository] Failed to sync user ${clerkId} from Clerk:`, error);
      }
    }

    // Auto-create channel if user exists but has no channel
    if (user && (!user.channels || user.channels.length === 0)) {
      try {
        await prisma.channel.create({
          data: {
            userId: user.id,
            name: user.name,
            description: `The legendary channel of ${user.name}`,
          }
        });
        
        // Refresh user data with the channel
        user = await prisma.user.findUnique({
          where: { id: user.id },
          include: { channels: true }
        });
      } catch (error) {
        console.error(`[UserRepository] Failed to create channel for user ${user?.id}:`, error);
      }
    }

    return user ? new User(user) : null;
  }

  /**
   * @description save user
   * @param user user
   * @returns user
   */
  async save(user: any) {
    const userData = await prisma.user.upsert({
      where: { clerkId: user.clerkId },
      update: {
        name: user.name,
        image: user.image,
      },
      create: {
        clerkId: user.clerkId,
        name: user.name,
        image: user.image,
      },
    });
    return new User(userData);
  }

  /**
   * @description get all users
   * @returns array of users
   */
  async getUsers() {
    return await prisma.user.findMany();
  }
}

import type { User } from "@prisma/client"
import { prisma } from "../config/db"

export const getUserByEmail = async (email: string): Promise<User | null> => {
	const user = await prisma.user.findUnique({
		where: {
			email: email
		}
	})
	return user
}

export const getUserById = async (id: number): Promise<User | null> => {
	const user = await prisma.user.findUnique({
		where: {
			id
		}
	})
	return user
}

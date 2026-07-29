import { DefaultSession } from "next-auth";
import { Role } from "@prisma/client";

// Augment the NextAuth Session type so session.user.id and session.user.role
// are typed throughout the app — no more `session.user.id` casts.
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    role: Role;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
  }
}

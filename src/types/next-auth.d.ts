import type { Role } from "@/models/User";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      role: Role;
      centerId?: string | null;
    };
  }

  interface User {
    role: Role;
    centerId?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    centerId?: string | null;
  }
}

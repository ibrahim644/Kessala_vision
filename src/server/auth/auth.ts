import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "./password";

type DemoUser = {
  id: string;
  name: string;
  email: string;
  username: string;
  role: string;
};

const demoUsers: DemoUser[] = [
  { id: "demo-admin", name: "Kessala Admin", username: "kessalaadmin", email: "kessalaadmin@kessala.local", role: "Administrator" },
  { id: "demo-director", name: "Kessala Director", username: "kessaladirector", email: "kessaladirector@kessala.local", role: "Director of Publication" },
  { id: "demo-editor", name: "Kessala Editor", username: "kessalaeditor", email: "kessalaeditor@kessala.local", role: "Editor-in-Chief" },
  { id: "demo-journalist", name: "Kessala Journalist", username: "kessalajournalist", email: "kessalajournalist@kessala.local", role: "Journalist / Correspondent" },
  { id: "demo-reviewer", name: "Kessala Reviewer", username: "kessalareview", email: "kessalareview@kessala.local", role: "Proofreader / Reviewer" },
  { id: "demo-audiovisual", name: "Kessala Audio", username: "kessalaaudio", email: "kessalaaudio@kessala.local", role: "Audiovisual Manager" },
];

const demoPasswords: Record<string, string> = {
  kessalaadmin: "Kessala@123",
  kessaladirector: "Kessala.com",
  kessalaeditor: "Kessala.com",
  kessalajournalist: "Kessala.com",
  kessalareview: "Kessala.com",
  kessalaaudio: "Kessala.com",
};

if (!process.env.AUTH_URL && process.env.VERCEL_URL) {
  process.env.AUTH_URL = `https://${process.env.VERCEL_URL}`;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  pages: {
    signIn: "/fr/admin/login",
  },
  providers: [
    Credentials({
      name: "Newsroom account",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const username = String(credentials?.username ?? "").trim().toLowerCase();
        const password = String(credentials?.password ?? "");
        if (!username || !password) return null;

        const databaseConfigured =
          process.env.DATABASE_URL &&
          !process.env.DATABASE_URL.includes("USER:PASSWORD") &&
          !process.env.DATABASE_URL.includes("@HOST");

        if (databaseConfigured) {
          try {
            const user = await prisma.user.findUnique({
              where: { username },
              include: { roles: { include: { role: true } } },
            });
            if (!user || user.status !== "ACTIVE" || !user.passwordHash) return null;
            if (!verifyPassword(password, user.passwordHash)) return null;

            return {
              id: user.id,
              name: user.name,
              email: user.email,
              image: user.image,
              role: user.roles.map((entry) => entry.role.name).join(", "),
            };
          } catch (error) {
            console.warn("Database login lookup failed; checking the built-in demo account", error);
          }
        }

        const user = demoUsers.find((entry) => entry.username === username);
        if (!user || demoPasswords[username] !== password) return null;
        return user;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = "role" in user ? user.role : undefined;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        (session.user as typeof session.user & { role?: string }).role =
          typeof token.role === "string" ? token.role : "Journalist / Correspondent";
      }
      return session;
    },
  },
});

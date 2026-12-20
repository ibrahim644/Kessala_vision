import { randomBytes, scryptSync } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

async function main() {
  const categories = [
    ["niger", "Niger"],
    ["diffa", "Diffa"],
    ["afrique", "Afrique"],
    ["international", "International"],
    ["politique", "Politique"],
    ["societe", "Société"],
    ["economie", "Économie"],
    ["education", "Éducation"],
    ["sante", "Santé"],
    ["environnement", "Environnement"],
    ["culture", "Culture"],
    ["reportages", "Reportages"],
  ] as const;

  for (const [slug, name] of categories) {
    await prisma.category.upsert({
      where: { slug },
      update: { name },
      create: { slug, name },
    });
  }

  const permissions = [
    ["articles.view", "Voir les articles"],
    ["articles.create", "Créer des articles"],
    ["articles.submit", "Soumettre des articles"],
    ["articles.review", "Relire et approuver éditorialement"],
    ["articles.publish", "Publier ou programmer"],
    ["translations.manage", "Gérer les traductions"],
    ["media.manage", "Gérer les médias"],
    ["users.manage", "Gérer les utilisateurs"],
    ["system.manage", "Gérer les paramètres système"],
  ] as const;

  for (const [key, description] of permissions) {
    await prisma.permission.upsert({
      where: { key },
      update: { description },
      create: { key, description },
    });
  }

  const roles = [
    "Administrator",
    "Director of Publication",
    "Editor-in-Chief",
    "Journalist / Correspondent",
    "Proofreader / Reviewer",
    "Audiovisual Manager",
  ];

  for (const name of roles) {
    await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  const assignments: Record<string, string[]> = {
    Administrator: ["articles.view", "users.manage", "system.manage"],
    "Director of Publication": ["articles.view", "articles.review", "articles.publish", "translations.manage", "media.manage"],
    "Editor-in-Chief": ["articles.view", "articles.review", "translations.manage", "media.manage"],
    "Journalist / Correspondent": ["articles.view", "articles.create", "articles.submit", "translations.manage"],
    "Proofreader / Reviewer": ["articles.view", "articles.review", "translations.manage"],
    "Audiovisual Manager": ["articles.view", "media.manage"],
  };

  for (const [roleName, permissionKeys] of Object.entries(assignments)) {
    const role = await prisma.role.findUnique({ where: { name: roleName } });
    if (!role) continue;
    for (const key of permissionKeys) {
      const permission = await prisma.permission.findUnique({ where: { key } });
      if (!permission) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
        update: {},
        create: { roleId: role.id, permissionId: permission.id },
      });
    }
  }

  await prisma.user.deleteMany({
    where: {
      username: null,
      email: {
        in: [
          "admin@kessala.local",
          "director@kessala.local",
          "editor@kessala.local",
          "journalist@kessala.local",
          "reviewer@kessala.local",
          "media@kessala.local",
        ],
      },
    },
  });

  const users = [
    ["Kessala Admin", "kessalaadmin", "kessalaadmin@kessala.local", "Kessala@123", "Administrator"],
    ["Kessala Director", "kessaladirector", "kessaladirector@kessala.local", "Kessala.com", "Director of Publication"],
    ["Kessala Editor", "kessalaeditor", "kessalaeditor@kessala.local", "Kessala.com", "Editor-in-Chief"],
    ["Kessala Journalist", "kessalajournalist", "kessalajournalist@kessala.local", "Kessala.com", "Journalist / Correspondent"],
    ["Kessala Reviewer", "kessalareview", "kessalareview@kessala.local", "Kessala.com", "Proofreader / Reviewer"],
    ["Kessala Audio", "kessalaaudio", "kessalaaudio@kessala.local", "Kessala.com", "Audiovisual Manager"],
  ] as const;

  for (const [name, username, email, password, roleName] of users) {
    const user = await prisma.user.upsert({
      where: { email },
      update: { name, username, passwordHash: hashPassword(password), status: "ACTIVE" },
      create: {
        name,
        username,
        email,
        passwordHash: hashPassword(password),
        status: "ACTIVE",
      },
    });
    const role = await prisma.role.findUnique({ where: { name: roleName } });
    if (role) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: role.id } },
        update: {},
        create: { userId: user.id, roleId: role.id },
      });
    }
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

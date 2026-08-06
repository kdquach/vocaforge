import { prisma } from "@/lib/prisma";

export default async function Home() {
  const userCount = await prisma.user.count();

  return (
    <main>
      <h1>VocaForge</h1>
      <p>Users: {userCount}</p>
    </main>
  );
}

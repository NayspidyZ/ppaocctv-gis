import { redirect } from "next/navigation";
import GisApp from "@/components/GisApp";
import { getServerSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getServerSession();

  if (!session) {
    redirect("/login");
  }

  return (
    <GisApp
      initialUser={{
        username: session.username,
        name: session.name,
        role: session.role,
      }}
    />
  );
}

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { LogMetricClient } from "./LogMetricClient";

// Server wrapper: reads accessibility prefs from DB server-side (same
// pattern as the root layout) so the client component renders with the
// correct voiceOnlyMode value on first paint — no loading state or
// flicker needed.
export default async function LogMetricPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const profile = await db.profile.findUnique({
    where: { userId: session.user.id },
    select: { voiceOnlyMode: true },
  });

  return <LogMetricClient voiceOnlyMode={profile?.voiceOnlyMode ?? false} />;
}

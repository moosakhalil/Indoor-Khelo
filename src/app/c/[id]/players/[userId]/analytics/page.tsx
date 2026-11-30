import { redirect } from "next/navigation";

// Form, Runs and Duels are tabs of the player page. Old links to this address still work.
export default async function PlayerAnalyticsPage({ params, searchParams }: { params: Promise<{ id: string; userId: string }>; searchParams: Promise<{ tab?: string; metric?: string }> }) {
  const { id, userId } = await params;
  const q = await searchParams;
  const tab = q.tab === "runs" || q.tab === "duels" ? q.tab : "form";
  redirect(`/c/${id}/players/${userId}?tab=${tab}${q.metric === "wickets" ? "&metric=wickets" : ""}`);
}

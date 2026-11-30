import TeamColors from "@/components/TeamColors";

// Every page of a community shows its teams in the same, different colours.
export default async function CommunityLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <TeamColors communityId={id} />
      {children}
    </>
  );
}

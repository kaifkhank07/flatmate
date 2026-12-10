import UserDetailsPage from "@/components/my/user/profile/UserDetailsPage";

export default async function AdminUserDetailsRoute({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const resolvedParams = await params;
  return <UserDetailsPage userId={resolvedParams.id} eyebrow="Admin Panel" />;
}

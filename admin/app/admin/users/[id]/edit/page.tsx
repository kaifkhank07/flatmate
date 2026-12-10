import EditUserProfilePage from "@/components/my/user/profile/EditUserProfilePage";

export default async function AdminUserEditProfileRoute({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const resolvedParams = await params;
  return <EditUserProfilePage userId={resolvedParams.id} eyebrow="Admin Panel" />;
}

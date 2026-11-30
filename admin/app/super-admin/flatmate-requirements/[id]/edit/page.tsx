import EditFlatmateRequirementPage from "@/components/my/listing/flatmate/EditFlatmateRequirementPage";

export default async function SuperAdminFlatmateRequirementEditRoute({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const resolvedParams = await params;
  return (
    <EditFlatmateRequirementPage
      requirementId={resolvedParams.id}
      eyebrow="Super Admin Panel"
    />
  );
}

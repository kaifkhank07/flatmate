import FlatmateRequirementDetailsPage from "@/components/my/listing/flatmate/FlatmateRequirementDetailsPage";

export default async function AdminFlatmateRequirementDetailsRoute({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const resolvedParams = await params;
  return (
    <FlatmateRequirementDetailsPage
      requirementId={resolvedParams.id}
      eyebrow="Admin Panel"
    />
  );
}

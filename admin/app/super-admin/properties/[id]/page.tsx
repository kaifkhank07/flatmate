import PropertyDetailsPage from "@/components/my/listing/property/PropertyDetailsPage";

export default async function SuperAdminPropertyDetailsRoute({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const resolvedParams = await params;
  return <PropertyDetailsPage propertyId={resolvedParams.id} eyebrow="Super Admin Panel" />;
}

import EditPropertyPage from "@/components/my/listing/property/EditPropertyPage";

export default async function AdminPropertyEditRoute({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const resolvedParams = await params;
  return <EditPropertyPage propertyId={resolvedParams.id} eyebrow="Admin Panel" />;
}

import { EditListingPage } from "@/components/listings/listing-editor";

export default async function EditListingRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditListingPage id={id} />;
}

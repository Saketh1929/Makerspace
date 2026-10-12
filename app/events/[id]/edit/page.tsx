import { EditEventForm } from "@/components/events/edit-event-form";

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditEventForm eventId={id} />;
}

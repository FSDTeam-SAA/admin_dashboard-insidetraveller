"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { tripsApi } from "@/lib/api";
import type { Trip } from "@/lib/trip-form";
import { Skeleton } from "@/components/ui/skeleton";
import { TripFormPage } from "@/components/trips/trip-form-page";

export default function EditTripPage() {
  const { id } = useParams<{ id: string }>();

  // The form copies this data once, so always start from a fresh response and never refetch
  // underneath the user while they are editing.
  const { data: trip, isLoading } = useQuery({
    queryKey: ["trip-edit", id],
    queryFn: async () => (await tripsApi.getById(id)).data.data.trip as Trip,
    staleTime: Infinity,
    gcTime: 0,
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!trip) {
    return <div className="text-gray-400 text-center py-12">Trip not found</div>;
  }

  return <TripFormPage key={trip._id} trip={trip} />;
}

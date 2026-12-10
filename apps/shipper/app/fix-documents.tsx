import React from "react";
import { useLocalSearchParams } from "expo-router";
import { FixDocuments } from "@/components/FixDocuments";
import { parseLoadId } from "@/lib/loads";

export default function FixDocumentsScreen() {
  const { trackingId } = useLocalSearchParams<{ trackingId: string }>();
  return <FixDocuments loadId={parseLoadId(trackingId)} />;
}

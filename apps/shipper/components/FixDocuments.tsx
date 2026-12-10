import React, { useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { getMarket } from "@a2b/core";
import { apiErrorMessage } from "@a2b/api-client";
import { confirmAction, notify } from "@a2b/features";
import { Button, ScreenHeader, Text, colors, layout, spacing } from "@a2b/ui";
import { api } from "@/lib/session";
import {
  shipmentRoute,
  uploadLoadDocument,
  useInvalidateLoads,
  useLoadDocuments,
  useShipment,
} from "@/lib/loads";
import { LoadState } from "./LoadState";
import { DocumentRow } from "./create-load/DocumentRow";

export function FixDocuments({ loadId }: { loadId: number | undefined }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const shipment = useShipment(loadId);
  const documents = useLoadDocuments(loadId, !!shipment.data?.isImport);
  const invalidateLoads = useInvalidateLoads();
  const [busy, setBusy] = useState<string | null>(null);
  const operation = useRef(false);
  const load = shipment.data;
  const editable = load?.status === "DRAFT" && load.isImport;
  const refresh = async () => {
    if (!loadId) return;
    await Promise.all([
      load?.isImport ? documents.refetch() : Promise.resolve(),
      shipment.refetch(),
    ]);
  };

  const replaceDocument = async (requirementId: string) => {
    if (!loadId || !editable || operation.current) return;
    operation.current = true;
    setBusy(requirementId);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (permission.status !== "granted") {
        notify(
          "Camera permission needed",
          "Camera access is required to scan documents.",
        );
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.9,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      await uploadLoadDocument(loadId, requirementId, {
        uri: asset.uri,
        // Camera files have random names; staff and the driver see this one
        name: `${requirementId}_scan.jpg`,
        mimeType: asset.mimeType ?? "image/jpeg",
      });
      await invalidateLoads();
      await refresh();
    } catch (err) {
      notify("Couldn’t replace document", apiErrorMessage(err));
      await refresh();
    } finally {
      operation.current = false;
      setBusy(null);
    }
  };

  const submit = async () => {
    if (
      !loadId ||
      !editable ||
      operation.current ||
      !documents.data?.length ||
      documents.data.some((doc) => doc.reviewStatus === "REJECTED")
    )
      return;
    operation.current = true;
    setBusy("submit");
    try {
      await api.loads.publish({ params: { id: loadId } });
      await invalidateLoads();
      router.replace({
        pathname: "/create-load/status",
        params: { state: "confirmed", trackingId: String(loadId) },
      });
    } catch (err) {
      notify("Couldn’t submit load", apiErrorMessage(err));
      await refresh();
    } finally {
      operation.current = false;
      setBusy(null);
    }
  };

  const cancel = async () => {
    if (!loadId || !editable || operation.current) return;
    operation.current = true;
    setBusy("cancel");
    try {
      const confirmed = await confirmAction({
        title: "Cancel load?",
        message: "Are you sure you want to cancel this load?",
        confirmLabel: "Cancel load",
        destructive: true,
      });
      if (!confirmed) return;
      await api.loads.cancel({ params: { id: loadId }, body: {} });
      await invalidateLoads();
      router.replace("/(tabs)");
    } catch (err) {
      notify("Couldn’t cancel", apiErrorMessage(err));
    } finally {
      operation.current = false;
      setBusy(null);
    }
  };

  const error = !loadId
    ? new Error("Invalid load")
    : shipment.error || (load?.isImport && documents.error);
  const empty = load?.isImport && documents.data?.length === 0;
  const waiting = !load || (load.isImport && !documents.data);
  const catalog = load ? getMarket(load.market).documents : [];
  const sorted = [...(documents.data ?? [])].sort(
    (a, b) =>
      Number(b.reviewStatus === "REJECTED") -
      Number(a.reviewStatus === "REJECTED"),
  );

  return (
    <View style={styles.container}>
      <ScreenHeader title="Fix documents" onBackPress={() => router.back()} />
      {error || empty || waiting ? (
        <LoadState
          error={error || (empty ? new Error("No documents found") : undefined)}
          onRetry={loadId ? () => void refresh() : undefined}
        />
      ) : !editable ? (
        <View style={styles.content}>
          <Text>This load no longer needs document replacements.</Text>
          <Button
            title="View load"
            onPress={() => router.replace(shipmentRoute(load))}
          />
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.content}>
            <Text tone="secondary">
              A2B couldn’t accept some customs documents. Replace the sent-back
              files, then submit again.
            </Text>
            {sorted.map((doc) => (
              <View key={doc.id} style={styles.document}>
                <DocumentRow
                  document={
                    catalog.find((entry) => entry.id === doc.requirementId) ?? {
                      id: doc.requirementId,
                      label: doc.requirementId,
                      issuer: "Customs",
                    }
                  }
                  onServer
                  originalName={doc.originalName}
                  reviewStatus={doc.reviewStatus}
                  reviewNote={doc.reviewNote}
                />
                {doc.reviewStatus === "REJECTED" && (
                  <Button
                    title={
                      busy === doc.requirementId
                        ? "Replacing document…"
                        : "Replace"
                    }
                    accessibilityLabel={`Replace ${catalog.find((entry) => entry.id === doc.requirementId)?.label ?? doc.requirementId}`}
                    variant="secondary"
                    disabled={!!busy}
                    loading={busy === doc.requirementId}
                    onPress={() => void replaceDocument(doc.requirementId)}
                  />
                )}
              </View>
            ))}
          </ScrollView>
          <View
            style={[
              styles.footer,
              { paddingBottom: Math.max(insets.bottom, spacing.lg) },
            ]}
          >
            <Button
              title="Submit again"
              onPress={() => void submit()}
              loading={busy === "submit"}
              disabled={
                !!busy ||
                documents.isFetching ||
                shipment.isFetching ||
                sorted.some((doc) => doc.reviewStatus === "REJECTED")
              }
            />
            <Button
              title="Cancel load"
              variant="ghost"
              onPress={() => void cancel()}
              disabled={!!busy}
              loading={busy === "cancel"}
            />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: layout.gutter, gap: spacing.xl },
  document: { gap: spacing.sm },
  footer: {
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});

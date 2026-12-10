import React, { useState, useEffect, useRef } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { confirmAction, notify } from "@a2b/features";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock } from "lucide-react-native";
import { useShipmentStore, type DraftDocument } from "@/store/useShipmentStore";
import {
  Button,
  ScreenHeader,
  Text,
  TextField,
  colors,
  layout,
  spacing,
} from "@a2b/ui";
import { useMarket } from "@/store/useMarket";
import { documentsFor } from "@a2b/core";
import { apiErrorMessage } from "@a2b/api-client";
import { api } from "@/lib/session";
import {
  loadKeys,
  newLoadBody,
  uploadLoadDocument,
  useInvalidateLoads,
} from "@/lib/loads";
import {
  DocumentRow,
  type LoadDocumentRequirement,
} from "@/components/create-load/DocumentRow";
import { DocumentActionSheet } from "@/components/create-load/DocumentActionSheet";

type SlotName = string;

export default function DocumentVaultScreen() {
  const router = useRouter();
  const market = useMarket();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const draft = useShipmentStore((state) => state.draft);
  const setDraft = useShipmentStore((state) => state.setDraft);
  const clearDraft = useShipmentStore((state) => state.clearDraft);
  const resetRouteState = useShipmentStore((state) => state.resetRouteState);
  const pickupLocation = useShipmentStore((state) => state.pickupLocation);
  const dropoffLocation = useShipmentStore((state) => state.dropoffLocation);

  const cargo = draft?.cargo ?? { type: "GENERAL_CARGO" as const };

  const [containerId, setContainerId] = useState(draft?.containerId ?? "");

  const [uploadedFiles, setUploadedFiles] = useState<
    Record<SlotName, DraftDocument | null>
  >(() => ({ ...draft?.documents }));
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Server draft created on a previous (failed) submit, reused on retry and kept with a saved draft.
  const [serverLoadId, setServerLoadId] = useState<number | null>(
    draft?.serverLoadId ?? null,
  );
  const invalidateLoads = useInvalidateLoads();
  const queryClient = useQueryClient();

  // Which documents this load needs depends on the market and the cargo sector.
  const { required: localRequiredDocs } = documentsFor(market.documents, cargo);

  // Once the load exists on the API, it says which documents are still missing
  // (some may have been uploaded by an earlier attempt). Until that answer
  // arrives, or when offline, the local catalog stands in.
  const requirementsKey = [
    ...loadKeys.detail(serverLoadId ?? 0),
    "requirements",
  ] as const;
  const { data: missingOnServer } = useQuery({
    queryKey: requirementsKey,
    enabled: !!serverLoadId,
    queryFn: async () =>
      (await api.loads.requirements({ params: { id: serverLoadId! } })).data
        .missing,
  });
  const requiredDocs: LoadDocumentRequirement[] = missingOnServer
    ? [
        ...localRequiredDocs,
        ...missingOnServer
          .filter(
            (doc) => !localRequiredDocs.some((local) => local.id === doc.id),
          )
          .map(
            (doc) =>
              market.documents.find((entry) => entry.id === doc.id) ?? doc,
          ),
      ]
    : localRequiredDocs;
  const isOnServer = (slot: SlotName) =>
    !!missingOnServer && !missingOnServer.some((doc) => doc.id === slot);
  const docsToUpload = requiredDocs.filter((doc) => !isOnServer(doc.id));

  // A ref, not state: the leave-screen listener must see it the moment the load is posted,
  // before a re-render re-subscribes the listener.
  const isSubmissionComplete = useRef(false);

  const [isOptionsModalOpen, setIsOptionsModalOpen] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const afterDocumentDismiss = useRef<(() => void) | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<SlotName | null>(null);

  // Check if everything is filled
  const isFormValid =
    containerId.trim().length > 4 &&
    docsToUpload.every((doc) => !!uploadedFiles[doc.id]);

  // Intercept navigation to cache draft if incomplete
  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", (e) => {
      // If complete, proceed without draft intercept
      if (isSubmissionComplete.current) {
        return;
      }

      // Check if user has entered anything
      const hasProgress =
        containerId.trim().length > 0 ||
        Object.values(uploadedFiles).some(Boolean);

      if (hasProgress) {
        // Prevent default action
        e.preventDefault();

        const discardAndExit = () => {
          clearDraft();
          resetRouteState();
          navigation.dispatch(e.data.action);
        };
        const saveAndExit = () => {
          if (draft) {
            setDraft({
              ...draft,
              containerId,
              documents: uploadedFiles,
              serverLoadId: serverLoadId ?? undefined,
              savedAt: new Date().toISOString(),
            });
          }
          navigation.dispatch(e.data.action);
        };

        void (async () => {
          const save = await confirmAction({
            title: "Unfinished import load",
            message:
              "Save your progress as a draft? You can complete your document uploads from the dashboard.",
            confirmLabel: "Save draft and exit",
          });
          if (save) return saveAndExit();
          const discard = await confirmAction({
            title: "Discard this shipment?",
            message: "Your container ID and documents will be lost.",
            confirmLabel: "Discard draft",
            destructive: true,
          });
          if (discard) discardAndExit();
        })();
      }
    });

    return unsubscribe;
  }, [
    navigation,
    containerId,
    uploadedFiles,
    clearDraft,
    setDraft,
    resetRouteState,
    draft,
    serverLoadId,
  ]);

  const moveFileToPermanentStorage = async (
    tempUri: string,
    documentType: string,
  ) => {
    try {
      const docDirectory = `${FileSystem.documentDirectory}compliance_docs/`;
      const dirInfo = await FileSystem.getInfoAsync(docDirectory);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(docDirectory, {
          intermediates: true,
        });
      }

      const fileExtension = tempUri.split(".").pop() || "jpg";
      const permanentUri = `${docDirectory}${documentType}_${Date.now()}.${fileExtension}`;

      await FileSystem.moveAsync({
        from: tempUri,
        to: permanentUri,
      });

      return permanentUri;
    } catch {
      return tempUri; // fallback
    }
  };

  const handleScanDocument = async (slot: SlotName) => {
    // Request Camera permissions
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      notify(
        "Camera permission needed",
        "Camera access is required to scan documents.",
      );
      return;
    }

    // Launch Native Camera (allowsEditing mimics crop boundaries)
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.9,
    });

    if (result.canceled) {
      return;
    }

    // The scan is kept as captured; it's uploaded when the load is posted.
    const permanentUri = await moveFileToPermanentStorage(
      result.assets[0].uri,
      slot,
    );

    const fileInfo = await FileSystem.getInfoAsync(permanentUri);
    const sizeKb = fileInfo.exists
      ? `${Math.round(fileInfo.size / 1024)} KB`
      : "";

    const documentName = `${slot.toUpperCase()}_SCAN_${Date.now()
      .toString()
      .slice(-4)}.jpg`;

    setUploadedFiles((prev) => ({
      ...prev,
      [slot]: {
        name: documentName,
        size: sizeKb,
        uri: permanentUri,
      },
    }));
  };

  const handleCardPress = (slot: SlotName) => {
    if (isOnServer(slot) && !uploadedFiles[slot]) return; // already on file with A2B
    if (uploadedFiles[slot]) {
      setShowPreview(false);
      setSelectedSlot(slot);
      setIsOptionsModalOpen(true);
    } else {
      handleScanDocument(slot);
    }
  };

  const handlePostLoad = async () => {
    if (!isFormValid || isSubmitting || !draft) return;
    setIsSubmitting(true);
    try {
      // 1. Create the load as a draft (or reuse the one from a failed attempt)
      let loadId = serverLoadId;
      if (!loadId) {
        const { data } = await api.loads.store({
          body: newLoadBody({
            ...draft,
            pickup: draft.pickup ?? pickupLocation,
            dropoff: draft.dropoff ?? dropoffLocation,
            isImport: true,
            containerId: containerId.trim(),
          }),
        });
        loadId = data.id;
        setServerLoadId(loadId);
      }

      // 2. Upload each scan the API doesn't have yet
      for (const doc of docsToUpload) {
        const file = uploadedFiles[doc.id];
        if (!file?.uri)
          throw new Error(
            `Rescan "${doc.label}" — the saved copy is no longer on this device.`,
          );
        await uploadLoadDocument(loadId, doc.id, {
          uri: file.uri,
          name: file.name,
        });
      }

      // 3. Put it on the load board (the API re-checks every required document)
      await api.loads.publish({ params: { id: loadId } });
      await invalidateLoads();

      isSubmissionComplete.current = true;
      clearDraft();
      resetRouteState();
      router.replace({
        pathname: "/create-load/status",
        params: { state: "confirmed", trackingId: String(loadId) },
      });
    } catch (err) {
      // Some scans may have gone up before the failure; ask the API what's still missing.
      void queryClient.invalidateQueries({ queryKey: requirementsKey });
      notify(
        "Couldn't post this load",
        err instanceof Error ? err.message : apiErrorMessage(err),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const finishDocumentDismiss = () => {
    const action = afterDocumentDismiss.current;
    afterDocumentDismiss.current = null;
    action?.();
  };
  const replaceDocument = () => {
    if (!selectedSlot) return;
    const slot = selectedSlot;
    afterDocumentDismiss.current = () => {
      void handleScanDocument(slot);
    };
    setIsOptionsModalOpen(false);
    if (Platform.OS !== "ios") finishDocumentDismiss();
  };
  const selectedDocument = requiredDocs.find((doc) => doc.id === selectedSlot);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScreenHeader
        title="Post a Load"
        subtitle="Step 5 of 5: Documents"
        onBackPress={() => router.back()}
        onCancelPress={() => router.replace("/(tabs)")}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.heading}>
          <Text variant="h1" tone="primary">
            Customs documents
          </Text>
          <Text variant="bodySm" tone="muted">
            Add the documents required for this cargo before posting.
          </Text>
        </View>
        <TextField
          label="Customs reference / container ID"
          value={containerId}
          onChangeText={setContainerId}
          placeholder="Enter your customs reference"
          autoCapitalize="characters"
        />
        <View style={styles.documents}>
          {requiredDocs.map((doc) => (
            <DocumentRow
              key={doc.id}
              document={doc}
              file={uploadedFiles[doc.id]}
              onServer={isOnServer(doc.id)}
              onPress={() => handleCardPress(doc.id)}
            />
          ))}
        </View>
        <View style={styles.privacy}>
          <Lock size={18} color={colors.textMuted} />
          <Text variant="caption" tone="muted" style={styles.privacyText}>
            They are stored privately and shared only with your driver, once
            escrow is funded.
          </Text>
        </View>
      </ScrollView>
      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) },
        ]}
      >
        <Button
          title="Submit for review"
          onPress={handlePostLoad}
          disabled={!isFormValid || isSubmitting}
          loading={isSubmitting}
        />
      </View>
      <DocumentActionSheet
        visible={isOptionsModalOpen}
        preview={showPreview}
        label={selectedDocument?.label ?? "Document"}
        file={selectedSlot ? uploadedFiles[selectedSlot] : null}
        onClose={() => setIsOptionsModalOpen(false)}
        onDismiss={finishDocumentDismiss}
        onView={() => setShowPreview(true)}
        onReplace={replaceDocument}
        onRemove={() => {
          if (selectedSlot)
            setUploadedFiles((prev) => ({ ...prev, [selectedSlot]: null }));
          setIsOptionsModalOpen(false);
          setSelectedSlot(null);
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: layout.gutter, gap: spacing.xl },
  heading: { gap: spacing.sm },
  documents: { gap: spacing.md },
  privacy: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  privacyText: { flex: 1 },
  footer: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});

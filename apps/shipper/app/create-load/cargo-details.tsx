import React, { useEffect, useRef, useState } from "react";
import {
  View,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { notify } from "@a2b/features";
import { apiErrorMessage } from "@a2b/api-client";
import {
  BottomSheet,
  Button,
  ScreenHeader,
  Text,
  colors,
  layout,
  spacing,
} from "@a2b/ui";
import { CargoSection } from "@/components/create-load/CargoSection";
import { ScheduleSection } from "@/components/create-load/ScheduleSection";
import { OfferSection } from "@/components/create-load/OfferSection";
import { ReviewSummary } from "@/components/create-load/ReviewSummary";
import {
  buildCargo,
  cargoErrors,
  initialCargo,
  initialSchedule,
  positiveNumber,
  scheduleDates,
  scheduleErrors,
} from "@/lib/create-load";
import { api } from "@/lib/session";
import {
  newLoadBody,
  useInvalidateLoads,
  type NewLoadInput,
} from "@/lib/loads";
import { useMarket } from "@/store/useMarket";
import { useShipmentStore } from "@/store/useShipmentStore";

const headings = ["Describe your cargo", "Plan the schedule", "Set your offer"];
const helpers = [
  "Share the measurements and handling needs carriers should know.",
  "Choose when the cargo is ready and when it must arrive.",
  "Choose an amount in your market currency for carriers to consider.",
];

export default function CargoDetailsScreen() {
  const router = useRouter();
  const market = useMarket();
  const insets = useSafeAreaInsets();
  const pickupLocation = useShipmentStore((state) => state.pickupLocation);
  const dropoffLocation = useShipmentStore((state) => state.dropoffLocation);
  const isImportFlow = useShipmentStore((state) => state.isImportFlow);
  const draft = useShipmentStore((state) => state.draft);
  const setDraft = useShipmentStore((state) => state.setDraft);
  const setCurrentStep = useShipmentStore((state) => state.setCurrentStep);
  const resetRouteState = useShipmentStore((state) => state.resetRouteState);
  const invalidateLoads = useInvalidateLoads();
  const [cargoForm, setCargoForm] = useState(() => initialCargo(draft?.cargo));
  const [schedule, setSchedule] = useState(() =>
    initialSchedule(market, draft),
  );
  const [offer, setOffer] = useState(() =>
    draft?.offerPrice ? String(draft.offerPrice) : "",
  );
  const [step, setStep] = useState(0);
  const [showErrors, setShowErrors] = useState(false);
  const [review, setReview] = useState<NewLoadInput | null>(null);
  const [isPosting, setIsPosting] = useState(false);
  const posting = useRef(false);
  const scroll = useRef<ScrollView>(null);

  useEffect(() => {
    setCurrentStep(2);
  }, [setCurrentStep]);

  const hydratedDraft = useRef(draft);
  useEffect(() => {
    if (hydratedDraft.current === draft) return;
    hydratedDraft.current = draft;
    setCargoForm(initialCargo(draft?.cargo));
    setSchedule(initialSchedule(market, draft));
    setOffer(draft?.offerPrice ? String(draft.offerPrice) : "");
  }, [draft, market]);

  const cargo = buildCargo(cargoForm);
  const cargoValid = Object.keys(cargoErrors(cargoForm)).length === 0;
  const dateErrors = scheduleErrors(schedule, market, isImportFlow);
  const scheduleValid = !Object.values(dateErrors).some(Boolean);
  const offerValid =
    positiveNumber(offer) && Number.isSafeInteger(Number(offer));
  const offerError = offerValid
    ? undefined
    : "Enter a whole amount greater than zero.";
  const goTo = (next: number) => {
    setStep(next);
    setShowErrors(false);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const next = () => {
    setShowErrors(true);
    if (!cargoValid) {
      setStep(0);
      return;
    }
    if (step === 0) {
      goTo(1);
      return;
    }
    if (!scheduleValid) {
      setStep(1);
      return;
    }
    if (step === 1) {
      goTo(2);
      return;
    }
    if (!offerValid) return;
    if (!pickupLocation || !dropoffLocation) {
      notify(
        "Route required",
        "Return to Route and select pickup and delivery locations.",
      );
      return;
    }
    const dates = scheduleDates(schedule, market, isImportFlow);
    const input: NewLoadInput = {
      pickup: pickupLocation,
      dropoff: dropoffLocation,
      cargo,
      offerPrice: Number(offer),
      isImport: isImportFlow,
      readyAt: dates.ready!.toISOString(),
      deadlineAt: dates.deadline!.toISOString(),
    };
    if (isImportFlow) {
      setDraft({
        ...input,
        containerId: draft?.containerId,
        documents: draft?.documents ?? {},
      });
      setCurrentStep(3);
      router.push("/create-load/document-vault");
    } else {
      setReview(input);
    }
  };
  const postLoad = async () => {
    if (!review || posting.current) return;
    posting.current = true;
    setIsPosting(true);
    try {
      const { data } = await api.loads.store({ body: newLoadBody(review) });
      await api.loads.publish({ params: { id: data.id } });
      await invalidateLoads();
      setReview(null);
      resetRouteState();
      router.replace({
        pathname: "/create-load/status",
        params: { state: "confirmed", trackingId: String(data.id) },
      });
    } catch (error) {
      notify("Couldn't post this load", apiErrorMessage(error));
    } finally {
      posting.current = false;
      setIsPosting(false);
    }
  };
  const closeReview = () => {
    if (posting.current) return;
    setReview(null);
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScreenHeader
        title="Post a Load"
        subtitle={`Step ${review ? 5 : step + 2} of 5: ${review ? "Review" : ["Cargo", "Schedule", "Price"][step]}`}
        onBackPress={() => (step > 0 ? goTo(step - 1) : router.back())}
        onCancelPress={() => {
          resetRouteState();
          router.replace("/(tabs)");
        }}
      />
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <View style={styles.heading}>
          <Text variant="h1" tone="primary">
            {headings[step]}
          </Text>
          <Text variant="bodySm" tone="muted">
            {helpers[step]}
          </Text>
        </View>
        {step === 0 && (
          <CargoSection
            form={cargoForm}
            onChange={setCargoForm}
            showErrors={showErrors}
          />
        )}
        {step === 1 && (
          <ScheduleSection
            {...schedule}
            setPickupDate={(pickupDate) =>
              setSchedule({ ...schedule, pickupDate })
            }
            setPickupWindow={(pickupWindow) =>
              setSchedule({ ...schedule, pickupWindow })
            }
            setDeliveryDate={(deliveryDate) =>
              setSchedule({ ...schedule, deliveryDate })
            }
            setTime={(time) => setSchedule({ ...schedule, time })}
            isImportFlow={isImportFlow}
            errors={showErrors ? dateErrors : {}}
          />
        )}
        {step === 2 && (
          <OfferSection
            value={offer}
            onChange={setOffer}
            cargo={cargo}
            pickup={pickupLocation}
            dropoff={dropoffLocation}
            market={market}
            error={showErrors ? offerError : undefined}
          />
        )}
      </ScrollView>
      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) },
        ]}
      >
        <Button
          title={
            step === 0
              ? "Next: Schedule"
              : step === 1
                ? "Next: Price"
                : isImportFlow
                  ? "Next: Document vault"
                  : "Review load"
          }
          onPress={next}
        />
      </View>
      <BottomSheet
        isVisible={review !== null}
        title="Step 5 of 5: Review"
        onClose={closeReview}
      >
        {review && (
          <ReviewSummary
            input={review}
            market={market}
            pickupWindow={schedule.pickupWindow}
            isPosting={isPosting}
            onPost={postLoad}
            onEdit={closeReview}
          />
        )}
      </BottomSheet>
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: layout.gutter, gap: spacing.xl },
  heading: { gap: spacing.sm },
  footer: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});

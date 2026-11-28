import React from "react";
import { View, StyleSheet } from "react-native";
import { Apple, FlaskConical, Package, Wrench } from "lucide-react-native";
import {
  Button,
  ChipGroup,
  SegmentedControl,
  Text,
  TextField,
  spacing,
} from "@a2b/ui";
import { cargoLabel, type CargoType } from "@a2b/core";
import { LoadTypeSelector } from "@/components/LoadTypeSelector";
import { cargoErrors, initialCargo, type CargoForm } from "@/lib/create-load";
import { FormSection } from "./FormSection";

const types = [
  { id: "GENERAL_CARGO", label: "General cargo", icon: Package },
  { id: "HEAVY_MACHINERY", label: "Heavy machinery", icon: Wrench },
  { id: "CHEMICALS_PHARMA", label: "Chemicals & pharma", icon: FlaskConical },
  { id: "FOOD_BEVERAGE", label: "Food & beverages", icon: Apple },
];
export function CargoSection({
  form,
  onChange,
  showErrors,
}: {
  form: CargoForm;
  onChange: (form: CargoForm) => void;
  showErrors: boolean;
}) {
  const errors = showErrors ? cargoErrors(form) : {};
  const update = <K extends keyof CargoForm>(key: K, value: CargoForm[K]) =>
    onChange({ ...form, [key]: value });
  const numeric = (
    key: "weight" | "length" | "width" | "height" | "volume",
    label: string,
  ) => (
    <TextField
      label={label}
      accessibilityLabel={label}
      value={form[key]}
      onChangeText={(value) => update(key, value)}
      keyboardType="decimal-pad"
      error={errors[key]}
    />
  );
  const general = form.type === "GENERAL_CARGO";
  return (
    <View style={styles.content}>
      <LoadTypeSelector
        options={types}
        selectedId={form.type}
        onSelect={(type) => {
          if (type !== form.type)
            onChange(initialCargo({ type: type as CargoType }));
        }}
      />
      <FormSection title={cargoLabel(form.type)}>
        {numeric(
          "weight",
          general ? "Total weight (kg)" : "Total weight (tonnes)",
        )}
        {general && (
          <>
            <Text variant="bodySm" tone="muted">
              For multiple packages, enter their combined weight and the overall
              packed dimensions. Dimensions are optional; enter all three if
              known.
            </Text>
            {numeric("length", "Packed length (cm)")}
            {numeric("width", "Packed width (cm)")}
            {numeric("height", "Packed height (cm)")}
          </>
        )}
        {form.type === "HEAVY_MACHINERY" && (
          <>
            {numeric("width", "Maximum width (m, optional)")}
            {numeric("height", "Maximum height (m, optional)")}
            <Text variant="label">Equipment requirements</Text>
            <Button
              title={`${form.flatbed ? "Selected: " : ""}Flatbed / lowboy`}
              variant={form.flatbed ? "primary" : "secondary"}
              onPress={() => update("flatbed", !form.flatbed)}
            />
            <Button
              title={`${form.tipper ? "Selected: " : ""}Hydraulic tipper`}
              variant={form.tipper ? "primary" : "secondary"}
              onPress={() => update("tipper", !form.tipper)}
            />
          </>
        )}
        {(form.type === "CHEMICALS_PHARMA" || form.type === "FOOD_BEVERAGE") &&
          numeric("volume", "Total volume (m³)")}
        {form.type === "CHEMICALS_PHARMA" && (
          <>
            <Text variant="label">Containment (optional)</Text>
            <ChipGroup
              options={(
                ["TANKER", "IBC_TOTES", "DRUMS", "PALLETS"] as const
              ).map((value) => ({ value, label: value.replaceAll("_", " ") }))}
              value={form.container ?? null}
              onChange={(value) =>
                update(
                  "container",
                  value === form.container ? undefined : value,
                )
              }
            />
          </>
        )}
        {form.type === "FOOD_BEVERAGE" && (
          <>
            <Text variant="label">Storage environment</Text>
            <SegmentedControl
              accessibilityLabel="Storage environment"
              options={(["AMBIENT", "CHILLED", "FROZEN"] as const).map(
                (value) => ({
                  value,
                  label: value[0] + value.slice(1).toLowerCase(),
                }),
              )}
              value={form.storage}
              onChange={(value) => update("storage", value)}
            />
          </>
        )}
      </FormSection>
    </View>
  );
}
const styles = StyleSheet.create({ content: { gap: spacing.lg } });

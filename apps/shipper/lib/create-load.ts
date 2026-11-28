import {
  marketDateTime,
  marketParts,
  toPickerValue,
  type CargoDetails,
  type Market,
} from "@a2b/core";
import type { NewLoadInput } from "./loads";

export type PickupWindow = "EARLY_MORNING" | "MID_DAY" | "AFTERNOON";
export const pickupWindows: Record<PickupWindow, string> = {
  EARLY_MORNING: "06:00–10:00",
  MID_DAY: "10:00–14:00",
  AFTERNOON: "14:00–18:00",
};
export interface CargoForm {
  type: CargoDetails["type"];
  weight: string;
  length: string;
  width: string;
  height: string;
  volume: string;
  flatbed: boolean;
  tipper: boolean;
  container: CargoDetails["chemicalContainer"];
  storage: NonNullable<CargoDetails["storageEnvironment"]>;
}
export interface ScheduleForm {
  pickupDate: Date | null;
  pickupWindow: PickupWindow | null;
  deliveryDate: Date | null;
  time: Date | null;
}
export function initialCargo(cargo?: CargoDetails): CargoForm {
  const type = cargo?.type ?? "GENERAL_CARGO";
  const dimension = (value?: number) =>
    value ? String(value * (type === "GENERAL_CARGO" ? 100 : 1)) : "";
  return {
    type,
    weight: cargo?.weightKg
      ? String(cargo.weightKg / (type === "GENERAL_CARGO" ? 1 : 1000))
      : "",
    length: dimension(cargo?.dimensions?.lengthMeters),
    width: dimension(cargo?.dimensions?.widthMeters),
    height: dimension(cargo?.dimensions?.heightMeters),
    volume: cargo?.volumeCubicMeters?.toString() ?? "",
    flatbed: cargo?.requiresFlatbedLowboy ?? false,
    tipper: cargo?.requiresHydraulicTipper ?? false,
    container: cargo?.chemicalContainer,
    storage: cargo?.storageEnvironment ?? "AMBIENT",
  };
}
export function initialSchedule(
  market: Market,
  draft: NewLoadInput | null,
): ScheduleForm {
  const today = marketParts(new Date(), market);
  const pickupDate = draft?.readyAt
    ? toPickerValue(draft.readyAt, market)
    : new Date(today.year, today.month, today.day + 1);
  const hour = pickupDate.getHours();
  return {
    pickupDate,
    pickupWindow:
      hour === 6
        ? "EARLY_MORNING"
        : hour === 10
          ? "MID_DAY"
          : hour === 14
            ? "AFTERNOON"
            : null,
    deliveryDate: draft?.deadlineAt
      ? toPickerValue(draft.deadlineAt, market)
      : null,
    time: draft?.deadlineAt ? toPickerValue(draft.deadlineAt, market) : null,
  };
}
export function positiveNumber(value: string) {
  return (
    /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim()) &&
    Number.isFinite(Number(value)) &&
    Number(value) > 0
  );
}
export function cargoErrors(
  form: CargoForm,
): Partial<Record<keyof CargoForm, string>> {
  const errors: Partial<Record<keyof CargoForm, string>> = {};
  if (
    !positiveNumber(form.weight) ||
    !Number.isFinite(
      Number(form.weight) * (form.type === "GENERAL_CARGO" ? 1 : 1000),
    )
  )
    errors.weight = "Enter a weight greater than zero.";
  if (
    ["CHEMICALS_PHARMA", "FOOD_BEVERAGE"].includes(form.type) &&
    !positiveNumber(form.volume)
  )
    errors.volume = "Enter a volume greater than zero.";
  if (form.type === "GENERAL_CARGO" || form.type === "HEAVY_MACHINERY") {
    const fields =
      form.type === "GENERAL_CARGO"
        ? (["length", "width", "height"] as const)
        : (["width", "height"] as const);
    const hasDimensions = fields.some((key) => form[key].trim());
    for (const key of fields) {
      if (
        (form.type === "GENERAL_CARGO" ? hasDimensions : form[key].trim()) &&
        !positiveNumber(form[key])
      ) {
        errors[key] = "Enter a dimension greater than zero.";
      }
    }
  }
  return errors;
}
export function buildCargo(form: CargoForm): CargoDetails {
  const general = form.type === "GENERAL_CARGO";
  const machinery = form.type === "HEAVY_MACHINERY";
  return {
    type: form.type,
    weightKg: Number(form.weight) * (general ? 1 : 1000),
    dimensions: general
      ? {
          lengthMeters: Number(form.length) / 100,
          widthMeters: Number(form.width) / 100,
          heightMeters: Number(form.height) / 100,
        }
      : machinery
        ? {
            lengthMeters: 0,
            widthMeters: Number(form.width),
            heightMeters: Number(form.height),
          }
        : undefined,
    requiresGoInvestWaiver: machinery ? true : undefined,
    requiresFlatbedLowboy: machinery ? form.flatbed : undefined,
    requiresHydraulicTipper: machinery ? form.tipper : undefined,
    volumeCubicMeters: ["CHEMICALS_PHARMA", "FOOD_BEVERAGE"].includes(form.type)
      ? Number(form.volume)
      : undefined,
    storageEnvironment:
      form.type === "FOOD_BEVERAGE" ? form.storage : undefined,
    chemicalContainer:
      form.type === "CHEMICALS_PHARMA" ? form.container : undefined,
  };
}
export function scheduleDates(
  form: ScheduleForm,
  market: Market,
  isImport: boolean,
) {
  const atMarketTime = (day: Date, hour: number, minute = 0) =>
    marketDateTime(
      market,
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      hour,
      minute,
    );
  const hour = isImport
    ? 8
    : form.pickupWindow === "EARLY_MORNING"
      ? 6
      : form.pickupWindow === "MID_DAY"
        ? 10
        : 14;
  return {
    ready:
      form.pickupDate && (isImport || form.pickupWindow)
        ? atMarketTime(form.pickupDate, hour)
        : null,
    deadline:
      form.deliveryDate && form.time
        ? atMarketTime(
            form.deliveryDate,
            form.time.getHours(),
            form.time.getMinutes(),
          )
        : null,
  };
}
export function scheduleErrors(
  form: ScheduleForm,
  market: Market,
  isImport: boolean,
) {
  const dates = scheduleDates(form, market, isImport);
  return {
    pickupDate: !form.pickupDate
      ? "Choose a pickup date."
      : dates.ready && dates.ready.getTime() <= Date.now()
        ? "Choose a pickup time in the future."
        : undefined,
    pickupWindow:
      !isImport && !form.pickupWindow ? "Choose a pickup window." : undefined,
    deliveryDate: !form.deliveryDate
      ? "Choose a delivery deadline."
      : dates.ready && dates.deadline && dates.deadline <= dates.ready
        ? "Delivery must be after pickup."
        : undefined,
    time: !form.time ? "Choose the latest delivery time." : undefined,
  };
}

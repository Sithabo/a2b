import assert from "node:assert/strict";
import { test } from "node:test";
import { getMarket, type CargoDetails } from "@a2b/core";
import {
  buildCargo,
  cargoErrors,
  initialCargo,
  initialSchedule,
  positiveNumber,
  scheduleDates,
  scheduleErrors,
  type ScheduleForm,
} from "./create-load.ts";

const market = getMarket("UG");

test("package dimensions round-trip between centimetres and API metres", () => {
  const form = {
    ...initialCargo(),
    weight: "250",
    length: "120",
    width: "80",
    height: "100",
  };
  const cargo = buildCargo(form);
  assert.equal(cargo.weightKg, 250);
  assert.deepEqual(cargo.dimensions, {
    lengthMeters: 1.2,
    widthMeters: 0.8,
    heightMeters: 1,
  });
  assert.deepEqual(initialCargo(cargo), form);
});

test("sector weights convert tonnes to kilograms and retain handling requirements", () => {
  const machinery = buildCargo({
    ...initialCargo({ type: "HEAVY_MACHINERY" }),
    weight: "2.5",
    width: "3.2",
    height: "4.1",
    flatbed: true,
    tipper: true,
  });
  assert.equal(machinery.weightKg, 2500);
  assert.deepEqual(machinery.dimensions, {
    lengthMeters: 0,
    widthMeters: 3.2,
    heightMeters: 4.1,
  });
  assert.equal(machinery.requiresGoInvestWaiver, true);
  assert.equal(machinery.requiresFlatbedLowboy, true);
  assert.equal(machinery.requiresHydraulicTipper, true);
  for (const type of ["CHEMICALS_PHARMA", "FOOD_BEVERAGE"] as const) {
    const cargo = buildCargo({
      ...initialCargo({ type }),
      weight: "2",
      volume: "15",
      container: "DRUMS",
      storage: "FROZEN",
    });
    assert.equal(cargo.weightKg, 2000);
    assert.equal(cargo.volumeCubicMeters, 15);
    assert.equal(
      cargo.chemicalContainer,
      type === "CHEMICALS_PHARMA" ? "DRUMS" : undefined,
    );
    assert.equal(
      cargo.storageEnvironment,
      type === "FOOD_BEVERAGE" ? "FROZEN" : undefined,
    );
  }
});

test("validation rejects malformed, negative and incomplete numeric inputs", () => {
  for (const input of ["", "0", "-1", "20kg", "Infinity", "1e9", "1,000"])
    assert.equal(positiveNumber(input), false);
  assert.equal(positiveNumber("2.5"), true);
  assert.equal(positiveNumber(".5"), true);
  assert.deepEqual(cargoErrors({ ...initialCargo(), weight: "1" }), {});
  const errors = cargoErrors({ ...initialCargo(), weight: "1", length: "10" });
  assert.ok(errors.width);
  assert.ok(errors.height);
});

const schedule: ScheduleForm = {
  pickupDate: new Date(2030, 0, 2),
  pickupWindow: "MID_DAY",
  deliveryDate: new Date(2030, 0, 3),
  time: new Date(2030, 0, 3, 17, 30),
};

test("schedule is anchored in the market regardless of the device timezone", () => {
  const dates = scheduleDates(schedule, market, false);
  assert.equal(dates.ready?.toISOString(), "2030-01-02T07:00:00.000Z");
  assert.equal(dates.deadline?.toISOString(), "2030-01-03T14:30:00.000Z");
  const restored = initialSchedule(market, {
    pickup: null,
    dropoff: null,
    cargo: { type: "GENERAL_CARGO" } as CargoDetails,
    offerPrice: 1,
    isImport: false,
    readyAt: dates.ready!.toISOString(),
    deadlineAt: dates.deadline!.toISOString(),
  });
  assert.deepEqual(scheduleDates(restored, market, false), dates);
});

test("imports retain 08:00 pickup without requiring a domestic window", () => {
  const form = { ...schedule, pickupWindow: null };
  assert.equal(
    scheduleDates(form, market, true).ready?.toISOString(),
    "2030-01-02T05:00:00.000Z",
  );
  assert.equal(scheduleErrors(form, market, true).pickupWindow, undefined);
  assert.ok(scheduleErrors(form, market, false).pickupWindow);
});

test("schedule validation rejects missing fields, past pickup and deadline before pickup", () => {
  const missing = scheduleErrors(
    { pickupDate: null, pickupWindow: null, deliveryDate: null, time: null },
    market,
    false,
  );
  assert.ok(Object.values(missing).every(Boolean));
  assert.ok(
    scheduleErrors(
      { ...schedule, pickupDate: new Date(2000, 0, 1) },
      market,
      false,
    ).pickupDate,
  );
  assert.ok(
    scheduleErrors(
      { ...schedule, deliveryDate: new Date(2030, 0, 1) },
      market,
      false,
    ).deliveryDate,
  );
});

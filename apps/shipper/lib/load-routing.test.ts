import assert from "node:assert/strict";
import { test } from "node:test";
import { isSentBack, shipmentRoute } from "./load-routing.ts";

const review = { pending: 0, approved: 1, rejected: 2 };
test("only drafts with rejected customs documents are sent back", () => {
  assert.equal(isSentBack({ status: "DRAFT", customsReview: review }), true);
  assert.equal(isSentBack({ status: "DRAFT", customsReview: null }), false);
  assert.equal(
    isSentBack({ status: "DRAFT", customsReview: { ...review, rejected: 0 } }),
    false,
  );
  assert.equal(
    isSentBack({ status: "IN_REVIEW", customsReview: review }),
    false,
  );
  assert.equal(
    isSentBack({ status: "CANCELLED", customsReview: review }),
    false,
  );
});

test("sent-back drafts open the fix screen and review loads keep the pending route", () => {
  assert.deepEqual(
    shipmentRoute({ id: 42, status: "DRAFT", customsReview: review }),
    {
      pathname: "/fix-documents",
      params: { trackingId: "42" },
    },
  );
  for (const status of ["IN_REVIEW", "OPEN", "DRAFT"] as const) {
    assert.equal(
      shipmentRoute({ id: 42, status, customsReview: null }).pathname,
      "/pending-delivery",
    );
  }
});

test("existing shipment destinations are preserved", () => {
  for (const [status, pathname] of [
    ["MATCHED", "/match-pay/driver-found"],
    ["SECURED", "/active-delivery"],
    ["IN_TRANSIT", "/active-delivery"],
    ["DELIVERED", "/active-delivery"],
    ["COMPLETED", "/official-receipt"],
    ["CANCELLED", "/pending-delivery"],
  ] as const) {
    assert.equal(
      shipmentRoute({ id: 42, status, customsReview: null }).pathname,
      pathname,
    );
  }
});

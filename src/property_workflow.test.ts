import assert from "node:assert/strict";
import { chooseMaintenanceLane } from "./property_workflow.ts";

const input = {
  maintenance: { tenantId: "tenant-7", propertyId: "building-3", issue: "leaking tap", urgency: "routine" as const },
  tenantDocumentCount: 2,
  inspectionDueDays: 1
};

assert.equal(chooseMaintenanceLane(input), "priority");
assert.equal(chooseMaintenanceLane({ ...input, inspectionDueDays: 10 }), "standard");
console.log("property decision test passed: urgent inspection window selects priority");

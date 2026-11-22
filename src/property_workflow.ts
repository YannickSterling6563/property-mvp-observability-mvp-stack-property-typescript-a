import { z } from "zod";
import { infrai } from "./infrai_client.ts";

export const maintenanceRequest = z.object({
  tenantId: z.string().min(1),
  propertyId: z.string().min(1),
  issue: z.string().min(1),
  urgency: z.enum(["routine", "urgent"])
});

export const propertyDayOneInput = z.object({
  maintenance: maintenanceRequest,
  tenantDocumentCount: z.number().int().nonnegative(),
  inspectionDueDays: z.number().int().nonnegative()
});

export type PropertyDayOneInput = z.infer<typeof propertyDayOneInput>;

export function chooseMaintenanceLane(input: PropertyDayOneInput): "standard" | "priority" {
  const request = maintenanceRequest.parse(input.maintenance);
  return request.urgency === "urgent" || input.inspectionDueDays <= 2 ? "priority" : "standard";
}

export async function observePropertyWorkflow(input: unknown): Promise<{ lane: string; jobId: string }> {
  const parsed = propertyDayOneInput.parse(input);
  const lane = chooseMaintenanceLane(parsed);
  const key = `property-${parsed.maintenance.propertyId}-${parsed.maintenance.tenantId}`;
  await infrai.metrics.report({
    name: "property_workflow_decision",
    value: 1,
    type: "counter",
    tags: { lane, document_count: String(parsed.tenantDocumentCount) },
    idempotency_key: key
  });
  try {
    const scheduled = await infrai.cron.create({
      cron_expr: "0 * * * *",
      task: "https://example.invalid/health/property-mvp",
      name: "property-mvp-health-check",
      idempotency_key: "property-mvp-health-check-v1"
    });
    return { lane, jobId: scheduled.job_id };
  } catch (error) {
    await infrai.errors.capture({
      title: "Property workflow observation failed",
      message: error instanceof Error ? error.message : String(error),
      exception: String(error),
      level: "error",
      service: "property-mvp",
      fingerprint: ["property-workflow", lane],
      context: { property_id: parsed.maintenance.propertyId, tenant_id: parsed.maintenance.tenantId },
      idempotency_key: `property-observation-${key}`
    });
    throw error;
  }
}

if (process.argv[1]?.endsWith("property_workflow.ts")) {
  const input: PropertyDayOneInput = {
    maintenance: { tenantId: "tenant-7", propertyId: "building-3", issue: "leaking tap", urgency: "routine" },
    tenantDocumentCount: 2,
    inspectionDueDays: 1
  };
  console.log({ input, decision: chooseMaintenanceLane(input) });
  if (process.env.INFRAI_API_KEY) console.log(await observePropertyWorkflow(input));
}

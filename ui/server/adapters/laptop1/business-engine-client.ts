/**
 * Business Impact Engine client.
 *
 * This module is intentionally fail-closed: values that cannot be mapped from an
 * explicit Business Profile field are not invented. The browser only talks to
 * the Laptop 1 BFF; this server-side client is the only BI network boundary.
 */

const BUSINESS_ENGINE_URL =
  process.env.BUSINESS_ENGINE_URL || "http://127.0.0.1:8080";
const BUSINESS_ENGINE_TIMEOUT = parseInt(
  process.env.BUSINESS_ENGINE_TIMEOUT_SECONDS || "5",
  10
) * 1000;
const BUSINESS_ENGINE_ENABLED =
  process.env.BUSINESS_ENGINE_ENABLED?.toLowerCase() !== "false";

export interface BusinessProfile {
  schema_version?: string;
  currency?: string;
  monthly_infrastructure_cost?: number | string;
  total_active_container_count?: number;
  sre_hourly_cost?: number | string;
  active_incident_engineers?: number;
  service?: string;
  service_inputs?: Record<string, any>;
  infrastructure_degradation_multiplier?: number | string;
  manual_fix_time_override_minutes?: number | null;
  field_provenance?: unknown[];

  // Legacy names are accepted only as explicit migration inputs. They are never
  // emitted to the live BI engine.
  monthly_infrastructure_cost_usd?: number | string;
  total_active_containers?: number;
  container_count?: number;
  sre_hourly_rate_usd?: number | string;
  sre_hourly_rate?: number | string;
  incident_engineers?: number;
  loss_multiplier?: number | string;
  manual_fix_minutes_override?: number | null;
  failed_orders_per_minute?: number | string;
  average_order_value?: number | string;
  avg_order_value_usd?: number | string;
  order_value_usd?: number | string;
  cart_recovery_rate?: number | string;
  services?: Array<Record<string, any>>;
  [key: string]: any;
}

export interface ImpactCalculation {
  calculation_id: string;
  incident_id: string;
  [key: string]: any;
}

export class BusinessEngineHttpError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown) {
    super(`Business Engine request failed with HTTP ${status}`);
    this.name = "BusinessEngineHttpError";
    this.status = status;
    this.body = body;
  }
}

function present(value: unknown): boolean {
  return value !== undefined && value !== null && value !== "";
}

function unwrapProfile(rawProfile: any): any {
  if (!rawProfile || typeof rawProfile !== "object") return null;
  return rawProfile.profile?.profile ?? rawProfile.profile ?? rawProfile;
}

const SERVICE_KEYS = [
  "PAYMENT",
  "ORDER",
  "AUTH",
  "API_GATEWAY",
  "REDIS",
  "POSTGRESQL",
] as const;

function canonicalService(value: unknown): string | null {
  if (!present(value)) return null;
  const raw = String(value).trim().toUpperCase().replace(/[-\s]/g, "_");
  return SERVICE_KEYS.includes(raw as (typeof SERVICE_KEYS)[number]) ? raw : null;
}

function nestedInputForService(inputs: Record<string, any>, service: string): Record<string, any> | null {
  const aliases: Record<string, string[]> = {
    PAYMENT: ["PAYMENT", "Payment", "payment"],
    ORDER: ["ORDER", "Order", "order"],
    AUTH: ["AUTH", "Auth", "auth"],
    API_GATEWAY: ["API_GATEWAY", "ApiGateway", "api_gateway", "apiGateway"],
    REDIS: ["REDIS", "Redis", "redis"],
    POSTGRESQL: ["POSTGRESQL", "Postgresql", "postgresql", "PostgreSQL"],
  };

  for (const key of aliases[service] ?? [service]) {
    const value = inputs[key];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return { ...value };
    }
  }
  return null;
}

/**
 * Translate the stored/legacy Laptop 1 profile into BusinessProfileV1.
 * BusinessProfileV1 requires one root `service` and a FLAT `service_inputs`
 * object for that service. It is not a dictionary keyed by service name.
 * Returns null whenever required fields cannot be mapped without guessing.
 */
export function mapBusinessProfileToLiveSchema(
  rawProfile: unknown
): Record<string, any> | null {
  const p = unwrapProfile(rawProfile as any);
  if (!p || typeof p !== "object") return null;

  const monthlyInfrastructureCost =
    p.monthly_infrastructure_cost ?? p.monthly_infrastructure_cost_usd;
  const totalActiveContainerCount =
    p.total_active_container_count ?? p.total_active_containers ?? p.container_count;
  const sreHourlyCost =
    p.sre_hourly_cost ?? p.sre_hourly_rate_usd ?? p.sre_hourly_rate;
  const activeIncidentEngineers =
    p.active_incident_engineers ?? p.incident_engineers;
  const service = canonicalService(p.service);

  if (
    !present(monthlyInfrastructureCost) ||
    !present(totalActiveContainerCount) ||
    !present(sreHourlyCost) ||
    !present(activeIncidentEngineers) ||
    !service
  ) {
    return null;
  }

  const rawServiceInputs = p.service_inputs;
  let serviceInputs: Record<string, any> | null = null;

  if (
    rawServiceInputs &&
    typeof rawServiceInputs === "object" &&
    !Array.isArray(rawServiceInputs)
  ) {
    const values = Object.values(rawServiceInputs);
    const looksNested = values.some(
      (value) => value !== null && typeof value === "object" && !Array.isArray(value)
    );

    // Current BI profile storage returns a flat service-specific object.
    // Older Laptop 1 adapters may have wrapped that object under ORDER/etc.;
    // unwrap only the explicitly selected service, never synthesize another one.
    serviceInputs = looksNested
      ? nestedInputForService(rawServiceInputs, service)
      : { ...rawServiceInputs };
  }

  // Explicit legacy ORDER migration path.
  if (!serviceInputs && service === "ORDER") {
    const orderServiceInArray = Array.isArray(p.services)
      ? p.services.find(
          (s: any) => canonicalService(s?.service_type ?? s?.service) === "ORDER"
        )
      : undefined;

    const failedOrdersPerMinute =
      p.failed_orders_per_minute ??
      orderServiceInArray?.failed_orders_per_minute ??
      orderServiceInArray?.orders_per_minute;
    const averageOrderValue =
      p.average_order_value ??
      p.avg_order_value_usd ??
      p.order_value_usd ??
      orderServiceInArray?.average_order_value ??
      orderServiceInArray?.avg_order_value_usd ??
      orderServiceInArray?.order_value_usd;
    const cartRecoveryRate =
      p.cart_recovery_rate ?? orderServiceInArray?.cart_recovery_rate;

    if (present(failedOrdersPerMinute) && present(averageOrderValue)) {
      serviceInputs = {
        failed_orders_per_minute: failedOrdersPerMinute,
        average_order_value: averageOrderValue,
      };
      if (present(cartRecoveryRate)) {
        serviceInputs.cart_recovery_rate = cartRecoveryRate;
      }
    }
  }

  if (!serviceInputs || Object.keys(serviceInputs).length === 0) return null;

  const liveProfile: Record<string, any> = {
    schema_version: p.schema_version ?? "1.0.0",
    currency: p.currency ?? "USD",
    monthly_infrastructure_cost: monthlyInfrastructureCost,
    total_active_container_count: Number(totalActiveContainerCount),
    sre_hourly_cost: sreHourlyCost,
    active_incident_engineers: Number(activeIncidentEngineers),
    service,
    service_inputs: serviceInputs,
  };

  if (
    !Number.isInteger(liveProfile.total_active_container_count) ||
    liveProfile.total_active_container_count <= 0
  ) {
    return null;
  }
  if (
    !Number.isInteger(liveProfile.active_incident_engineers) ||
    liveProfile.active_incident_engineers <= 0
  ) {
    return null;
  }

  const degradationMultiplier =
    p.infrastructure_degradation_multiplier ?? p.loss_multiplier;
  if (present(degradationMultiplier)) {
    liveProfile.infrastructure_degradation_multiplier = degradationMultiplier;
  }

  const manualFixMinutes =
    p.manual_fix_time_override_minutes ?? p.manual_fix_minutes_override;
  if (present(manualFixMinutes)) {
    const n = Number(manualFixMinutes);
    if (!Number.isInteger(n) || n <= 0) return null;
    liveProfile.manual_fix_time_override_minutes = n;
  }

  if (Array.isArray(p.field_provenance)) {
    liveProfile.field_provenance = p.field_provenance;
  }

  return liveProfile;
}

async function readErrorBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function getBusinessProfile(): Promise<BusinessProfile | null> {
  if (!BUSINESS_ENGINE_ENABLED) return null;
  try {
    const response = await fetch(`${BUSINESS_ENGINE_URL}/api/v1/business-profile`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(BUSINESS_ENGINE_TIMEOUT),
    });
    if (!response.ok) {
      console.warn(
        `[BE-Client] Profile fetch failed: ${response.status}`,
        await readErrorBody(response)
      );
      return null;
    }
    return (await response.json()) as BusinessProfile;
  } catch (error) {
    console.warn(`[BE-Client] Could not fetch business profile: ${error}`);
    return null;
  }
}

export async function setBusinessProfile(
  profile: BusinessProfile
): Promise<boolean> {
  if (!BUSINESS_ENGINE_ENABLED) return false;
  const mapped = mapBusinessProfileToLiveSchema(profile);
  if (!mapped) return false;
  try {
    const response = await fetch(`${BUSINESS_ENGINE_URL}/api/v1/business-profile`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mapped),
      signal: AbortSignal.timeout(BUSINESS_ENGINE_TIMEOUT),
    });
    if (!response.ok) {
      console.warn(
        `[BE-Client] Profile update failed: ${response.status}`,
        await readErrorBody(response)
      );
      return false;
    }
    return true;
  } catch (error) {
    console.warn(`[BE-Client] Could not set business profile: ${error}`);
    return false;
  }
}

export async function getIncidentImpact(
  incidentId: string
): Promise<ImpactCalculation | null> {
  if (!BUSINESS_ENGINE_ENABLED) return null;
  try {
    const response = await fetch(
      `${BUSINESS_ENGINE_URL}/api/v1/incidents/${encodeURIComponent(incidentId)}/impact/latest`,
      {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(BUSINESS_ENGINE_TIMEOUT),
      }
    );
    if (!response.ok) {
      if (response.status !== 404) {
        console.warn(
          `[BE-Client] Impact fetch failed for ${incidentId}: ${response.status}`
        );
      }
      return null;
    }
    return (await response.json()) as ImpactCalculation;
  } catch (error) {
    console.warn(`[BE-Client] Could not fetch impact for ${incidentId}: ${error}`);
    return null;
  }
}

export async function calculateIncidentImpact(
  incidentId: string,
  faultType: string,
  severity: string,
  serviceType: string,
  degradedContainerCount: number,
  incidentStartUtc: string,
  autoSreElapsedMinutes: number | null,
  businessProfile: unknown
): Promise<ImpactCalculation | null> {
  if (!BUSINESS_ENGINE_ENABLED) return null;

  const mappedProfile = mapBusinessProfileToLiveSchema(businessProfile);
  if (!mappedProfile) {
    console.warn(
      `[BE-Client] Invalid or incomplete business profile for incident ${incidentId}`
    );
    return null;
  }

  const incidentService = canonicalService(serviceType);
  if (!incidentService) {
    console.warn(`[BE-Client] Unsupported BI service for incident ${incidentId}: ${serviceType}`);
    return null;
  }

  // A profile for one business service must never silently price a different
  // incident service. Fail closed instead of fabricating cross-service inputs.
  if (mappedProfile.service !== incidentService) {
    console.warn(
      `[BE-Client] Incident/profile service mismatch for ${incidentId}: incident=${incidentService}, profile=${mappedProfile.service}`
    );
    return null;
  }

  const payload = {
    schema_version: "1.0.0",
    incident: {
      incident_id: incidentId,
      service: incidentService,
      fault_type: faultType,
      severity,
      incident_started_at: incidentStartUtc,
      calculation_time: new Date().toISOString(),
      degraded_container_count: degradedContainerCount,
    },
    business_profile: mappedProfile,
    auto_sre_elapsed_minutes: autoSreElapsedMinutes,
    field_provenance: [],
  };

  try {
    const response = await fetch(`${BUSINESS_ENGINE_URL}/api/v1/impact/calculate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(BUSINESS_ENGINE_TIMEOUT),
    });

    if (!response.ok) {
      const body = await readErrorBody(response);
      console.warn(
        `[BE-Client] Calculation failed for ${incidentId}: ${response.status}`,
        body
      );
      throw new BusinessEngineHttpError(response.status, body);
    }

    return (await response.json()) as ImpactCalculation;
  } catch (error) {
    if (error instanceof BusinessEngineHttpError) throw error;
    console.warn(`[BE-Client] Could not calculate impact for ${incidentId}: ${error}`);
    return null;
  }
}

export async function healthCheck(): Promise<boolean> {
  if (!BUSINESS_ENGINE_ENABLED) return true;
  try {
    const response = await fetch(`${BUSINESS_ENGINE_URL}/healthz`, {
      signal: AbortSignal.timeout(BUSINESS_ENGINE_TIMEOUT),
    });
    return response.ok;
  } catch {
    return false;
  }
}

// The deployed Mark-1 BI service does not expose the historical aggregate
// endpoints used by the original mock dashboard. Returning null prevents noisy
// repeated 404 calls; callers must render authoritative data as unavailable.
export interface IncidentWithImpact {
  [key: string]: any;
}
export interface ImpactTrend {
  [key: string]: any;
}
export interface SLACompliance {
  [key: string]: any;
}
export interface ROIProjection {
  [key: string]: any;
}
export interface MonthlySummary {
  [key: string]: any;
}

export async function getIncidentsWithImpact(
  _limit = 50,
  _offset = 0
): Promise<IncidentWithImpact[] | null> {
  return null;
}
export async function getImpactTrending(
  _timeRangeDays = 30
): Promise<ImpactTrend[] | null> {
  return null;
}
export async function getSLACompliance(): Promise<SLACompliance[] | null> {
  return null;
}
export async function getROIProjections(): Promise<ROIProjection[] | null> {
  return null;
}
export async function getMonthlySummary(
  _monthsBack = 12
): Promise<MonthlySummary[] | null> {
  return null;
}

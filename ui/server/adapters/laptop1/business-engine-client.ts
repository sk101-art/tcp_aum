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
  currency?: string;
  monthly_infrastructure_cost?: number | string;
  total_active_container_count?: number;
  sre_hourly_cost?: number | string;
  active_incident_engineers?: number;
  service?: string;
  service_inputs?: Record<string, any>;
  infrastructure_degradation_multiplier?: number | string;
  manual_fix_time_override_minutes?: number | null;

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
  impact: {
    burn_rate_per_minute: number;
    projected_savings_usd: number;
    estimated_manual_loss_usd: number;
    auto_sre_loss_usd: number;
    revenue_loss_usd: number;
    infrastructure_waste_usd: number;
    triage_overhead_usd: number;
  };
  confidence: {
    score: number;
    level: "HIGH" | "MEDIUM" | "LOW";
  };
  service_type: string;
  burn_rate_per_minute: number;
  audit: {
    calculation_timestamp_utc: string;
  };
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

/**
 * Translate the stored/legacy Laptop 1 profile into the strict Mark-1 BI schema.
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

  if (
    !present(monthlyInfrastructureCost) ||
    !present(totalActiveContainerCount) ||
    !present(sreHourlyCost) ||
    !present(activeIncidentEngineers)
  ) {
    return null;
  }

  const serviceInputs: Record<string, any> = {};
  const rawServiceInputs = p.service_inputs;

  if (rawServiceInputs && typeof rawServiceInputs === "object" && !Array.isArray(rawServiceInputs)) {
    const entries = Object.entries(rawServiceInputs);
    const looksNested = entries.some(([, value]) =>
      value !== null && typeof value === "object" && !Array.isArray(value)
    );

    if (looksNested) {
      for (const [service, value] of entries) {
        if (value && typeof value === "object" && !Array.isArray(value)) {
          serviceInputs[service] = { ...(value as Record<string, any>) };
        }
      }
    } else {
      if (!present(p.service)) return null;
      serviceInputs[String(p.service)] = { ...rawServiceInputs };
    }
  }

  const orderServiceInArray = Array.isArray(p.services)
    ? p.services.find((s: any) => s?.service_type === "ORDER" || s?.service === "ORDER")
    : undefined;
  const explicitOrder = p.service === "ORDER" || Boolean(serviceInputs.ORDER) || Boolean(orderServiceInArray);

  if (explicitOrder) {
    const existingOrder = serviceInputs.ORDER ?? {};
    const failedOrdersPerMinute =
      existingOrder.failed_orders_per_minute ??
      p.failed_orders_per_minute ??
      orderServiceInArray?.failed_orders_per_minute ??
      orderServiceInArray?.orders_per_minute;
    const averageOrderValue =
      existingOrder.average_order_value ??
      p.average_order_value ??
      p.avg_order_value_usd ??
      p.order_value_usd ??
      orderServiceInArray?.average_order_value ??
      orderServiceInArray?.avg_order_value_usd ??
      orderServiceInArray?.order_value_usd;
    const cartRecoveryRate =
      existingOrder.cart_recovery_rate ??
      p.cart_recovery_rate ??
      orderServiceInArray?.cart_recovery_rate;

    const order: Record<string, any> = {};
    if (present(failedOrdersPerMinute)) order.failed_orders_per_minute = failedOrdersPerMinute;
    if (present(averageOrderValue)) order.average_order_value = averageOrderValue;
    if (present(cartRecoveryRate)) order.cart_recovery_rate = cartRecoveryRate;
    if (Object.keys(order).length > 0) serviceInputs.ORDER = order;
  }

  if (Object.keys(serviceInputs).length === 0) return null;

  const liveProfile: Record<string, any> = {
    monthly_infrastructure_cost: monthlyInfrastructureCost,
    total_active_container_count: Number(totalActiveContainerCount),
    sre_hourly_cost: sreHourlyCost,
    active_incident_engineers: Number(activeIncidentEngineers),
    service_inputs: serviceInputs,
  };

  if (!Number.isInteger(liveProfile.total_active_container_count) || liveProfile.total_active_container_count <= 0) {
    return null;
  }
  if (!Number.isInteger(liveProfile.active_incident_engineers) || liveProfile.active_incident_engineers <= 0) {
    return null;
  }

  if (present(p.currency)) liveProfile.currency = p.currency;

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
      console.warn(`[BE-Client] Profile fetch failed: ${response.status}`, await readErrorBody(response));
      return null;
    }
    return (await response.json()) as BusinessProfile;
  } catch (error) {
    console.warn(`[BE-Client] Could not fetch business profile: ${error}`);
    return null;
  }
}

export async function setBusinessProfile(profile: BusinessProfile): Promise<boolean> {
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
      console.warn(`[BE-Client] Profile update failed: ${response.status}`, await readErrorBody(response));
      return false;
    }
    return true;
  } catch (error) {
    console.warn(`[BE-Client] Could not set business profile: ${error}`);
    return false;
  }
}

export async function getIncidentImpact(incidentId: string): Promise<ImpactCalculation | null> {
  if (!BUSINESS_ENGINE_ENABLED) return null;
  try {
    const response = await fetch(`${BUSINESS_ENGINE_URL}/api/v1/incidents/${encodeURIComponent(incidentId)}/impact/latest`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(BUSINESS_ENGINE_TIMEOUT),
    });
    if (!response.ok) {
      if (response.status !== 404) {
        console.warn(`[BE-Client] Impact fetch failed for ${incidentId}: ${response.status}`);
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
    console.warn(`[BE-Client] Invalid or incomplete business profile for incident ${incidentId}`);
    return null;
  }

  const payload = {
    schema_version: "1.0.0",
    incident: {
      incident_id: incidentId,
      service: serviceType,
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
      console.warn(`[BE-Client] Calculation failed for ${incidentId}: ${response.status}`, body);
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
export interface IncidentWithImpact { [key: string]: any }
export interface ImpactTrend { [key: string]: any }
export interface SLACompliance { [key: string]: any }
export interface ROIProjection { [key: string]: any }
export interface MonthlySummary { [key: string]: any }

export async function getIncidentsWithImpact(_limit = 50, _offset = 0): Promise<IncidentWithImpact[] | null> { return null; }
export async function getImpactTrending(_timeRangeDays = 30): Promise<ImpactTrend[] | null> { return null; }
export async function getSLACompliance(): Promise<SLACompliance[] | null> { return null; }
export async function getROIProjections(): Promise<ROIProjection[] | null> { return null; }
export async function getMonthlySummary(_monthsBack = 12): Promise<MonthlySummary[] | null> { return null; }

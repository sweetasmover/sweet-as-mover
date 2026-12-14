// Moving Partner application: shape and per-step checks (shared by the form and tests).

export type VehicleInput = {
  vehicle_type: string; registration: string; make_model: string;
  internal_dimensions: string; capacity_m3: string; payload_kg: string; tail_lift: boolean;
};

export type ApplicationInput = {
  business_name: string; trading_name: string; owner_name: string; nzbn: string; gst_registered: boolean;
  address: string; mobile: string; email: string; years_experience: string; movers_available: string;
  vehicles: VehicleInput[]; regions: string[]; services: string[]; equipment: string;
  confirm_accurate: boolean; confirm_documents: boolean;
};

export const emptyVehicle = (): VehicleInput => ({
  vehicle_type: "Box truck", registration: "", make_model: "", internal_dimensions: "", capacity_m3: "", payload_kg: "", tail_lift: false,
});

export const emptyApplication = (): ApplicationInput => ({
  business_name: "", trading_name: "", owner_name: "", nzbn: "", gst_registered: false, address: "", mobile: "", email: "",
  years_experience: "", movers_available: "", vehicles: [emptyVehicle()], regions: ["Christchurch"], services: [], equipment: "",
  confirm_accurate: false, confirm_documents: false,
});

export const APPLY_STEPS = ["Your business", "Vehicles", "Areas and services", "Verification", "Create your login"] as const;
export const MAX_VEHICLES = 10;

const isEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
const isPhone = (p: string) => p.replace(/[\s()+-]/g, "").match(/^\d{7,12}$/) !== null;
const isWhole = (v: string, max: number) => v === "" || (/^\d+$/.test(v) && Number(v) <= max);
const isNumber = (v: string, max: number) => v === "" || (/^\d+(\.\d+)?$/.test(v) && Number(v) <= max);
const isNzbn = (v: string) => v.trim() === "" || /^\d{13}$/.test(v.replace(/\s/g, ""));

/** Errors for one step, keyed by field. An empty object means the step is complete. */
export function stepErrors(step: number, a: ApplicationInput): Record<string, string> {
  const e: Record<string, string> = {};
  if (step === 0) {
    if (!a.business_name.trim()) e.business_name = "Enter your business name.";
    if (!a.owner_name.trim()) e.owner_name = "Enter the owner's name.";
    if (!isPhone(a.mobile)) e.mobile = "Enter a valid mobile number.";
    if (!isEmail(a.email)) e.email = "Enter a valid email address.";
    if (!isNzbn(a.nzbn)) e.nzbn = "An NZBN has 13 digits.";
    if (!isWhole(a.years_experience, 80)) e.years_experience = "Enter a whole number of years.";
    if (!isWhole(a.movers_available, 50)) e.movers_available = "Enter a whole number.";
  }
  if (step === 1) {
    if (a.vehicles.length === 0) e.vehicles = "Add at least one vehicle.";
    a.vehicles.forEach((v, i) => {
      if (!v.vehicle_type) e[`v${i}.vehicle_type`] = "Choose a vehicle type.";
      if (!isNumber(v.capacity_m3, 200)) e[`v${i}.capacity_m3`] = "Enter a number, like 30.";
      if (!isWhole(v.payload_kg, 30000)) e[`v${i}.payload_kg`] = "Enter a whole number of kg.";
    });
  }
  if (step === 2) {
    if (a.regions.length === 0) e.regions = "Choose at least one area.";
    if (a.services.length === 0) e.services = "Choose at least one service.";
  }
  if (step === 3) {
    if (!a.confirm_accurate) e.confirm_accurate = "Please confirm your details are correct.";
    if (!a.confirm_documents) e.confirm_documents = "Please confirm you can provide these documents.";
  }
  return e;
}

/** The payload for the submit_partner_application database function. */
export function toPayload(a: ApplicationInput) {
  return {
    business_name: a.business_name.trim(), trading_name: a.trading_name.trim(), owner_name: a.owner_name.trim(),
    nzbn: a.nzbn.replace(/\s/g, ""), gst_registered: a.gst_registered, address: a.address.trim(), mobile: a.mobile.trim(),
    email: a.email.trim().toLowerCase(), years_experience: a.years_experience, movers_available: a.movers_available,
    regions: a.regions, services: a.services, equipment: a.equipment.trim(),
    vehicles: a.vehicles.slice(0, MAX_VEHICLES).map((v) => ({ ...v, registration: v.registration.trim().toUpperCase() })),
  };
}

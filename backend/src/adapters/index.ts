import type { Lab } from "../types/lab";
import hl7Adapter from "./hl7Adapter";
import fhirAdapter from "./fhirAdapter";

export function getAdapterForLab(lab: Lab) {
  if (!lab) return null;
  if (lab.integrationType === "HL7") return hl7Adapter;
  if (lab.integrationType === "FHIR") return fhirAdapter;
  return null;
}


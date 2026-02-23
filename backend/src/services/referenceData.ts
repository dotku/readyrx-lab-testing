import { getStore } from "../store";
import type {
  Lab,
  Biomarker,
  LabTest,
  TreatmentOption,
} from "../types/lab";

export const referenceData = {
  async getLab(id: string) {
    return getStore().getLab(id);
  },
  async setLab(lab: Lab) {
    return getStore().setLab(lab);
  },
  async listLabs() {
    return getStore().listLabs();
  },
  async deleteLab(id: string) {
    return getStore().deleteLab(id);
  },

  async getBiomarker(id: string) {
    return getStore().getBiomarker(id);
  },
  async getBiomarkers() {
    return getStore().getBiomarkers();
  },
  async setBiomarker(biomarker: Biomarker) {
    return getStore().setBiomarker(biomarker);
  },
  async deleteBiomarker(id: string) {
    return getStore().deleteBiomarker(id);
  },

  async getLabTest(id: string) {
    return getStore().getLabTest(id);
  },
  async setLabTest(test: LabTest) {
    return getStore().setLabTest(test);
  },
  async listLabTests() {
    return getStore().listLabTests();
  },
  async deleteLabTest(id: string) {
    return getStore().deleteLabTest(id);
  },

  async getTreatmentOption(id: string) {
    return getStore().getTreatmentOption(id);
  },
  async setTreatmentOption(t: TreatmentOption) {
    return getStore().setTreatmentOption(t);
  },
  async listTreatmentOptions() {
    return getStore().listTreatmentOptions();
  },
  async deleteTreatmentOption(id: string) {
    return getStore().deleteTreatmentOption(id);
  },
};

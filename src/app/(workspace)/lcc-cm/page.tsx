"use client";

import { useState } from "react";
import AppShell from "@/components/layout/AppShell";
import LccCmWorkbench from "@/components/lcc/lcc-cm-workbench";
import ExportDialog from "@/components/reporting/ExportDialog";
import { useDocumentContext } from "@/lib/document-context";
import type { ExportRow } from "@/components/reporting/ExportDialog";

const columns = [
  { key: "tag", label: "Part number", width: 24 },
  { key: "description", label: "Part description", width: 30 },
  { key: "cm", label: "Corrective-maintenance inputs", width: 28 },
  { key: "acquisition", label: "Installed cost", width: 16 },
  { key: "npv", label: "Life-cycle cost", width: 16 },
];

const explanation = [
  { topic: "IEC 60300-3-3 LCC framework", description: "Whole-life cost analysis across acquisition, ownership and retirement stages. Acquisition (stages A.1–A.3) and ownership (stages A.4–A.6).", formula: "LCC = Acquisition + Ownership — Residual + Disposal" },
  { topic: "Corrective Maintenance task", description: "Unscheduled repair event triggered by failure, with labour, parts, downtime and logistic delay costs.", formula: "CM event cost = (labourHours — labourRate) + partsCostPerRepair + downtimeHours — downtimeCostPerHour + logisticDelayHours — calloutCost" },
  { topic: "Whole-life NPV", description: "Net present value of all recurring costs discounted at the agreed rate, plus acquisition and disposal.", formula: "NPV = — CF_t / (1 + r)^t  + acquisition + disposal / (1 + r)^horizon" },
];

export default function LccCm() {
  const [rows, setRows] = useState<ExportRow[]>([]);
  const document = useDocumentContext("lcccm");
  return <AppShell title="Corrective Maintenance Register" document={document} documentName={document?.name ?? "Untitled CM Register"} eyebrow="Maintenance planning and life-cycle cost" actions={<ExportDialog title="Corrective Maintenance Register" subtitle={document ? `${document.name} — Failure, repair and cost register` : "Failure, repair and cost register"} columns={columns} rows={rows} captureSelector=".lcc-cm-workbench .lcc-summary" explanation={explanation}/>}><LccCmWorkbench documentPath={document?.path} onReportChange={setRows}/></AppShell>;
}

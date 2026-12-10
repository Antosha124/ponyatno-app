import type { DocumentAnalysis } from "./schema";

export function formatAnalysisForShare(analysis: DocumentAnalysis): string {
  const sections: string[] = [];

  sections.push(`📄 ${analysis.title}`);
  sections.push(`\nКоротко:\n${analysis.tldr}`);

  if (analysis.keyFacts.length > 0) {
    const facts = analysis.keyFacts
      .map((fact) => `• ${fact.label}: ${fact.value}`)
      .join("\n");
    sections.push(`\nКлючевые данные:\n${facts}`);
  }

  if (analysis.actions.length > 0) {
    const actions = analysis.actions
      .map((action) => {
        const prefix = action.priority === "high" ? "🔴" : "•";
        const deadline = action.deadline ? ` (до ${action.deadline})` : "";
        return `${prefix} ${action.text}${deadline}`;
      })
      .join("\n");
    sections.push(`\nЧто нужно сделать:\n${actions}`);
  }

  if (analysis.medSchedule && analysis.medSchedule.length > 0) {
    const meds = analysis.medSchedule
      .map(
        (item) =>
          `• ${item.medicine} — ${item.dosage}, ${item.timing}, курс: ${item.duration}${item.notes ? ` (${item.notes})` : ""}`,
      )
      .join("\n");
    sections.push(`\nСхема приёма:\n${meds}`);
  }

  if (analysis.redFlags.length > 0) {
    const flags = analysis.redFlags.map((flag) => `• ${flag}`).join("\n");
    sections.push(`\n⚠️ На что обратить внимание:\n${flags}`);
  }

  if (analysis.uncertainParts.length > 0) {
    const uncertain = analysis.uncertainParts
      .map((part) => `• ${part.originalFragment} (${part.reason})`)
      .join("\n");
    sections.push(`\n🔎 Проверить вручную:\n${uncertain}`);
  }

  sections.push(`\n—\n${analysis.disclaimer}`);

  return sections.join("\n");
}

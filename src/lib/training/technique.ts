/** Техника → қадамҳо (ҷумла ба ҷумла) */
export function techniqueSteps(text: string | null | undefined): string[] {
  return (text ?? "").split(/(?<=[.!?])\s+/).map((t) => t.trim()).filter(Boolean);
}

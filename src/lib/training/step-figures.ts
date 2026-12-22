/**
 * Одамчаи ҳар қадами «Гармкунӣ» ва «Кашиш» (матни қадамҳо дар plan.ts).
 * Агар қадам мувофиқ наояд, одамча нишон дода намешавад.
 */
const RULES: [RegExp, string][] = [
  [/^Қадамзании ҷойгир/, "wu_march"],
  [/^Чархзании гардан/, "wu_arm_circles"],
  [/^Чархзании кос/, "wu_hip_circles"],
  [/glute bridge/, "glute_bridge"],
  [/^Squat бе вазн/, "squat_bw"],
  [/^Тела додан аз девор/, "wu_wall_push"],
  [/^Тоб додани пойҳо/, "wu_leg_swings"],
  [/^Қадамзании ором/, "cd_walk"],
  [/^Кашиши пушти рон/, "cd_hamstring"],
  [/^Кашиши пеши рон/, "cd_quad"],
  [/^Кашиши сина/, "cd_chest"],
  [/^Кашиши китф/, "cd_shoulder"],
  [/^Ҳолати кӯдак/, "cd_child"],
];

export function stepFigure(step: string): string | null {
  for (const [re, slug] of RULES) if (re.test(step)) return slug;
  return null;
}

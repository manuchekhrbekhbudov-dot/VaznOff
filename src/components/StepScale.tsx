import { stepTicks } from "@/lib/scale";
import { ScaleBar } from "./ScaleBar";

/** Қадамҳои анкета дар ҳамон «Хати тарозу»: ақрабак ба қадами нав меравад. at аз 0 сар мешавад. */
export function StepScale({ steps, at }: { steps: number; at: number }) {
  return (
    <div aria-hidden="true" className="scale step-scale">
      <ScaleBar ticks={stepTicks(steps)} text={String} p={(at / (steps - 1)) * 100} />
    </div>
  );
}

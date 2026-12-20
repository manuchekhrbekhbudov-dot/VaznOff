"use client";

/** Розигӣ бо нигоҳ доштани маълумот ва огоҳӣ дар бораи саломатӣ */
export function ConsentBox({ checked, onChange, error }: { checked: boolean; onChange: (v: boolean) => void; error?: string }) {
  return (
    <div className="space-y-2">
      <div className="space-y-2 rounded-2xl bg-slate-100 p-4 text-sm text-slate-700">
        <p><b>Маълумоти шумо.</b> VaznOff маълумоти шуморо (ном, телефон, вазн, андозаҳо, хӯрок ва саломатӣ) танҳо барои сохтани барнома нигоҳ медорад. Онро танҳо шумо, тренери шумо ва админ мебинанд. Аксҳои «пеш ва баъд»-ро танҳо худатон мебинед. Шумо ҳар вақт метавонед аккаунтро бо ҳамаи маълумот нест кунед.</p>
        <p><b>Саломатӣ.</b> VaznOff маслиҳати тиббӣ намедиҳад. Агар мушкили саломатӣ дошта бошед, пеш аз оғоз бо духтур маслиҳат кунед. Агар ҳангоми машқ дард, сарчархзанӣ ё дарди сина ҳис кунед — фавран бас кунед.</p>
      </div>
      <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-2xl bg-white p-3 ring-1 ring-slate-300">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 h-6 w-6 shrink-0 accent-green-600" />
        <span className="text-sm font-medium">Ман бо нигоҳ доштани маълумотам розӣ ҳастам ва огоҳии саломатиро хондам.</span>
      </label>
      {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
    </div>
  );
}

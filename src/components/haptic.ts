/**
 * Ларзиши кӯтоҳ, ки дар даст эҳсос мешавад.
 *
 * Android: navigator.vibrate.
 * iPhone чунин фармон надорад: он ҷо танҳо калиди худи система (<input type="checkbox" switch>) меларзад, вақте ангушт
 * аз нимааш мегузарад ё онро пахш мекунад. Бинобар ин дар iPhone болои меню калиди ноаён меистад. Ангушт онро ламс
 * мекунад, ва дар лаҳзаи лозим мо калидро мелағжонем, то нимааш аз зери ангушт гузарад — ларзишро худи Safari медиҳад.
 * Роҳ аз рамзи кушодаи WebKit (CheckboxSwitch.cpp) ва китобхонаи ios-haptics (tijnjh, MIT) омӯхта шуд.
 */
export type Haptic = {
  /** Калиди ноаёни iPhone: ламсҳоро ҳамин мегирад, на пайвандҳои зери он. Дар дигар телефонҳо null. */
  pad: HTMLInputElement | null;
  /** Ангушт фуромад (танҳо барои pad) */
  begin: () => void;
  tick: () => void;
  end: () => void;
  remove: () => void;
};

const nothing = () => { /* */ };
/** Safari 200 мс интизор мешавад, баъд ангуштро пайгирӣ мекунад: пеш аз он калидро лағжондан бефоида аст */
const TRACK_MS = 225;
/** Калид аз меню 4 баробар васеътар аст: дар ин ду ҷо ангушт ҳамеша дар нимаи чап ё рости он аст */
const LEFT_HALF = "-14%", RIGHT_HALF = "-286%";

function iphoneSwitch(): HTMLInputElement | null {
  if (!/iPhone|iPod/.test(navigator.userAgent)) return null;
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  return (input as { switch?: unknown }).switch === true ? input : null; // iOS 17.4 ва навтар
}

export function haptic(host: HTMLElement): Haptic {
  const pad = iphoneSwitch();
  if (!pad) {
    return {
      pad: null, begin: nothing, end: nothing, remove: nothing,
      // пеш аз пахши аввал браузер ларзишро манъ мекунад ва дар console менависад
      tick: () => { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(10); },
    };
  }

  const cover = document.createElement("div");
  cover.className = "tabbar-pad";
  cover.setAttribute("aria-hidden", "true");
  pad.tabIndex = -1;
  cover.append(pad);
  host.append(cover);

  let live = false, since = 0, right = false, wait: ReturnType<typeof setTimeout> | undefined;
  const put = (r: boolean) => { right = r; pad.style.left = r ? RIGHT_HALF : LEFT_HALF; };
  const flip = () => {
    wait = undefined;
    if (!live) return;
    put(!right);
    pad.getBoundingClientRect(); // ҷои нав пеш аз ҳаракати навбатии ангушт ҳисоб шавад
  };
  put(false);
  return {
    pad,
    begin: () => {
      // ҳолати ламси пештара пок мешавад
      pad.removeAttribute("switch");
      pad.setAttribute("switch", "");
      put(pad.checked);
      since = performance.now();
      live = true;
    },
    tick: () => {
      if (!live || wait !== undefined) return;
      const left = TRACK_MS - (performance.now() - since);
      if (left > 0) wait = setTimeout(flip, left); else flip();
    },
    end: () => { live = false; clearTimeout(wait); wait = undefined; },
    remove: () => { clearTimeout(wait); cover.remove(); },
  };
}

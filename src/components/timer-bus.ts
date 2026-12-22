"use client";

/**
 * Дар як вақт танҳо ЯК таймер кор мекунад: вақте ки таймери нав оғоз мешавад,
 * таймери пешина худкор меистад (вақташ нигоҳ дошта мешавад). Ин тавр ду таймер
 * якҷоя ҳисоб намекунанд.
 */
let current: { id: symbol; pause: () => void } | null = null;

export function claimTimer(id: symbol, pause: () => void) {
  if (current && current.id !== id) current.pause();
  current = { id, pause };
}

export function releaseTimer(id: symbol) {
  if (current?.id === id) current = null;
}

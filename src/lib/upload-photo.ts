import type { ActionResult } from "@/app/actions/account";
import { compressImage } from "./compress-image";
import type { PhotoBucket } from "./photo";
import { createClient } from "./supabase/client";

/**
 * Аксҳо дар телефон фишурда шуда, ба захира мераванд, баъд `save` роҳи онҳоро дар база менависад.
 * Агар нашавад, сабабаш гуфта мешавад ва акси интихобшуда дар форма мемонад.
 */
export const uploadPhoto = (
  bucket: PhotoBucket, files: readonly (readonly [file: File, name: string])[], save: (paths: string[]) => Promise<ActionResult>,
) => async (): Promise<ActionResult> => {
  const paths: string[] = [];
  for (const [file, name] of files) {
    const photo = await compressImage(file, 1080).catch(() => null);
    if (!photo) return { ok: false, error: "Ин аксро хондан нашуд. Акси дигарро интихоб кунед." };
    const path = `${name}-${Date.now()}.${photo.type === "image/jpeg" ? "jpg" : "webp"}`;
    const failed = await createClient()
      .then((sb) => sb.storage.from(bucket).upload(path, photo, { contentType: photo.type }))
      .then((r) => !!r.error, () => true);
    if (failed) return { ok: false, error: "Акс бор нашуд. Интернетро санҷед ва боз кӯшиш кунед." };
    paths.push(path);
  }
  return save(paths);
};

/** Аксҳои шахсӣ дар Supabase Storage. Роҳи файл: «<id-и корбар>/<ном>.webp». */
export type PhotoBucket = "progress-photos" | "food-photos";

const PATH = /^[0-9a-f-]{36}\/[\w.-]+\.(jpg|webp)$/;

/** Роҳ дуруст аст? Агар userId дода шавад, папка бояд папкаи худи ҳамон корбар бошад. */
export const isPhotoPath = (path: string, userId?: string) => PATH.test(path) && (!userId || path.startsWith(`${userId}/`));

/** Суроғаи акс дар сайт. Ҳуқуқ ҳар бор дар src/app/api/photo санҷида мешавад. */
export const photoUrl = (bucket: PhotoBucket, path: string | null) => (path && isPhotoPath(path) ? `/api/photo/${bucket}/${path}` : null);

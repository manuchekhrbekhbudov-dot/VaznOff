const PAGE = 1000;

type Answer<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

/** База дар як ҷавоб то 1000 сатр медиҳад ва дигарашро хомӯшона мебурад: ҳамаи қисмҳоро мехонем. Тартиб бояд ягона бошад. */
export async function allRows<T>(read: (from: number, to: number) => Answer<T>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await read(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < PAGE) return rows;
  }
}

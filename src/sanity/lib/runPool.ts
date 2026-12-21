/** Runs `worker` over `items`, at most `limit` at a time, returning when all are done. */
export async function runPool<T>(items: T[], limit: number, worker: (item: T) => Promise<void>): Promise<void> {
  if (items.length === 0) return
  let next = 0
  const lanes = Array.from({length: Math.min(limit, items.length)}, async () => {
    while (next < items.length) {
      const index = next
      next += 1
      await worker(items[index]!)
    }
  })
  await Promise.all(lanes)
}
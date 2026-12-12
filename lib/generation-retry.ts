// Retry transient failures up to four times per model, unless cancelled.
function pause(ms: number, signal?: AbortSignal): Promise<void> {
  signal?.throwIfAborted();
  return new Promise((resolve, reject) => {
    const onAbort = () => { clearTimeout(timer); reject(signal?.reason); };
    const timer = setTimeout(() => { signal?.removeEventListener("abort", onAbort); resolve(); }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export async function generationWithRetry(
  request: () => Promise<Response>,
  wait?: (ms: number) => Promise<void>,
  signal?: AbortSignal,
) {
  for (let attempt = 0; attempt < 4; attempt++) {
    signal?.throwIfAborted();
    try {
      const response = await request();
      signal?.throwIfAborted();
      if (![500, 502, 503, 504].includes(response.status) || attempt === 3) return response;
      await response.body?.cancel();
    } catch (error) {
      signal?.throwIfAborted();
      if (attempt === 3) throw error;
    }
    if (wait) await wait(1000 * (attempt + 1));
    else await pause(1000 * (attempt + 1), signal);
  }
  throw new Error("Generation attempts exhausted.");
}

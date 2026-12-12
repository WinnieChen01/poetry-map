"use client";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { preparePhoto } from "../../lib/prepare-photo";
import type { MemeImage } from "./post-composer";
import styles from "../page.module.css";

export default function ImagePicker({ selected, onSelect, onBusy }: {
  selected: MemeImage | undefined;
  onSelect: (image: MemeImage | undefined) => void;
  onBusy: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const lock = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const previewUrl = useRef("");
  useEffect(() => () => { if (previewUrl.current) URL.revokeObjectURL(previewUrl.current); }, []);

  async function upload(next: File) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(""); onBusy(true);
    try {
      setStatus("Preparing photo…");
      const prepared = await preparePhoto(next);
      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
      previewUrl.current = URL.createObjectURL(prepared); setPreview(previewUrl.current);
      setStatus("Uploading photo…");
      const form = new FormData(); form.set("image", prepared);
      const response = await fetch("/api/images", { method: "POST", body: form });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.image?.id || !data?.image?.image_url) {
        throw new Error(typeof data?.error === "string" ? data.error
          : response.status === 413 ? "This photo is too large to upload. Choose a smaller version."
          : "Upload is temporarily unavailable. Your photo is still selected; please retry.");
      }
      onSelect(data.image);
      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
      previewUrl.current = ""; setPreview(""); setPendingFile(null);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Couldn’t upload. Please retry."); }
    finally { lock.current = false; setBusy(false); onBusy(false); }
  }
  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const next = input.files?.[0];
    if (!next || lock.current) return;
    setPendingFile(next); onSelect(undefined); setError("");
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = ""; setPreview("");
    void upload(next).finally(() => { input.value = ""; });
  }
  const photo = preview || selected?.image_url;
  return <section className={styles.photoUpload} aria-label="Upload a photo" aria-busy={busy}>
    <span className={styles.uploadLabel}>Your photo</span>
    <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={chooseFile} hidden aria-label="Choose image file" />
    <button type="button" className={styles.uploadBox} data-has-photo={!!photo} disabled={busy} onClick={() => fileInput.current?.click()} aria-label={photo ? "Change photo" : "Upload photo"} aria-describedby="photo-upload-hint">
      {photo ? <>
        <Image className={styles.uploadPreview} src={photo} alt={selected?.description || "Upload preview"} width={480} height={250} unoptimized />
        <span className={styles.changePhoto}>+ Change photo</span>
      </> : <span className={styles.uploadPlaceholder}>
        <svg width="48" height="48" viewBox="0 0 24 24" aria-hidden="true" shapeRendering="crispEdges"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor" /></svg>
        <strong>Add a photo</strong>
        <span>Click to choose a file</span>
      </span>}
    </button>
    <p id="photo-upload-hint" className={styles.hint} aria-live="polite">{busy ? <><span className={styles.spinner} aria-hidden="true" />{status}</> : "JPG, PNG or WebP · Up to 20 MB. Large photos are resized automatically."}</p>
    {pendingFile && <p className={styles.uploadFilename}>{pendingFile.name}</p>}
    {error && <p className={styles.captionError} role="alert">{error}</p>}
    {error && pendingFile && !busy && <button className={styles.uploadRetry} type="button" onClick={() => void upload(pendingFile)}>Retry upload</button>}
  </section>;
}

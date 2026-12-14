"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import type { MemoryPin } from "@/lib/memory-pin";
import ImagePicker from "./image-picker";
import { normalizePoem, refinementOptions, type Refinement } from "@/lib/poetry";
import styles from "../page.module.css";
export type MemeImage = { id: string; image_url: string; description: string };
type PoemDraft = { id: string; caption: string; tone: Refinement | "" };
export default function PostComposer({ pin, onPublished, onPickLocation, onDiscard }: { pin: MemoryPin | null; onPublished: () => void; onPickLocation: () => void; onDiscard: () => void; }) {
  const router = useRouter();
  const selectedPin: MemoryPin = pin ?? { mapId: "columbia", x: 530, y: 817, location: "Lawn" };
  const [image, setImage] = useState<MemeImage | undefined>();
  const [situation, setSituation] = useState("");
  const [tone, setTone] = useState<Refinement | "">("");
  const [draft, setDraft] = useState<PoemDraft | null>(null);
  const [poem, setPoem] = useState("");
  const [previousVersion, setPreviousVersion] = useState<{ draft: PoemDraft; poem: string } | null>(null);
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const locked = useRef(false);
  const generationRequest = useRef<AbortController | null>(null);
  useEffect(() => () => generationRequest.current?.abort(), []);

  function stopGeneration() {
    const current = generationRequest.current;
    if (!current) return;
    current.abort(); generationRequest.current = null;
    locked.current = false; setBusy("");
    setNotice(draft ? "Generation stopped. Your current poem is unchanged." : "Generation stopped. You can try again.");
  }
  function undoVersion() {
    if (locked.current || !previousVersion) return;
    setDraft(previousVersion.draft); setPoem(previousVersion.poem); setTone(previousVersion.draft.tone);
    setPreviousVersion(null); setError(""); setNotice("Previous version restored.");
  }

  async function generate(refinement: Refinement | "" = tone) {
    if (locked.current || uploading || !image) return;
    if (draft && !normalizePoem(poem)) { setError("Use three nonempty lines, up to 300 characters, before refining."); return; }
    locked.current = true; setBusy("Generating poem…"); setError(""); setNotice("");
    const controller = new AbortController();
    generationRequest.current = controller;
    try {
      const response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ imageId: image.id, situation, refinement, previousPoem: draft ? poem : "" }), signal: controller.signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Please try again.");
      const generated = normalizePoem(data.caption);
      if (typeof data.id !== "string" || !generated) throw new Error("No three-line poem was returned. Your draft is unchanged; please retry.");
      if (controller.signal.aborted) return;
      if (draft) setPreviousVersion({ draft, poem });
      setDraft({ id: data.id, caption: generated, tone: refinement }); setPoem(generated);
    } catch (reason) { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Couldn’t connect. Please retry."); }
    finally {
      if (generationRequest.current === controller) {
        generationRequest.current = null; locked.current = false; setBusy("");
      }
    }
  }
  async function save() {
    if (locked.current || !draft) return;
    const edited = normalizePoem(poem);
    if (!edited) { setError("Use three nonempty lines, up to 300 characters total."); return; }
    locked.current = true; setBusy("Saving poem…"); setError(""); setNotice("");
    try {
      let generationId = draft.id;
      if (edited !== draft.caption) {
        const response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "edit", generationId, poem: edited }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Couldn’t save your edits.");
        generationId = data.id;
        // Retain the saved revision so a publish retry doesn't create it twice.
        setDraft({ id: generationId, caption: edited, tone: draft.tone });
      }
      const response = await fetch("/api/publish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ generationId, pin: selectedPin }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Couldn’t save your poem.");
      setDraft(null); setPoem(""); setSituation(""); router.refresh(); onPublished();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Couldn’t connect. Your edits are still here."); }
    finally { locked.current = false; setBusy(""); }
  }
  function resetDraft() { setDraft(null); setPoem(""); setPreviousVersion(null); setError(""); setNotice(""); }
  // Use the same plain tone labels before and after generation.
  const toneLabel = (option: string) => { const word = option.replace(/^More\s+/i, ""); return word.charAt(0).toUpperCase() + word.slice(1); };
  return <form onSubmit={event => { event.preventDefault(); void (draft ? save() : generate(tone)); }}>
    <fieldset disabled={!!busy} className={styles.composerFields}>
      {!draft && <ImagePicker selected={image} onSelect={setImage} onBusy={setUploading} />}
      <label>What stands out to you in this moment? (optional)<textarea value={situation} onChange={event => setSituation(event.target.value)} maxLength={500} rows={3} placeholder="The late sunlight turned the windows gold. I stopped for a moment on my way home." /></label>

    </fieldset>
    {draft && <div className={styles.poemEditor}>
      <label>Your poem<textarea value={poem} onChange={event => setPoem(event.target.value)} rows={4} maxLength={300} disabled={!!busy} aria-describedby="poem-edit-hint" /></label>
      {previousVersion && <button className={styles.undoVersion} type="button" disabled={!!busy} onClick={undoVersion}>↶ Undo last version</button>}
      <p id="poem-edit-hint">Make it your own. Three lines, up to 300 characters.</p>
    </div>}
    <div className={styles.tonePicker} role="group" aria-label="Poem tone (optional)">
      <div className={styles.toneHeader}>
        <span>Tone (optional)</span>
        {draft && <small>Current version: <strong>{draft.tone ? toneLabel(draft.tone) : "Default"}</strong></small>}
      </div>
      <div className={styles.toneOptions}>
        <button type="button" disabled={!!busy} aria-pressed={tone === ""} onClick={() => setTone("")}>Default</button>
        {refinementOptions.map(option => <button key={option} type="button" disabled={!!busy} aria-pressed={tone === option} onClick={() => setTone(option)}>{toneLabel(option)}</button>)}
      </div>
      {draft && tone !== draft.tone && <p className={styles.toneHint} role="status">Selected: {tone ? toneLabel(tone) : "Default"}. Click Regenerate to apply.</p>}
    </div>
    {notice && <p className={styles.generationNotice} role="status">{notice}</p>}
    {error && <div className={styles.captionError} role="alert">{error}</div>}
    {busy && <div className={styles.generationLoading}>
      <p role="status">{busy} {busy === "Generating poem…" && "This can take a few minutes. The bar estimates waiting time."}</p>
      <div className={styles.generationProgress}>
        <div className={styles.generationTrack} role="progressbar" aria-valuetext="Waiting for a response; animation is estimated, not measured progress" aria-label={busy}>
          <span className={styles.generationRunner} />
        </div>
        {busy === "Generating poem…" && <button className={styles.stopGeneration} type="button" onClick={stopGeneration} aria-label="Stop generating" title="Stop generating">×</button>}
      </div>
    </div>}
    {image && draft && <div className={styles.captionPreview}><Image src={image.image_url} alt={image.description} width={300} height={230} unoptimized /></div>}
    {draft && <div className={styles.composerLocation}>
      <strong className={styles.selectedLocation}>{selectedPin.location || "Columbia campus"}</strong>
      <button type="button" disabled={!!busy} onClick={onPickLocation}>Change location</button>
    </div>}
    {draft && <div className={`${styles.composerActions} ${styles.draftActions}`}>
      <button type="button" disabled={!!busy} onClick={() => void generate(tone)}>Regenerate</button>
      <button type="button" disabled={!!busy} onClick={resetDraft}>Change image</button>
    </div>}
    <div className={`${styles.composerActions} ${draft ? styles.saveMemoryStep : ""}`}>
      <button className={styles.authButton} disabled={!!busy || uploading || !image} type="submit">{busy || (draft ? "Save memory" : "Generate poem")}</button>
    </div>
    <button className={styles.discardPost} type="button" disabled={!!busy || uploading} onClick={onDiscard}>Discard post</button>
  </form>;
}

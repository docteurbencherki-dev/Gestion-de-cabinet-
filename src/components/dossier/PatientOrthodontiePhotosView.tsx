import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Contrast,
  Image as ImageIcon,
  Images,
  Plus,
  RotateCcw,
  RotateCw,
  ScanLine,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Patient, PatientPhoto, Treatment } from "../../types";
import type { OdfPatientMediaSectionProps } from "./OdfPatientMediaSection";
import ConfirmDialog from "../ui/ConfirmDialog";
import { useOdfTheme } from "../../context/SettingsContext";

async function compressImage(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1400;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function readFilesAsDataUrls(files: File[]): Promise<string[]> {
  const urls = await Promise.all(
    files.map(
      (file) =>
        new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve(typeof reader.result === "string" ? reader.result : "");
          reader.onerror = () => resolve("");
          reader.readAsDataURL(file);
        })
    )
  );
  return urls.filter(Boolean);
}

function formatShortDateFr(raw?: string): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function extractPhotoLabelFr(photo: PatientPhoto, fallback: string): string {
  if (photo.tag && photo.tag.trim()) {
    const cleaned = photo.tag.replace(/^ODF\s*-\s*/i, "").trim();
    if (cleaned) return cleaned;
  }
  if (photo.type === "session_photo_1") return "Séance (Photo 1)";
  if (photo.type === "session_photo_2") return "Séance (Photo 2)";
  return fallback;
}

interface MediaGalleryItem {
  id: string;
  photoId?: string;
  url: string;
  label: string;
  date: string;
  isRadio: boolean;
  rotation: number;
  deletable: boolean;
  canPersistRotation: boolean;
}

export interface PatientOrthodontiePhotosViewProps {
  patient: Patient;
  allTreatments?: Treatment[];
  storage?: OdfPatientMediaSectionProps["storage"];
  onModalOpenChange?: (open: boolean) => void;
  onClose?: () => void;
}

export const PatientOrthodontiePhotosView: React.FC<
  PatientOrthodontiePhotosViewProps
> = ({ patient, allTreatments = [], storage, onModalOpenChange, onClose }) => {
  const odfTheme = useOdfTheme();
  const patientId = patient?.id ? String(patient.id) : "";

  const [patientPhotos, setPatientPhotos] = useState<PatientPhoto[]>(() => {
    if (storage?.getPatientPhotos && patientId) {
      return storage.getPatientPhotos(patientId) || [];
    }
    return [];
  });
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [rotations, setRotations] = useState<Record<string, number>>({});
  const [zoom, setZoom] = useState(1);
  const [isNegative, setIsNegative] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isUploadingRadio, setIsUploadingRadio] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{
    id: string;
    label: string;
    isRadio: boolean;
  } | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const radioInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    onModalOpenChange?.(Boolean(confirmDelete || previewId));
  }, [confirmDelete, previewId, onModalOpenChange]);

  useEffect(() => {
    setPreviewId(null);
    setRotations({});
    setZoom(1);
    setIsNegative(false);
    setConfirmDelete(null);

    if (!patientId) {
      setPatientPhotos([]);
      return;
    }

    let mounted = true;
    if (storage?.getPatientPhotos) {
      setPatientPhotos(storage.getPatientPhotos(patientId) || []);
    }

    if (String(patientId).startsWith("sim-")) {
      return () => {
        mounted = false;
      };
    }

    const loadPhotos = async () => {
      try {
        const res = await fetch(
          `/api/photos?patientId=${encodeURIComponent(patientId)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (mounted && Array.isArray(data)) {
          const fromStorage = storage?.getPatientPhotos
            ? storage.getPatientPhotos(patientId) || []
            : [];
          const seen = new Set<string>();
          const unique = [...data, ...fromStorage].filter((p: PatientPhoto) => {
            if (!p || !p.id || seen.has(p.id)) return false;
            seen.add(p.id);
            return true;
          });
          setPatientPhotos(unique);
        }
      } catch (err) {
        console.warn("PatientOrthodontiePhotosView: fetch /api/photos failed", err);
      }
    };

    void loadPhotos();
    return () => {
      mounted = false;
    };
  }, [patientId, storage]);

  const isOdfPhotoRecord = (photo?: PatientPhoto | null): boolean => {
    if (!photo || !photo.url) return false;
    const tag = (photo.tag || "").trim();
    return /^odf\b/i.test(tag);
  };

  const allItems = useMemo<MediaGalleryItem[]>(() => {
    const items: MediaGalleryItem[] = [];
    const seenUrls = new Set<string>();

    if (patient.photo_url) {
      seenUrls.add(patient.photo_url);
      items.push({
        id: "avatar-patient",
        url: patient.photo_url,
        label: "Photo du dossier",
        date: patient.created_at || "",
        isRadio: false,
        rotation: 0,
        deletable: false,
        canPersistRotation: false,
      });
    }

    const clinical = patientPhotos
      .filter((p) => isOdfPhotoRecord(p) && p.type !== "xray")
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    for (const p of clinical) {
      if (seenUrls.has(p.url)) continue;
      seenUrls.add(p.url);
      items.push({
        id: p.id,
        photoId: p.id,
        url: p.url,
        label: extractPhotoLabelFr(p, "Photo clinique"),
        date: p.date || "",
        isRadio: false,
        rotation: p.rotation || 0,
        deletable: true,
        canPersistRotation: !String(p.id).startsWith("sim-"),
      });
    }

    const xrays = patientPhotos
      .filter((p) => isOdfPhotoRecord(p) && p.type === "xray")
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    for (const x of xrays) {
      if (seenUrls.has(x.url)) continue;
      seenUrls.add(x.url);
      items.push({
        id: x.id,
        photoId: x.id,
        url: x.url,
        label: extractPhotoLabelFr(x, "Radiographie"),
        date: x.date || "",
        isRadio: true,
        rotation: x.rotation || 0,
        deletable: true,
        canPersistRotation: !String(x.id).startsWith("sim-"),
      });
    }

    return items;
  }, [patient.photo_url, patient.created_at, patientPhotos]);

  const photoItems = useMemo(
    () => allItems.filter((i) => !i.isRadio),
    [allItems]
  );
  const radioItems = useMemo(
    () => allItems.filter((i) => i.isRadio),
    [allItems]
  );

  const orderedItems = useMemo(
    () => [...photoItems, ...radioItems],
    [photoItems, radioItems]
  );

  const previewIndex = useMemo(() => {
    if (!previewId) return -1;
    return orderedItems.findIndex((i) => i.id === previewId);
  }, [orderedItems, previewId]);

  const previewItem = previewIndex >= 0 ? orderedItems[previewIndex] : null;
  const previewRotation = previewItem
    ? rotations[previewItem.id] !== undefined
      ? rotations[previewItem.id]
      : previewItem.rotation
    : 0;

  useEffect(() => {
    if (confirmDelete) {
      const handleEsc = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopImmediatePropagation();
          setConfirmDelete(null);
        }
      };
      window.addEventListener("keydown", handleEsc, true);
      return () => window.removeEventListener("keydown", handleEsc, true);
    }

    if (!previewId) return;

    const handleLightboxKeys = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        setPreviewId(null);
        setZoom(1);
        setIsNegative(false);
      } else if (e.key === "ArrowRight" && orderedItems.length > 1) {
        e.preventDefault();
        const nextIdx = (previewIndex + 1) % orderedItems.length;
        setPreviewId(orderedItems[nextIdx].id);
        setZoom(1);
        setIsNegative(false);
      } else if (e.key === "ArrowLeft" && orderedItems.length > 1) {
        e.preventDefault();
        const prevIdx =
          (previewIndex - 1 + orderedItems.length) % orderedItems.length;
        setPreviewId(orderedItems[prevIdx].id);
        setZoom(1);
        setIsNegative(false);
      }
    };
    window.addEventListener("keydown", handleLightboxKeys, true);
    return () => window.removeEventListener("keydown", handleLightboxKeys, true);
  }, [confirmDelete, previewId, orderedItems, previewIndex]);

  const openPreview = (item: MediaGalleryItem) => {
    setPreviewId(item.id);
    setZoom(1);
    setIsNegative(false);
  };

  const handleRotate = async (delta: number) => {
    if (!previewItem) return;
    const nextRot = ((previewRotation + delta) % 360 + 360) % 360;
    setRotations((prev) => ({ ...prev, [previewItem.id]: nextRot }));

    if (
      previewItem.canPersistRotation &&
      previewItem.photoId &&
      !String(patientId).startsWith("sim-")
    ) {
      try {
        await fetch(
          `/api/photos/${encodeURIComponent(previewItem.photoId)}/rotation`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rotation: nextRot }),
          }
        );
      } catch (err) {
        console.warn("PATCH rotation failed", err);
      }
    }
  };

  const handleUploadFiles = async (
    files: FileList | null,
    kind: "photo" | "radio"
  ) => {
    if (!files || files.length === 0 || !patientId) return;
    if (kind === "photo") setIsUploadingPhoto(true);
    else setIsUploadingRadio(true);

    try {
      const validUrls = await readFilesAsDataUrls(Array.from(files));
      if (validUrls.length === 0) return;

      const created: PatientPhoto[] = [];
      for (let i = 0; i < validUrls.length; i++) {
        const compressed = await compressImage(validUrls[i]);
        const id = `${kind === "photo" ? "photo" : "radio"}-${Date.now()}-${i}-${Math.random()
          .toString(36)
          .slice(2, 8)}`;

        const newItem: PatientPhoto = {
          id,
          patientId,
          type: kind === "photo" ? "general" : "xray",
          tag:
            kind === "photo" ? "ODF - Photo clinique" : "ODF - Radiographie",
          date: new Date().toISOString(),
          url: compressed,
        };

        if (storage?.savePhoto) {
          try {
            await storage.savePhoto(newItem);
          } catch (err) {
            console.warn("storage.savePhoto failed", err);
          }
        }
        created.push(newItem);
      }

      if (!String(patientId).startsWith("sim-")) {
        try {
          await fetch("/api/photos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(created),
          });
        } catch (err) {
          console.warn("fetch /api/photos POST failed", err);
        }
      }

      setPatientPhotos((prev) => {
        const seen = new Set<string>();
        return [...created, ...prev].filter((p) => {
          if (!p || !p.id || seen.has(p.id)) return false;
          seen.add(p.id);
          return true;
        });
      });
    } catch (err) {
      console.error("Failed to upload media", err);
    } finally {
      if (kind === "photo") {
        setIsUploadingPhoto(false);
        if (photoInputRef.current) photoInputRef.current.value = "";
      } else {
        setIsUploadingRadio(false);
        if (radioInputRef.current) radioInputRef.current.value = "";
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const { id } = confirmDelete;
    try {
      if (storage?.deletePhoto) {
        await storage.deletePhoto(id);
      } else {
        await fetch(`/api/photos/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
      }
      setPatientPhotos((prev) => prev.filter((p) => p.id !== id));
      if (previewId === id) {
        setPreviewId(null);
        setZoom(1);
        setIsNegative(false);
      }
    } catch (err) {
      console.error("Failed to delete media", err);
    } finally {
      setConfirmDelete(null);
    }
  };

  const renderMediaCard = (item: MediaGalleryItem) => {
    const rot =
      rotations[item.id] !== undefined ? rotations[item.id] : item.rotation;
    return (
      <div
        key={`card-${item.id}`}
        className={`group relative rounded-xl overflow-hidden border transition-all aspect-[4/3] shadow-lg ${
          item.isRadio
            ? `bg-black border-white/15 ${odfTheme.hoverCardBorder}`
            : "bg-slate-900 border-white/15 hover:border-emerald-400"
        }`}
      >
        <button
          type="button"
          onClick={() => openPreview(item)}
          className="w-full h-full relative overflow-hidden cursor-pointer flex items-center justify-center"
          title={`${item.label}${
            item.date ? ` • ${formatShortDateFr(item.date)}` : ""
          }`}
        >
          <img
            src={item.url}
            alt={item.label}
            referrerPolicy="no-referrer"
            style={
              rot !== 0
                ? {
                    transform: `rotate(${rot}deg)${
                      rot % 180 !== 0 ? " scale(1.25)" : ""
                    }`,
                  }
                : undefined
            }
            className={`w-full h-full transition-transform duration-300 group-hover:scale-105 ${
              item.isRadio ? "object-contain" : "object-cover"
            }`}
          />

          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent px-2.5 py-2 text-left">
            <div className="text-[11px] sm:text-xs font-bold text-white truncate">
              {item.label}
            </div>
            <div className="text-[10px] font-semibold text-slate-300 tabular-nums">
              {item.date ? formatShortDateFr(item.date) : "Dossier"}
            </div>
          </div>
        </button>

        {item.deletable && item.photoId && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setConfirmDelete({
                id: item.photoId!,
                label: item.label,
                isRadio: item.isRadio,
              });
            }}
            className="absolute top-2 right-2 z-10 w-7 h-7 rounded-lg bg-slate-950/80 hover:bg-rose-600 text-white opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center cursor-pointer shadow-sm"
            title="Supprimer"
            aria-label="Supprimer"
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      dir="ltr"
      className="fixed inset-0 z-[260] bg-[#0b1526] flex flex-col overflow-hidden select-none"
    >
      {/* En-tête plein écran avec bouton Fermer (X) */}
      <header className={`px-4 sm:px-6 py-3 ${odfTheme.headerBg} border-b border-white/15 flex items-center justify-between gap-3 shrink-0 shadow-md`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <Images size={19} className={`${odfTheme.accentIcon} shrink-0`} />
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white truncate">
              Photos & Radiographies
            </h2>
            <p className={`text-[11px] font-semibold ${odfTheme.accentIcon} truncate`}>
              {patient.full_name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => void handleUploadFiles(e.target.files, "photo")}
          />
          <input
            ref={radioInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => void handleUploadFiles(e.target.files, "radio")}
          />

          <button
            type="button"
            disabled={!patientId || isUploadingPhoto}
            onClick={() => photoInputRef.current?.click()}
            className="h-9 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-sm"
          >
            <Plus size={14} strokeWidth={2.8} />
            <span>{isUploadingPhoto ? "Envoi..." : "Photo"}</span>
          </button>

          <button
            type="button"
            disabled={!patientId || isUploadingRadio}
            onClick={() => radioInputRef.current?.click()}
            className={`h-9 px-3 rounded-xl bg-white ${odfTheme.hoverSoftBg} disabled:opacity-50 ${odfTheme.accentText} text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-sm`}
          >
            <Plus size={14} strokeWidth={2.8} />
            <span>{isUploadingRadio ? "Envoi..." : "Radio"}</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer les photos"
              title="Fermer"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/15 hover:bg-rose-600 text-white border border-white/25 flex items-center justify-center transition-colors cursor-pointer active:scale-95"
            >
              <X size={20} strokeWidth={2.6} />
            </button>
          )}
        </div>
      </header>

      {/* Grille plein écran : Photos en haut, Radiographies en dessous (3 par ligne) */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {allItems.length === 0 ? (
          <div className="h-full min-h-[360px] flex flex-col items-center justify-center text-center gap-4 text-slate-300">
            <ImageIcon size={54} strokeWidth={1.5} className={`${odfTheme.accentIcon} opacity-75`} />
            <div className="space-y-1">
              <p className="text-sm font-bold text-white">
                Aucune photo ni radiographie enregistrée
              </p>
              <p className="text-xs text-slate-400">
                Ajoutez des photos cliniques ou des radiographies depuis les boutons ci-dessus.
              </p>
            </div>
          </div>
        ) : (
          <div className="max-w-[1440px] mx-auto space-y-8">
            {/* Section Photos */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-white">
                <Camera size={16} className="text-emerald-400 shrink-0" />
                <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider">
                  Photos ({photoItems.length})
                </h3>
              </div>

              {photoItems.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  {photoItems.map((item) => renderMediaCard(item))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">
                  Aucune photo clinique enregistrée.
                </p>
              )}
            </section>

            {/* Section Radiographies (sous les photos) */}
            <section className="space-y-3 pt-6 border-t border-white/15">
              <div className="flex items-center gap-2 text-white">
                <ScanLine size={16} className={`${odfTheme.accentIcon} shrink-0`} />
                <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider">
                  Radiographies ({radioItems.length})
                </h3>
              </div>

              {radioItems.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  {radioItems.map((item) => renderMediaCard(item))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">
                  Aucune radiographie enregistrée.
                </p>
              )}
            </section>
          </div>
        )}
      </div>

      {/* Visionneuse agrandie au clic sur une photo/radio */}
      {previewItem && (
        <div className="fixed inset-0 z-[270] bg-black/95 flex flex-col overflow-hidden">
          <div className={`px-4 sm:px-6 py-3 ${odfTheme.headerBg} border-b border-white/15 flex flex-wrap items-center justify-between gap-2.5 shrink-0`}>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white truncate">
                {previewItem.label}
              </h3>
              <p className={`text-[11px] font-semibold ${odfTheme.accentIcon} tabular-nums`}>
                {previewItem.date
                  ? formatShortDateFr(previewItem.date)
                  : "Photo du dossier"}{" "}
                · {previewIndex + 1} / {orderedItems.length}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))
                }
                disabled={zoom <= 0.5}
                title="Zoom arrière"
                aria-label="Zoom arrière"
                className="h-9 w-9 rounded-lg bg-white/10 hover:bg-white/25 disabled:opacity-40 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ZoomOut size={15} />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                title="Réinitialiser le zoom"
                className="h-9 px-2.5 rounded-lg bg-white/10 hover:bg-white/25 text-white text-xs font-black tabular-nums cursor-pointer transition-colors"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))
                }
                disabled={zoom >= 2.5}
                title="Zoom avant"
                aria-label="Zoom avant"
                className="h-9 w-9 rounded-lg bg-white/10 hover:bg-white/25 disabled:opacity-40 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ZoomIn size={15} />
              </button>

              <div className="h-5 w-[1px] bg-white/20 mx-0.5" />

              <button
                type="button"
                onClick={() => void handleRotate(-90)}
                title="Pivoter à gauche"
                aria-label="Pivoter à gauche"
                className="h-9 w-9 rounded-lg bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                onClick={() => void handleRotate(90)}
                title="Pivoter à droite"
                aria-label="Pivoter à droite"
                className="h-9 w-9 rounded-lg bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <RotateCw size={15} />
              </button>

              {previewItem.isRadio && (
                <button
                  type="button"
                  onClick={() => setIsNegative((prev) => !prev)}
                  className={`h-9 px-2.5 rounded-lg text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isNegative
                      ? "bg-indigo-500 text-white shadow-sm"
                      : "bg-white/10 hover:bg-white/25 text-white"
                  }`}
                  title="Inverser les couleurs (négatif)"
                >
                  <Contrast size={14} />
                  <span className="hidden sm:inline">Négatif</span>
                </button>
              )}

              {previewItem.deletable && previewItem.photoId && (
                <button
                  type="button"
                  onClick={() =>
                    setConfirmDelete({
                      id: previewItem.photoId!,
                      label: previewItem.label,
                      isRadio: previewItem.isRadio,
                    })
                  }
                  title="Supprimer cet élément"
                  aria-label="Supprimer cet élément"
                  className="h-9 w-9 rounded-lg bg-rose-600/90 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setPreviewId(null);
                  setZoom(1);
                  setIsNegative(false);
                }}
                aria-label="Fermer l'aperçu"
                title="Fermer"
                className="h-9 w-9 rounded-lg bg-white/15 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer ml-1"
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>
          </div>

          <div className="relative flex-1 flex items-center justify-center p-4 overflow-hidden">
            <img
              src={previewItem.url}
              alt={previewItem.label}
              referrerPolicy="no-referrer"
              style={{
                transform: `rotate(${previewRotation}deg) scale(${zoom})`,
                filter: isNegative ? "invert(1)" : undefined,
              }}
              className="max-w-full max-h-full object-contain transition-transform duration-200 rounded-lg"
            />

            {orderedItems.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const prevIdx =
                      (previewIndex - 1 + orderedItems.length) %
                      orderedItems.length;
                    openPreview(orderedItems[prevIdx]);
                  }}
                  aria-label="Précédente"
                  className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shadow-lg"
                >
                  <ChevronLeft size={22} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (previewIndex + 1) % orderedItems.length;
                    openPreview(orderedItems[nextIdx]);
                  }}
                  aria-label="Suivante"
                  className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shadow-lg"
                >
                  <ChevronRight size={22} />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmDelete)}
        title={
          confirmDelete?.isRadio
            ? "Supprimer cette radiographie ?"
            : "Supprimer cette photo ?"
        }
        message={
          confirmDelete
            ? `Voulez-vous vraiment supprimer « ${confirmDelete.label} » ?`
            : ""
        }
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmDelete(null)}
        type="danger"
        lang="fr"
      />
    </div>
  );
};

export default PatientOrthodontiePhotosView;

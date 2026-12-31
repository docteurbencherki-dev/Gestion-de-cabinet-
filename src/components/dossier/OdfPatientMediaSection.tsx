import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Contrast,
  Image as ImageIcon,
  Plus,
  RotateCw,
  ScanLine,
  Trash2,
  X,
} from "lucide-react";
import { Patient, PatientPhoto, Treatment } from "../../types";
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

function formatShortDate(raw?: string, lang: "fr" | "ar" | "en" = "fr"): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  const locale = lang === "ar" ? "ar-DZ" : lang === "en" ? "en-GB" : "fr-FR";
  return d.toLocaleDateString(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function extractPhotoLabel(
  photo: PatientPhoto,
  fallback: string,
  lang: "fr" | "ar" | "en" = "fr"
): string {
  if (photo.tag && photo.tag.trim()) {
    const cleaned = photo.tag.replace(/^ODF\s*-\s*/i, "").trim();
    if (cleaned) return cleaned;
  }
  if (photo.type === "session_photo_1") {
    return lang === "ar"
      ? "حصة (صورة 1)"
      : lang === "en"
      ? "Session (Photo 1)"
      : "Séance (Photo 1)";
  }
  if (photo.type === "session_photo_2") {
    return lang === "ar"
      ? "حصة (صورة 2)"
      : lang === "en"
      ? "Session (Photo 2)"
      : "Séance (Photo 2)";
  }
  return fallback;
}

function isOdfPhotoRecord(photo?: PatientPhoto | null): boolean {
  if (!photo || !photo.url) return false;
  const tag = (photo.tag || "").trim();
  return /^odf\b/i.test(tag);
}

interface LightboxMediaItem {
  id: string;
  url: string;
  title: string;
  date: string;
  isRadio: boolean;
  rotation: number;
}

export interface OdfPatientMediaSectionProps {
  patient?: Patient;
  allTreatments?: Treatment[];
  storage?: {
    getPatientPhotos?: (patientId: string) => PatientPhoto[];
    savePhoto?: (photo: PatientPhoto) => Promise<any> | void;
    deletePhoto?: (id: string) => Promise<any> | void;
  };
  lang?: string;
}

export const OdfPatientMediaSection: React.FC<OdfPatientMediaSectionProps> = ({
  patient,
  allTreatments = [],
  storage,
  lang = "fr",
}) => {
  const odfTheme = useOdfTheme();
  const l: "fr" | "ar" | "en" =
    lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const isRtl = l === "ar";
  const photoFallbackLabel =
    l === "ar" ? "صورة سريرية" : l === "en" ? "Clinical photo" : "Photo clinique";
  const radioFallbackLabel =
    l === "ar" ? "صورة أشعة" : l === "en" ? "Radiograph" : "Radiographie";
  const patientId = patient?.id ? String(patient.id) : "";

  const [patientPhotos, setPatientPhotos] = useState<PatientPhoto[]>(() => {
    if (storage?.getPatientPhotos && patientId) {
      return storage.getPatientPhotos(patientId) || [];
    }
    return [];
  });

  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isUploadingRadio, setIsUploadingRadio] = useState(false);

  const [photoRotations, setPhotoRotations] = useState<Record<string, number>>(
    {}
  );

  const [lightboxGallery, setLightboxGallery] = useState<LightboxMediaItem[]>(
    []
  );
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxNegative, setLightboxNegative] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState<{
    id: string;
    label: string;
    kind: "photo" | "radio";
  } | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const radioInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!patientId) {
      setPatientPhotos([]);
      return;
    }

    let isMounted = true;
    if (storage?.getPatientPhotos) {
      setPatientPhotos(storage.getPatientPhotos(patientId) || []);
    }

    if (String(patientId).startsWith("sim-")) {
      return () => {
        isMounted = false;
      };
    }

    const fetchPhotos = async () => {
      try {
        const res = await fetch(
          `/api/photos?patientId=${encodeURIComponent(patientId)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (isMounted && Array.isArray(data)) {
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
        console.warn("OdfPatientMediaSection: fetch /api/photos failed", err);
      }
    };

    fetchPhotos();
    return () => {
      isMounted = false;
    };
  }, [patientId, storage]);

  const getRotation = (id?: string, fallback = 0) =>
    id && photoRotations[id] !== undefined ? photoRotations[id] : fallback;

  const clinicalPhotos = useMemo(() => {
    const seen = new Set<string>();
    const list: PatientPhoto[] = [];
    for (const p of patientPhotos) {
      if (!p || !p.id || seen.has(p.id)) continue;
      seen.add(p.id);
      if (isOdfPhotoRecord(p) && p.type !== "xray") list.push(p);
    }
    return list.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [patientPhotos]);

  const radiologyList = useMemo(() => {
    const seen = new Set<string>();
    const list: {
      id: string;
      photoId?: string;
      type: string;
      date: string;
      imageUrl?: string;
      rotation: number;
      deletable: boolean;
    }[] = [];

    patientPhotos.forEach((p) => {
      if (!p || !p.id || seen.has(p.id)) return;
      seen.add(p.id);
      if (!isOdfPhotoRecord(p) || p.type !== "xray") return;

      list.push({
        id: `rad-photo-${p.id}`,
        photoId: p.id,
        type: extractPhotoLabel(p, radioFallbackLabel, l),
        date: p.date || new Date().toISOString(),
        imageUrl: p.url,
        rotation: p.rotation || 0,
        deletable: true,
      });
    });

    return list.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [patientPhotos, l, radioFallbackLabel]);

  useEffect(() => {
    if (!isLightboxOpen && !confirmDelete) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (confirmDelete) {
          setConfirmDelete(null);
        } else {
          setIsLightboxOpen(false);
          setLightboxNegative(false);
        }
      } else if (isLightboxOpen && lightboxGallery.length > 1) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          e.stopImmediatePropagation();
          setLightboxIndex((prev) => (prev + 1) % lightboxGallery.length);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          e.stopImmediatePropagation();
          setLightboxIndex(
            (prev) => (prev - 1 + lightboxGallery.length) % lightboxGallery.length
          );
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isLightboxOpen, confirmDelete, lightboxGallery.length]);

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
          tag: kind === "photo" ? "ODF - Photo clinique" : "ODF - Radiographie",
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
      if (isLightboxOpen) {
        const nextGallery = lightboxGallery.filter((item) => item.id !== id);
        if (nextGallery.length === 0) {
          setIsLightboxOpen(false);
          setLightboxNegative(false);
        } else {
          setLightboxGallery(nextGallery);
          setLightboxIndex((prev) => Math.min(prev, nextGallery.length - 1));
        }
      }
    } catch (err) {
      console.error("Failed to delete media", err);
    } finally {
      setConfirmDelete(null);
    }
  };

  const openPhotoLightbox = (index: number) => {
    const gallery: LightboxMediaItem[] = clinicalPhotos.map((p) => ({
      id: p.id,
      url: p.url,
      title: extractPhotoLabel(p, photoFallbackLabel, l),
      date: formatShortDate(p.date, l),
      isRadio: false,
      rotation: getRotation(p.id, p.rotation || 0),
    }));
    setLightboxGallery(gallery);
    setLightboxIndex(index);
    setLightboxNegative(false);
    setIsLightboxOpen(true);
  };

  const openRadioLightbox = (targetId: string) => {
    const withImage = radiologyList.filter((r) => Boolean(r.imageUrl));
    const gallery: LightboxMediaItem[] = withImage.map((r) => {
      const mediaId = r.photoId || r.id;
      return {
        id: mediaId,
        url: r.imageUrl!,
        title: r.type,
        date: formatShortDate(r.date, l),
        isRadio: true,
        rotation: getRotation(mediaId, r.rotation),
      };
    });
    const idx = gallery.findIndex((g) => g.id === targetId);
    if (idx === -1) return;
    setLightboxGallery(gallery);
    setLightboxIndex(idx);
    setLightboxNegative(false);
    setIsLightboxOpen(true);
  };

  const handleRotateActive = async () => {
    const current = lightboxGallery[lightboxIndex];
    if (!current) return;
    const nextRot = (current.rotation + 90) % 360;
    setPhotoRotations((prev) => ({ ...prev, [current.id]: nextRot }));
    setLightboxGallery((prev) =>
      prev.map((item, i) =>
        i === lightboxIndex ? { ...item, rotation: nextRot } : item
      )
    );
    if (!String(current.id).startsWith("sim-") && !String(patientId).startsWith("sim-")) {
      try {
        await fetch(`/api/photos/${encodeURIComponent(current.id)}/rotation`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rotation: nextRot }),
        });
      } catch (err) {
        console.warn("PATCH rotation failed", err);
      }
    }
  };

  const activeLightboxItem = lightboxGallery[lightboxIndex];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-stretch">
      {/* 6. PHOTOS DU PATIENT */}
      <section className={`rounded-2xl bg-white border ${odfTheme.cardBorder} p-4 sm:p-5 shadow-md space-y-4 flex flex-col justify-between`}>
        <div className="space-y-4">
          <div className={`-mx-4 -mt-4 sm:-mx-5 sm:-mt-5 px-4 sm:px-5 py-3 rounded-t-[15px] ${odfTheme.cardHeaderBg} border-b ${odfTheme.headerDividerBorder} flex flex-wrap items-center justify-between gap-2.5`}>
            <div className="flex items-center gap-2 min-w-0">
              <Camera size={16} className={`${odfTheme.accentIcon} shrink-0`} />
              <h3 className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-white truncate">
                {l === "ar"
                  ? "6. صور المريض"
                  : l === "en"
                  ? "6. Photos"
                  : "6. Photos"}
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-white text-[10px] font-black tabular-nums shrink-0">
                {String(clinicalPhotos.length).padStart(2, "0")}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">

              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleUploadFiles(e.target.files, "photo")}
              />
              <button
                type="button"
                disabled={!patientId || isUploadingPhoto}
                onClick={() => photoInputRef.current?.click()}
                className={`h-8 px-3 rounded-lg bg-white ${odfTheme.hoverSoftBg} disabled:opacity-50 ${odfTheme.accentText} text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-2xs`}
              >
                <Plus size={13} strokeWidth={2.8} />
                <span>
                  {isUploadingPhoto
                    ? l === "ar"
                      ? "جارٍ الرفع..."
                      : l === "en"
                      ? "Uploading..."
                      : "Envoi..."
                    : l === "ar"
                    ? "إضافة"
                    : l === "en"
                    ? "Add"
                    : "Ajouter"}
                </span>
              </button>
            </div>
          </div>

          {clinicalPhotos.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {clinicalPhotos.map((photo, idx) => {
                const rot = getRotation(photo.id, photo.rotation || 0);
                const label = extractPhotoLabel(photo, photoFallbackLabel, l);
                return (
                  <div
                    key={photo.id}
                    className={`group relative rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shadow-2xs hover:shadow-md ${odfTheme.hoverCardBorder} transition-all aspect-[4/3] flex flex-col`}
                  >
                    <button
                      type="button"
                      onClick={() => openPhotoLightbox(idx)}
                      className="w-full h-full relative overflow-hidden cursor-pointer flex items-center justify-center bg-slate-100"
                      title={`${label} • ${formatShortDate(photo.date, l)}`}
                    >
                      <img
                        src={photo.url}
                        alt={label}
                        style={
                          rot !== 0
                            ? {
                                transform: `rotate(${rot}deg)${
                                  rot % 180 !== 0 ? " scale(1.35)" : ""
                                }`,
                              }
                            : undefined
                        }
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div
                        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent px-2 py-1.5 ${
                          isRtl ? "text-right" : "text-left"
                        }`}
                      >
                        <div className="text-[10px] font-bold text-white truncate">
                          {label}
                        </div>
                        <div className="text-[9px] font-semibold text-slate-200/90 tabular-nums">
                          {formatShortDate(photo.date, l)}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDelete({
                          id: photo.id,
                          label,
                          kind: "photo",
                        });
                      }}
                      className="absolute top-1.5 right-1.5 z-10 w-6 h-6 rounded-lg bg-slate-950/75 hover:bg-rose-600 text-white opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center cursor-pointer shadow-sm"
                      title={
                        l === "ar"
                          ? "حذف الصورة"
                          : l === "en"
                          ? "Delete photo"
                          : "Supprimer la photo"
                      }
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 py-8 px-4 flex flex-col items-center justify-center text-center gap-2">
              <ImageIcon size={26} className="text-slate-400" />
              <div className="text-xs font-bold text-slate-600">
                {l === "ar"
                  ? "لا توجد صور مسجلة لهذا المريض"
                  : l === "en"
                  ? "No photos recorded for this patient"
                  : "Aucune photo enregistrée pour ce patient"}
              </div>
              <div className="text-[11px] font-medium text-slate-400">
                {l === "ar"
                  ? "انقر على «إضافة» لاستيراد صور (الوجه، الجانب، الابتسامة، داخل الفم)."
                  : l === "en"
                  ? "Click « Add » to import photos (front, profile, smile, intra-oral)."
                  : "Cliquez sur « Ajouter » pour importer des photos (face, profil, sourire, intra-orale)."}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 7. RADIOGRAPHIES DU PATIENT */}
      <section className={`rounded-2xl bg-white border ${odfTheme.cardBorder} p-4 sm:p-5 shadow-md space-y-4 flex flex-col justify-between`}>
        <div className="space-y-4">
          <div className={`-mx-4 -mt-4 sm:-mx-5 sm:-mt-5 px-4 sm:px-5 py-3 rounded-t-[15px] ${odfTheme.cardHeaderBg} border-b ${odfTheme.headerDividerBorder} flex flex-wrap items-center justify-between gap-2.5`}>
            <div className="flex items-center gap-2 min-w-0">
              <ScanLine size={16} className={`${odfTheme.accentIcon} shrink-0`} />
              <h3 className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-white truncate">
                {l === "ar"
                  ? "7. صور الأشعة للمريض"
                  : l === "en"
                  ? "7. Radiographies"
                  : "7. Radiographies"}
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-white text-[10px] font-black tabular-nums shrink-0">
                {String(radiologyList.length).padStart(2, "0")}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">

              <input
                ref={radioInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleUploadFiles(e.target.files, "radio")}
              />
              <button
                type="button"
                disabled={!patientId || isUploadingRadio}
                onClick={() => radioInputRef.current?.click()}
                className={`h-8 px-3 rounded-lg bg-white ${odfTheme.hoverSoftBg} disabled:opacity-50 ${odfTheme.accentText} text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-2xs`}
              >
                <Plus size={13} strokeWidth={2.8} />
                <span>
                  {isUploadingRadio
                    ? l === "ar"
                      ? "جارٍ الرفع..."
                      : l === "en"
                      ? "Uploading..."
                      : "Envoi..."
                    : l === "ar"
                    ? "إضافة"
                    : l === "en"
                    ? "Add"
                    : "Ajouter"}
                </span>
              </button>
            </div>
          </div>

          {radiologyList.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {radiologyList.map((radio) => {
                const mediaId = radio.photoId || radio.id;
                const rot = getRotation(mediaId, radio.rotation);
                return (
                  <div
                    key={radio.id}
                    className={`group relative rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-2xs hover:shadow-md ${odfTheme.hoverCardBorder} transition-all aspect-[4/3] flex flex-col`}
                  >
                    {radio.imageUrl ? (
                      <button
                        type="button"
                        onClick={() => openRadioLightbox(mediaId)}
                        className="w-full h-full relative overflow-hidden cursor-pointer flex items-center justify-center bg-slate-950"
                        title={`${radio.type} • ${formatShortDate(radio.date, l)}`}
                      >
                        <img
                          src={radio.imageUrl}
                          alt={radio.type}
                          style={
                            rot !== 0
                              ? {
                                  transform: `rotate(${rot}deg)${
                                    rot % 180 !== 0 ? " scale(1.35)" : ""
                                  }`,
                                }
                              : undefined
                          }
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div
                          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2 py-1.5 ${
                            isRtl ? "text-right" : "text-left"
                          }`}
                        >
                          <div className="text-[10px] font-bold text-white truncate">
                            {radio.type}
                          </div>
                          <div className="text-[9px] font-semibold text-indigo-200 tabular-nums">
                            {formatShortDate(radio.date, l)}
                          </div>
                        </div>
                      </button>
                    ) : (
                      <div className="w-full h-full p-2.5 flex flex-col items-center justify-center text-center gap-1 bg-slate-900 text-slate-300">
                        <ScanLine size={20} className="text-indigo-400" />
                        <div className="text-[10px] font-bold text-white line-clamp-2">
                          {radio.type}
                        </div>
                        <div className="text-[9px] text-slate-400 tabular-nums">
                          {formatShortDate(radio.date, l)}
                        </div>
                      </div>
                    )}

                    {radio.deletable && radio.photoId && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDelete({
                            id: radio.photoId!,
                            label: radio.type,
                            kind: "radio",
                          });
                        }}
                        className="absolute top-1.5 right-1.5 z-10 w-6 h-6 rounded-lg bg-slate-950/80 hover:bg-rose-600 text-white opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center cursor-pointer shadow-sm"
                        title={
                          l === "ar"
                            ? "حذف صورة الأشعة"
                            : l === "en"
                            ? "Delete radiograph"
                            : "Supprimer la radiographie"
                        }
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 py-8 px-4 flex flex-col items-center justify-center text-center gap-2">
              <ScanLine size={26} className="text-slate-400" />
              <div className="text-xs font-bold text-slate-600">
                {l === "ar"
                  ? "لا توجد صور أشعة مسجلة لهذا المريض"
                  : l === "en"
                  ? "No radiographs recorded for this patient"
                  : "Aucune radiographie enregistrée pour ce patient"}
              </div>
              <div className="text-[11px] font-medium text-slate-400">
                {l === "ar"
                  ? "انقر على «إضافة» لاستيراد صورة بانورامية أو سيفالومترية أو CBCT."
                  : l === "en"
                  ? "Click « Add » to import a panoramic, cephalometric X-ray, or CBCT."
                  : "Cliquez sur « Ajouter » pour importer une panoramique, téléradiographie ou CBCT."}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Visionneuse plein écran (Lightbox) */}
      {isLightboxOpen &&
        activeLightboxItem &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            dir="ltr"
            onClick={() => {
              setIsLightboxOpen(false);
              setLightboxNegative(false);
            }}
            className="fixed inset-0 z-[10070] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-slate-900 border border-slate-700/80 rounded-2xl overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="px-4 py-3 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-black text-white truncate">
                    {activeLightboxItem.title}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-400 tabular-nums">
                    {activeLightboxItem.date}
                    {lightboxGallery.length > 1
                      ? ` • ${lightboxIndex + 1} / ${lightboxGallery.length}`
                      : ""}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleRotateActive}
                    className="h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                    title={
                      l === "ar"
                        ? "تدوير بزاوية 90°"
                        : l === "en"
                        ? "Rotate 90°"
                        : "Pivoter à 90°"
                    }
                  >
                    <RotateCw size={13} />
                    <span className="hidden sm:inline">
                      {l === "ar" ? "تدوير" : l === "en" ? "Rotate" : "Pivoter"}
                    </span>
                  </button>

                  {activeLightboxItem.isRadio && (
                    <button
                      type="button"
                      onClick={() => setLightboxNegative((prev) => !prev)}
                      className={`h-8 px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                        lightboxNegative
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-800 hover:bg-slate-700 text-slate-100"
                      }`}
                      title={
                        l === "ar"
                          ? "عكس الألوان (نيغاتيف)"
                          : l === "en"
                          ? "Invert colors (negative)"
                          : "Inverser les couleurs (négatif)"
                      }
                    >
                      <Contrast size={13} />
                      <span className="hidden sm:inline">
                        {l === "ar"
                          ? "نيغاتيف"
                          : l === "en"
                          ? "Negative"
                          : "Négatif"}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setIsLightboxOpen(false);
                      setLightboxNegative(false);
                    }}
                    className="w-8 h-8 rounded-lg bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center cursor-pointer transition-colors"
                    title={l === "ar" ? "إغلاق" : l === "en" ? "Close" : "Fermer"}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div className="relative bg-black flex items-center justify-center h-[68vh] sm:h-[74vh] overflow-hidden select-none">
                <img
                  src={activeLightboxItem.url}
                  alt={activeLightboxItem.title}
                  style={{
                    transform: `rotate(${activeLightboxItem.rotation}deg)`,
                    filter: lightboxNegative ? "invert(1)" : undefined,
                  }}
                  className="max-w-full max-h-full object-contain transition-transform duration-200"
                />

                {lightboxGallery.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex(
                          (prev) =>
                            (prev - 1 + lightboxGallery.length) %
                            lightboxGallery.length
                        )
                      }
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-900/75 hover:bg-slate-800 border border-white/20 text-white flex items-center justify-center cursor-pointer transition-all"
                      title={
                        l === "ar" ? "السابق" : l === "en" ? "Previous" : "Précédent"
                      }
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex(
                          (prev) => (prev + 1) % lightboxGallery.length
                        )
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-900/75 hover:bg-slate-800 border border-white/20 text-white flex items-center justify-center cursor-pointer transition-all"
                      title={
                        l === "ar" ? "التالي" : l === "en" ? "Next" : "Suivant"
                      }
                    >
                      <ChevronRight size={20} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Confirmation de suppression */}
      {confirmDelete &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            dir={isRtl ? "rtl" : "ltr"}
            onClick={() => setConfirmDelete(null)}
            className="fixed inset-0 z-[10080] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4"
            >
              <div className="space-y-1">
                <h4 className={`text-sm font-black ${odfTheme.accentText}`}>
                  {confirmDelete.kind === "photo"
                    ? l === "ar"
                      ? "هل تريد حذف هذه الصورة؟"
                      : l === "en"
                      ? "Delete this photo?"
                      : "Supprimer cette photo ?"
                    : l === "ar"
                    ? "هل تريد حذف صورة الأشعة هذه؟"
                    : l === "en"
                    ? "Delete this radiograph?"
                    : "Supprimer cette radiographie ?"}
                </h4>
                <p className="text-xs font-medium text-slate-600">
                  {l === "ar"
                    ? "العنصر :"
                    : l === "en"
                    ? "Item:"
                    : "Élément :"}{" "}
                  <span className="font-bold text-slate-800">
                    {confirmDelete.label}
                  </span>
                </p>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className="h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  {l === "ar" ? "إلغاء" : l === "en" ? "Cancel" : "Annuler"}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer transition-colors"
                >
                  {l === "ar" ? "حذف" : l === "en" ? "Delete" : "Supprimer"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default OdfPatientMediaSection;

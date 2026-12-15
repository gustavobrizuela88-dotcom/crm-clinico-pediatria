"use client";

import React from "react";

interface ClientLogoUploaderProps {
  logoUrl: string;
  onChangeLogo: (base64: string) => void;
}

export function ClientLogoUploader({
  logoUrl,
  onChangeLogo,
}: ClientLogoUploaderProps) {
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_W = 240;
        const scale = img.width > MAX_W ? MAX_W / img.width : 1;
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        onChangeLogo(canvas.toDataURL("image/png", 0.85));
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex items-center gap-3">
      {logoUrl ? (
        <img
          src={logoUrl}
          alt="Logo cliente"
          className="h-12 w-12 rounded-xl border border-slate-300 bg-white object-contain p-1"
        />
      ) : (
        <div className="h-12 w-12 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-[10px] text-slate-400 text-center leading-tight px-1">
          Sin logo
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
          {logoUrl ? "Cambiar Logo" : "Subir Logo"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFile}
            className="hidden"
          />
        </label>
        {logoUrl && (
          <button
            type="button"
            onClick={() => onChangeLogo("")}
            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
          >
            Quitar
          </button>
        )}
      </div>
    </div>
  );
}

import { useRef, useState } from "react";

type ProductImageUploadProps = {
  value: string;
  onChange: (url: string) => void;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function ProductImageUpload({ value, onChange }: ProductImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(file?: File) {
    if (!file) return;
    setError("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Choose a JPG, PNG, or WEBP image.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("Image must be 5 MB or smaller.");
      return;
    }

    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();
    if (!cloudName || !uploadPreset) {
      setError("Cloudinary is not configured. Check the Admin .env.local file.");
      return;
    }

    const body = new FormData();
    body.append("file", file);
    body.append("upload_preset", uploadPreset);
    body.append("folder", "aqua-flow/products");

    setUploading(true);
    try {
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
        { method: "POST", body }
      );
      const result = await response.json();
      if (!response.ok || typeof result.secure_url !== "string") {
        throw new Error(result.error?.message || "Cloudinary upload failed.");
      }
      onChange(result.secure_url);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Image upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-slate-700">Product image</label>
        <span className="text-xs text-slate-500">JPG, PNG or WEBP · Max 5 MB</span>
      </div>
      {value ? (
        <div className="flex items-center gap-4 rounded-xl border border-slate-200 p-3">
          <img src={value} alt="Product preview" className="h-20 w-20 rounded-lg object-cover" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-800">Image uploaded</p>
            <p className="truncate text-xs text-slate-500">{value}</p>
            <button type="button" onClick={() => onChange("")} className="mt-2 text-xs font-medium text-red-600">
              Remove image
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}
          className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 px-4 py-8 text-sm text-slate-600 hover:border-sky-500 hover:bg-sky-50 disabled:opacity-60">
          <span className="font-medium">{uploading ? "Uploading image..." : "Choose product image"}</span>
          <span className="mt-1 text-xs text-slate-400">Upload directly to Cloudinary</span>
        </button>
      )}
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
        onChange={(event) => void handleFile(event.target.files?.[0])} />
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

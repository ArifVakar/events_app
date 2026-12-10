import { ImagePlus } from 'lucide-react';
import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { assetUrl, getErrorMessage, uploadImage } from '../../api/client';
import { cn } from '../../lib/utils';
import { Spinner } from './Feedback';

const MAX_MB = 5;

/** Uploads an image right away and gives the parent the stored URL. */
export default function ImageUpload({ label, value, onChange, aspect = 'wide', hint }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast.error('Please choose an image file.');
    if (file.size > MAX_MB * 1024 * 1024) return toast.error(`Image must be smaller than ${MAX_MB} MB.`);

    setUploading(true);
    try {
      onChange(await uploadImage(file));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Upload failed.'));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      {label && <span className="label">{label}</span>}
      <div
        className={cn(
          'relative overflow-hidden rounded-lg border-2 border-dashed border-gray-300 bg-gray-50',
          aspect === 'square' ? 'h-24 w-24' : 'aspect-[3/1] w-full'
        )}
      >
        {value ? (
          <img src={assetUrl(value)} alt="" className="h-full w-full object-cover" />
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-full w-full flex-col items-center justify-center gap-1 text-xs text-gray-500 hover:bg-gray-100"
          >
            <ImagePlus className="h-5 w-5" />
            Upload
          </button>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <Spinner className="h-6 w-6 text-indigo-600" />
          </div>
        )}
      </div>
      {value && (
        <div className="mt-2 flex gap-2">
          <button type="button" className="btn-secondary btn-sm" onClick={() => inputRef.current?.click()}>
            Change
          </button>
          <button type="button" className="btn-ghost btn-sm text-red-600" onClick={() => onChange('')}>
            Remove
          </button>
        </div>
      )}
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleFile}
      />
    </div>
  );
}

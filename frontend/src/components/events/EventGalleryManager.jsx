import { useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import Button from '../ui/Button';
import Card from '../ui/Card';
import Input from '../ui/Input';
import { useToast } from '../../context/ToastContext';
import { eventService } from '../../services/eventService';
import { parseApiError } from '../../utils/errorUtils';

export default function EventGalleryManager({ eventId, images = [], onUpdated }) {
  const toast = useToast();
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error('Select an image file first.');
      return;
    }
    const formData = new FormData();
    formData.append('image', file);
    formData.append('caption', caption.trim());

    setUploading(true);
    try {
      await eventService.uploadGalleryImage(eventId, formData);
      toast.success('Gallery image added.');
      setFile(null);
      setCaption('');
      onUpdated?.();
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to upload image.').message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (imageId) => {
    try {
      await eventService.deleteGalleryImage(eventId, imageId);
      toast.success('Gallery image removed.');
      onUpdated?.();
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to remove image.').message);
    }
  };

  return (
    <Card>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Event Photo Gallery</h3>
          <p className="text-xs text-slate-500">
            Upload additional promotional images showcased on your event page.
          </p>
        </div>
      </div>

      <form onSubmit={handleUpload} className="grid sm:grid-cols-3 gap-3 items-end mb-6">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">Image File</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-slate-300 file:bg-white file:text-xs file:font-medium hover:file:bg-slate-50"
          />
        </div>
        <Input
          label="Caption (Optional)"
          placeholder="e.g. Keynote Stage"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />
        <Button type="submit" loading={uploading}>
          <ImagePlus className="h-4 w-4" />
          Add Image
        </Button>
      </form>

      {images.length === 0 ? (
        <p className="text-sm text-slate-500 py-4 text-center bg-slate-50 rounded-lg border border-dashed border-slate-200">
          No gallery images uploaded yet.
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {images.map((img) => (
            <div key={img.id} className="group relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
              <img
                src={img.image}
                alt={img.caption || 'Event gallery'}
                className="w-full h-32 object-cover"
              />
              {img.caption && (
                <p className="px-2.5 py-1.5 text-xs text-slate-700 truncate bg-white border-t border-slate-100">
                  {img.caption}
                </p>
              )}
              <button
                type="button"
                onClick={() => handleDelete(img.id)}
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/90 text-rose-600 hover:bg-rose-600 hover:text-white shadow-xs transition-colors"
                aria-label="Delete image"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}


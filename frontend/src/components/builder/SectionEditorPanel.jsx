import { useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Textarea from '../ui/Textarea';
import { builderService } from '../../services/builderService';
import { useToast } from '../../context/ToastContext';
import { parseApiError } from '../../utils/errorUtils';

export default function SectionEditorPanel({ eventId, section, onChange }) {
  const toast = useToast();
  const [uploadingKey, setUploadingKey] = useState(null);

  if (!section) {
    return (
      <div className="p-6 text-center text-sm text-slate-500">
        Select a section from the list to edit its heading and content.
      </div>
    );
  }

  const content = section.content || {};

  const updateTitle = (title) => onChange({ ...section, title });
  const updateContent = (patch) =>
    onChange({ ...section, content: { ...content, ...patch } });

  const updateItem = (idx, patch) => {
    const items = [...(content.items || [])];
    items[idx] = { ...items[idx], ...patch };
    updateContent({ items });
  };

  const addItem = (templateObj) => {
    const items = [...(content.items || []), templateObj];
    updateContent({ items });
  };

  const removeItem = (idx) => {
    const items = (content.items || []).filter((_, i) => i !== idx);
    updateContent({ items });
  };

  const handleImageUpload = async (key, file, onUrl) => {
    if (!file) return;
    setUploadingKey(key);
    try {
      const res = await builderService.uploadImage(eventId, file);
      onUrl(res.url);
      toast.success('Image uploaded.');
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to upload image.').message);
    } finally {
      setUploadingKey(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
            {section.section_type} Section
          </span>
          <h3 className="text-sm font-bold text-slate-900">{section.title}</h3>
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-slate-600">
          <input
            type="checkbox"
            checked={section.is_visible}
            onChange={(e) => onChange({ ...section, is_visible: e.target.checked })}
            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          Visible
        </label>
      </div>

      <Input
        label="Section Heading"
        value={section.title}
        onChange={(e) => updateTitle(e.target.value)}
      />

      {section.section_type === 'hero' && (
        <div className="space-y-3">
          <Input
            label="Hero Headline"
            value={content.headline || ''}
            onChange={(e) => updateContent({ headline: e.target.value })}
          />
          <Textarea
            label="Tagline"
            rows={2}
            value={content.tagline || ''}
            onChange={(e) => updateContent({ tagline: e.target.value })}
          />
          <Input
            label="CTA Button Text"
            value={content.cta_text || ''}
            onChange={(e) => updateContent({ cta_text: e.target.value })}
          />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Banner Image</label>
            {content.banner_image && (
              <img
                src={content.banner_image}
                alt="Hero banner"
                className="w-full h-24 object-cover rounded-lg border border-slate-200 mb-2"
              />
            )}
            <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploadingKey === 'hero' ? 'Uploading...' : 'Upload Custom Banner'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  handleImageUpload('hero', e.target.files?.[0], (url) =>
                    updateContent({ banner_image: url })
                  )
                }
              />
            </label>
          </div>
        </div>
      )}

      {section.section_type === 'about' && (
        <div className="space-y-3">
          <Input
            label="Sub-heading / Highlight Note"
            value={content.highlight_note || ''}
            onChange={(e) => updateContent({ highlight_note: e.target.value })}
          />
          <Textarea
            label="Description"
            rows={5}
            value={content.description || ''}
            onChange={(e) => updateContent({ description: e.target.value })}
          />
        </div>
      )}

      {section.section_type === 'highlights' && (
        <div className="space-y-3">
          {(content.items || []).map((item, idx) => (
            <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-slate-600">Highlight #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  className="text-rose-600 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <Input
                placeholder="Highlight Title"
                value={item.title || ''}
                onChange={(e) => updateItem(idx, { title: e.target.value })}
              />
              <Textarea
                rows={2}
                placeholder="Description"
                value={item.description || ''}
                onChange={(e) => updateItem(idx, { description: e.target.value })}
              />
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => addItem({ title: 'New Highlight', description: '' })}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Highlight
          </Button>
        </div>
      )}

      {section.section_type === 'schedule' && (
        <div className="space-y-3">
          {(content.items || []).map((item, idx) => (
            <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-slate-600">Session #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  className="text-rose-600 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <Input
                placeholder="Time (e.g. 10:00 - 11:00)"
                value={item.time || ''}
                onChange={(e) => updateItem(idx, { time: e.target.value })}
              />
              <Input
                placeholder="Session Title"
                value={item.session_title || ''}
                onChange={(e) => updateItem(idx, { session_title: e.target.value })}
              />
              <Input
                placeholder="Speaker Name"
                value={item.speaker || ''}
                onChange={(e) => updateItem(idx, { speaker: e.target.value })}
              />
              <Textarea
                rows={2}
                placeholder="Session Description"
                value={item.description || ''}
                onChange={(e) => updateItem(idx, { description: e.target.value })}
              />
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              addItem({ time: '10:00 - 11:00', session_title: 'New Session', speaker: '', description: '' })
            }
          >
            <Plus className="h-3.5 w-3.5" />
            Add Session
          </Button>
        </div>
      )}

      {section.section_type === 'speakers' && (
        <div className="space-y-3">
          {(content.items || []).map((sp, idx) => (
            <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-slate-600">Speaker #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  className="text-rose-600 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <Input
                placeholder="Speaker Name"
                value={sp.name || ''}
                onChange={(e) => updateItem(idx, { name: e.target.value })}
              />
              <Input
                placeholder="Designation / Role"
                value={sp.designation || ''}
                onChange={(e) => updateItem(idx, { designation: e.target.value })}
              />
              <Textarea
                rows={2}
                placeholder="Short Biography"
                value={sp.biography || ''}
                onChange={(e) => updateItem(idx, { biography: e.target.value })}
              />
              <div className="flex items-center gap-3">
                {sp.profile_image && (
                  <img
                    src={sp.profile_image}
                    alt={sp.name}
                    className="h-10 w-10 rounded-full object-cover border"
                  />
                )}
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadingKey === `sp-${idx}` ? 'Uploading...' : 'Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleImageUpload(`sp-${idx}`, e.target.files?.[0], (url) =>
                        updateItem(idx, { profile_image: url })
                      )
                    }
                  />
                </label>
              </div>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              addItem({ name: 'Speaker Name', designation: 'Keynote Speaker', biography: '', profile_image: '' })
            }
          >
            <Plus className="h-3.5 w-3.5" />
            Add Speaker
          </Button>
        </div>
      )}

      {section.section_type === 'sponsors' && (
        <div className="space-y-3">
          {(content.items || []).map((sp, idx) => (
            <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-slate-600">Sponsor #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  className="text-rose-600 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <Input
                placeholder="Sponsor Name"
                value={sp.sponsor_name || ''}
                onChange={(e) => updateItem(idx, { sponsor_name: e.target.value })}
              />
              <Input
                placeholder="Website URL (https://...)"
                value={sp.website_url || ''}
                onChange={(e) => updateItem(idx, { website_url: e.target.value })}
              />
              <div className="flex items-center gap-3">
                {sp.logo && <img src={sp.logo} alt={sp.sponsor_name} className="h-8 object-contain" />}
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadingKey === `spon-${idx}` ? 'Uploading...' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleImageUpload(`spon-${idx}`, e.target.files?.[0], (url) =>
                        updateItem(idx, { logo: url })
                      )
                    }
                  />
                </label>
              </div>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => addItem({ sponsor_name: 'Sponsor Name', logo: '', website_url: '' })}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Sponsor
          </Button>
        </div>
      )}

      {section.section_type === 'venue' && (
        <div className="space-y-3">
          <Input
            label="Venue Name"
            value={content.venue_name || ''}
            onChange={(e) => updateContent({ venue_name: e.target.value })}
          />
          <Textarea
            label="Address"
            rows={2}
            value={content.address || ''}
            onChange={(e) => updateContent({ address: e.target.value })}
          />
          <Input
            label="Map URL"
            placeholder="https://maps.google.com/..."
            value={content.map_url || ''}
            onChange={(e) => updateContent({ map_url: e.target.value })}
          />
        </div>
      )}

      {section.section_type === 'faq' && (
        <div className="space-y-3">
          {(content.items || []).map((item, idx) => (
            <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-slate-600">FAQ #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  className="text-rose-600 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <Input
                placeholder="Question"
                value={item.question || ''}
                onChange={(e) => updateItem(idx, { question: e.target.value })}
              />
              <Textarea
                rows={2}
                placeholder="Answer"
                value={item.answer || ''}
                onChange={(e) => updateItem(idx, { answer: e.target.value })}
              />
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => addItem({ question: 'New Question?', answer: '' })}
          >
            <Plus className="h-3.5 w-3.5" />
            Add FAQ
          </Button>
        </div>
      )}

      {section.section_type === 'contact' && (
        <div className="space-y-3">
          <Input
            label="Contact Email"
            value={content.email || ''}
            onChange={(e) => updateContent({ email: e.target.value })}
          />
          <Input
            label="Contact Phone"
            value={content.phone || ''}
            onChange={(e) => updateContent({ phone: e.target.value })}
          />
          <Input
            label="Website URL"
            value={content.website || ''}
            onChange={(e) => updateContent({ website: e.target.value })}
          />
          <Input
            label="Twitter / X URL"
            value={content.twitter || ''}
            onChange={(e) => updateContent({ twitter: e.target.value })}
          />
          <Input
            label="LinkedIn URL"
            value={content.linkedin || ''}
            onChange={(e) => updateContent({ linkedin: e.target.value })}
          />
          <Input
            label="Instagram URL"
            value={content.instagram || ''}
            onChange={(e) => updateContent({ instagram: e.target.value })}
          />
        </div>
      )}
    </div>
  );
}


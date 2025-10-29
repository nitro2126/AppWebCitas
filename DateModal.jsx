import { useState, useEffect } from "react";
import axios from "axios";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { X, Plus, Image as ImageIcon } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function DateModal({ date, onClose, onSave }) {
  const [title, setTitle] = useState("");
  const [dateValue, setDateValue] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (date) {
      setTitle(date.title);
      setDateValue(date.date.split("T")[0]);
      setDescription(date.description || "");
      setTags(date.tags || []);
      setPhotos(date.photos || []);
    }
  }, [date]);

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleAddPhoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("La imagen debe ser menor a 5MB");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotos([...photos, reader.result]);
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = (index) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (date) {
        // Update existing date
        const response = await axios.put(`${API}/dates/${date.id}`, {
          title,
          date: dateValue,
          description,
          tags,
        });

        // Update photos if changed
        if (JSON.stringify(photos) !== JSON.stringify(date.photos)) {
          // Remove old photos and add new ones
          const updatedDate = response.data;
          updatedDate.photos = photos;
          await axios.put(`${API}/dates/${date.id}`, {
            ...response.data,
            photos,
          });

          // Update in backend by deleting all and re-adding
          for (let i = 0; i < (date.photos || []).length; i++) {
            await axios.delete(`${API}/dates/${date.id}/photos/0`);
          }
          for (const photo of photos) {
            await axios.post(`${API}/dates/${date.id}/photos`, null, {
              params: { photo },
            });
          }
        }

        const finalDate = { ...response.data, photos };
        onSave(finalDate);
        toast.success("Cita actualizada");
      } else {
        // Create new date
        const response = await axios.post(`${API}/dates`, {
          title,
          date: dateValue,
          description,
          tags,
        });

        // Add photos
        for (const photo of photos) {
          const formData = new FormData();
          formData.append("photo", photo);
          await axios.post(`${API}/dates/${response.data.id}/photos`, formData);
        }

        const finalDate = { ...response.data, photos };
        onSave(finalDate);
        toast.success("Cita creada");
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || "Error al guardar cita");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="date-modal">
        <DialogHeader>
          <DialogTitle className="text-2xl text-rose-600">
            {date ? "Editar Cita" : "Nueva Cita"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-rose-600 font-medium">
              Título *
            </Label>
            <Input
              id="title"
              data-testid="date-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nuestra primera cita..."
              required
              className="border-rose-200 focus:border-rose-400"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="date" className="text-rose-600 font-medium">
              Fecha *
            </Label>
            <Input
              id="date"
              data-testid="date-date-input"
              type="date"
              value={dateValue}
              onChange={(e) => setDateValue(e.target.value)}
              required
              className="border-rose-200 focus:border-rose-400"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description" className="text-rose-600 font-medium">
              Descripción
            </Label>
            <Textarea
              id="description"
              data-testid="date-description-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Cuéntanos sobre este momento especial..."
              rows={4}
              className="border-rose-200 focus:border-rose-400"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-rose-600 font-medium">Etiquetas</Label>
            <div className="flex space-x-2">
              <Input
                data-testid="date-tag-input"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTag())}
                placeholder="restaurante, viaje, aniversario..."
                className="border-rose-200 focus:border-rose-400"
              />
              <Button
                type="button"
                data-testid="add-tag-button"
                onClick={handleAddTag}
                variant="outline"
                className="border-rose-300 text-rose-600 hover:bg-rose-50"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {tags.map((tag, i) => (
                  <Badge
                    key={i}
                    data-testid={`tag-badge-${i}`}
                    variant="secondary"
                    className="tag-badge bg-rose-100 text-rose-600 pr-1"
                  >
                    {tag}
                    <button
                      type="button"
                      data-testid={`remove-tag-button-${i}`}
                      onClick={() => handleRemoveTag(tag)}
                      className="ml-2 hover:text-rose-800"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-rose-600 font-medium">Fotos</Label>
            <div className="flex items-center space-x-2">
              <Input
                type="file"
                data-testid="date-photo-input"
                accept="image/*"
                onChange={handleAddPhoto}
                className="border-rose-200 focus:border-rose-400"
              />
              <ImageIcon className="w-5 h-5 text-rose-400" />
            </div>
            {photos.length > 0 && (
              <div className="grid grid-cols-3 gap-3 mt-3">
                {photos.map((photo, i) => (
                  <div key={i} data-testid={`photo-preview-${i}`} className="relative group">
                    <img
                      src={photo}
                      alt={`Preview ${i + 1}`}
                      className="w-full aspect-square object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      data-testid={`remove-photo-button-${i}`}
                      onClick={() => handleRemovePhoto(i)}
                      className="absolute top-2 right-2 bg-rose-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button
              type="button"
              data-testid="cancel-date-button"
              onClick={onClose}
              variant="outline"
              className="border-rose-300 text-rose-600 hover:bg-rose-50"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              data-testid="save-date-button"
              disabled={loading}
              className="bg-gradient-to-r from-rose-400 to-pink-500 hover:from-rose-500 hover:to-pink-600 text-white font-medium"
            >
              {loading ? "Guardando..." : date ? "Actualizar" : "Crear"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
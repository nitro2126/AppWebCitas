import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Edit, Trash2, Tag, Image as ImageIcon } from "lucide-react";

export default function TimelineView({ dates, onEdit, onDelete }) {
  if (dates.length === 0) {
    return (
      <div className="text-center py-20 fade-in" data-testid="timeline-empty-state">
        <Calendar className="w-20 h-20 text-rose-300 mx-auto mb-6" />
        <h3 className="text-2xl font-bold text-rose-600 mb-4">
          No hay citas registradas
        </h3>
        <p className="text-rose-400">
          Crea tu primera cita para comenzar a guardar recuerdos
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {dates.map((date, index) => (
        <Card
          key={date.id}
          data-testid={`date-card-${index}`}
          className="date-card glass border-rose-100 overflow-hidden"
        >
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between space-y-4 lg:space-y-0">
              {/* Left side - Content */}
              <div className="flex-1 space-y-4">
                <div>
                  <div className="flex items-center space-x-3 mb-2">
                    <Calendar className="w-5 h-5 text-rose-400" />
                    <span className="text-rose-500 font-medium">
                      {format(new Date(date.date), "d 'de' MMMM, yyyy", {
                        locale: es,
                      })}
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-rose-600 mb-2">
                    {date.title}
                  </h3>
                  {date.description && (
                    <p className="text-rose-500 leading-relaxed">
                      {date.description}
                    </p>
                  )}
                </div>

                {/* Tags */}
                {date.tags && date.tags.length > 0 && (
                  <div className="flex items-center flex-wrap gap-2">
                    <Tag className="w-4 h-4 text-rose-400" />
                    {date.tags.map((tag, i) => (
                      <Badge
                        key={i}
                        data-testid={`date-tag-${index}-${i}`}
                        variant="secondary"
                        className="tag-badge bg-rose-100 text-rose-600 hover:bg-rose-200"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Photos */}
                {date.photos && date.photos.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2 text-rose-500">
                      <ImageIcon className="w-4 h-4" />
                      <span className="text-sm font-medium">
                        {date.photos.length}{" "}
                        {date.photos.length === 1 ? "foto" : "fotos"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                      {date.photos.map((photo, i) => (
                        <div
                          key={i}
                          data-testid={`date-photo-${index}-${i}`}
                          className="aspect-square rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-shadow"
                        >
                          <img
                            src={photo}
                            alt={`Foto ${i + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right side - Actions */}
              <div className="flex lg:flex-col space-x-2 lg:space-x-0 lg:space-y-2">
                <Button
                  data-testid={`edit-date-button-${index}`}
                  onClick={() => onEdit(date)}
                  variant="outline"
                  size="sm"
                  className="border-rose-300 text-rose-600 hover:bg-rose-50"
                >
                  <Edit className="w-4 h-4 lg:mr-2" />
                  <span className="hidden lg:inline">Editar</span>
                </Button>
                <Button
                  data-testid={`delete-date-button-${index}`}
                  onClick={() => onDelete(date.id)}
                  variant="outline"
                  size="sm"
                  className="border-rose-300 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4 lg:mr-2" />
                  <span className="hidden lg:inline">Eliminar</span>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Calendar as CalendarIcon, Edit, Trash2, Tag, Image as ImageIcon } from "lucide-react";

export default function CalendarView({ dates, onEdit, onDelete }) {
  const [selectedDay, setSelectedDay] = useState(new Date());

  // Get dates that have events
  const datesWithEvents = dates.map((d) => new Date(d.date));

  // Get events for selected day
  const selectedDayStr = format(selectedDay, "yyyy-MM-dd");
  const eventsForDay = dates.filter((d) => {
    const dateStr = d.date.split("T")[0];
    return dateStr === selectedDayStr;
  });

  return (
    <div className="grid lg:grid-cols-2 gap-6 fade-in">
      {/* Calendar */}
      <Card className="glass border-rose-100">
        <CardContent className="p-6">
          <Calendar
            mode="single"
            selected={selectedDay}
            onSelect={setSelectedDay}
            locale={es}
            modifiers={{
              hasEvent: datesWithEvents,
            }}
            modifiersStyles={{
              hasEvent: {
                fontWeight: "bold",
                backgroundColor: "rgba(251, 113, 133, 0.2)",
                color: "rgb(225, 29, 72)",
              },
            }}
            className="rounded-lg"
          />
          <div className="mt-4 text-sm text-rose-500">
            <span className="font-medium">Día seleccionado:</span>{" "}
            {format(selectedDay, "d 'de' MMMM, yyyy", { locale: es })}
          </div>
        </CardContent>
      </Card>

      {/* Events for selected day */}
      <div className="space-y-4">
        <h3 className="text-xl font-bold text-rose-600">
          Citas del día
        </h3>
        {eventsForDay.length === 0 ? (
          <Card className="glass border-rose-100">
            <CardContent className="p-8 text-center">
              <CalendarIcon className="w-12 h-12 text-rose-300 mx-auto mb-4" />
              <p className="text-rose-400">
                No hay citas para este día
              </p>
            </CardContent>
          </Card>
        ) : (
          eventsForDay.map((date, index) => (
            <Card
              key={date.id}
              data-testid={`calendar-date-card-${index}`}
              className="date-card glass border-rose-100"
            >
              <CardContent className="p-6 space-y-4">
                <div>
                  <h4 className="text-xl font-bold text-rose-600 mb-2">
                    {date.title}
                  </h4>
                  {date.description && (
                    <p className="text-rose-500 text-sm">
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
                        variant="secondary"
                        className="tag-badge bg-rose-100 text-rose-600 hover:bg-rose-200"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Photos preview */}
                {date.photos && date.photos.length > 0 && (
                  <div className="flex items-center space-x-2 text-rose-500">
                    <ImageIcon className="w-4 h-4" />
                    <span className="text-sm font-medium">
                      {date.photos.length}{" "}
                      {date.photos.length === 1 ? "foto" : "fotos"}
                    </span>
                  </div>
                )}

                {/* Actions */}
                <div className="flex space-x-2 pt-2">
                  <Button
                    data-testid={`calendar-edit-date-button-${index}`}
                    onClick={() => onEdit(date)}
                    variant="outline"
                    size="sm"
                    className="border-rose-300 text-rose-600 hover:bg-rose-50"
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Editar
                  </Button>
                  <Button
                    data-testid={`calendar-delete-date-button-${index}`}
                    onClick={() => onDelete(date.id)}
                    variant="outline"
                    size="sm"
                    className="border-rose-300 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Eliminar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
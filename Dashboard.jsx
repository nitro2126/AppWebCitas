import { useState, useEffect } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Heart, Calendar, List, Plus, LogOut, Users } from "lucide-react";
import CalendarView from "@/components/CalendarView";
import TimelineView from "@/components/TimelineView";
import DateModal from "@/components/DateModal";
import ConnectModal from "@/components/ConnectModal";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Dashboard({ setIsAuthenticated }) {
  const [user, setUser] = useState(null);
  const [partner, setPartner] = useState(null);
  const [dates, setDates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDateModal, setShowDateModal] = useState(false);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [view, setView] = useState("timeline");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [userRes, partnerRes] = await Promise.all([
        axios.get(`${API}/users/me`),
        axios.get(`${API}/users/partner`),
      ]);

      setUser(userRes.data);
      setPartner(partnerRes.data);

      if (partnerRes.data) {
        const datesRes = await axios.get(`${API}/dates`);
        setDates(datesRes.data);
      }
    } catch (error) {
      toast.error("Error al cargar datos");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setIsAuthenticated(false);
    toast.success("Sesión cerrada");
  };

  const handleCreateDate = () => {
    if (!partner) {
      toast.error("Primero debes conectarte con tu pareja");
      return;
    }
    setSelectedDate(null);
    setShowDateModal(true);
  };

  const handleEditDate = (date) => {
    setSelectedDate(date);
    setShowDateModal(true);
  };

  const handleDeleteDate = async (dateId) => {
    if (!window.confirm("¿Estás seguro de eliminar esta cita?")) return;

    try {
      await axios.delete(`${API}/dates/${dateId}`);
      setDates(dates.filter((d) => d.id !== dateId));
      toast.success("Cita eliminada");
    } catch (error) {
      toast.error("Error al eliminar cita");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-rose-50 via-pink-50 to-rose-100">
        <div className="text-rose-600 text-xl">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-pink-50 to-rose-100">
      {/* Header */}
      <header className="glass border-b border-rose-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Heart className="w-8 h-8 text-rose-500" fill="currentColor" />
              <h1 className="text-2xl sm:text-3xl font-bold text-rose-600">
                Nuestros Momentos
              </h1>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4">
              {!partner && (
                <Button
                  data-testid="connect-partner-button"
                  onClick={() => setShowConnectModal(true)}
                  variant="outline"
                  className="border-rose-300 text-rose-600 hover:bg-rose-50"
                >
                  <Users className="w-4 h-4 sm:mr-2" />
                  <span className="hidden sm:inline">Conectar</span>
                </Button>
              )}
              <Button
                data-testid="logout-button"
                onClick={handleLogout}
                variant="outline"
                className="border-rose-300 text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Salir</span>
              </Button>
            </div>
          </div>
          {partner && (
            <div className="mt-3 text-rose-500 text-sm sm:text-base" data-testid="partner-info">
              Conectado con: <span className="font-semibold">{partner.name}</span>
            </div>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!partner ? (
          <div className="text-center py-20 fade-in">
            <Users className="w-20 h-20 text-rose-300 mx-auto mb-6" />
            <h2 className="text-3xl font-bold text-rose-600 mb-4">
              Conecta con tu Pareja
            </h2>
            <p className="text-rose-400 mb-8 max-w-md mx-auto">
              Para comenzar a crear recuerdos juntos, primero conecta con tu pareja
            </p>
            <Button
              data-testid="connect-partner-main-button"
              onClick={() => setShowConnectModal(true)}
              className="bg-gradient-to-r from-rose-400 to-pink-500 hover:from-rose-500 hover:to-pink-600 text-white font-medium py-6 px-8 rounded-full shadow-lg hover:shadow-xl"
            >
              <Users className="w-5 h-5 mr-2" />
              Conectar con Pareja
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Action bar */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-rose-600">
                  Nuestras Citas
                </h2>
                <p className="text-rose-400 text-sm sm:text-base mt-1">
                  {dates.length} {dates.length === 1 ? "momento" : "momentos"} especiales
                </p>
              </div>
              <Button
                data-testid="create-date-button"
                onClick={handleCreateDate}
                className="bg-gradient-to-r from-rose-400 to-pink-500 hover:from-rose-500 hover:to-pink-600 text-white font-medium py-6 px-6 rounded-full shadow-lg hover:shadow-xl"
              >
                <Plus className="w-5 h-5 mr-2" />
                Nueva Cita
              </Button>
            </div>

            {/* View selector */}
            <Tabs value={view} onValueChange={setView} className="w-full">
              <TabsList className="glass border border-rose-100">
                <TabsTrigger
                  value="timeline"
                  data-testid="view-timeline-button"
                  className="data-[state=active]:bg-rose-100 data-[state=active]:text-rose-600"
                >
                  <List className="w-4 h-4 mr-2" />
                  Línea de Tiempo
                </TabsTrigger>
                <TabsTrigger
                  value="calendar"
                  data-testid="view-calendar-button"
                  className="data-[state=active]:bg-rose-100 data-[state=active]:text-rose-600"
                >
                  <Calendar className="w-4 h-4 mr-2" />
                  Calendario
                </TabsTrigger>
              </TabsList>

              <TabsContent value="timeline" className="mt-6">
                <TimelineView
                  dates={dates}
                  onEdit={handleEditDate}
                  onDelete={handleDeleteDate}
                />
              </TabsContent>

              <TabsContent value="calendar" className="mt-6">
                <CalendarView
                  dates={dates}
                  onEdit={handleEditDate}
                  onDelete={handleDeleteDate}
                />
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>

      {/* Modals */}
      {showDateModal && (
        <DateModal
          date={selectedDate}
          onClose={() => setShowDateModal(false)}
          onSave={(newDate) => {
            if (selectedDate) {
              setDates(dates.map((d) => (d.id === newDate.id ? newDate : d)));
            } else {
              setDates([newDate, ...dates]);
            }
            setShowDateModal(false);
          }}
        />
      )}

      {showConnectModal && (
        <ConnectModal
          onClose={() => setShowConnectModal(false)}
          onConnect={(partnerData) => {
            setPartner(partnerData);
            setShowConnectModal(false);
            loadData();
          }}
        />
      )}
    </div>
  );
}
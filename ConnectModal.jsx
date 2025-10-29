import { useState } from "react";
import axios from "axios";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Users } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function ConnectModal({ onClose, onConnect }) {
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/users/connect`, {
        partner_username: username,
      });

      toast.success(response.data.message);

      // Fetch partner data
      const partnerRes = await axios.get(`${API}/users/partner`);
      onConnect(partnerRes.data);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Error al conectar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent data-testid="connect-modal">
        <DialogHeader>
          <DialogTitle className="text-2xl text-rose-600 flex items-center">
            <Users className="w-6 h-6 mr-2" />
            Conectar con tu Pareja
          </DialogTitle>
          <DialogDescription className="text-rose-400">
            Ingresa el nombre de usuario de tu pareja para comenzar a compartir recuerdos
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="space-y-2">
            <Label htmlFor="partner-username" className="text-rose-600 font-medium">
              Usuario de tu pareja
            </Label>
            <Input
              id="partner-username"
              data-testid="partner-username-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="usuario123"
              required
              className="border-rose-200 focus:border-rose-400"
            />
          </div>

          <div className="flex justify-end space-x-3">
            <Button
              type="button"
              data-testid="cancel-connect-button"
              onClick={onClose}
              variant="outline"
              className="border-rose-300 text-rose-600 hover:bg-rose-50"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              data-testid="submit-connect-button"
              disabled={loading}
              className="bg-gradient-to-r from-rose-400 to-pink-500 hover:from-rose-500 hover:to-pink-600 text-white font-medium"
            >
              {loading ? "Conectando..." : "Conectar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
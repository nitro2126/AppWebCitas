import { useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Heart } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function AuthPage({ setIsAuthenticated }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = isLogin ? "/auth/login" : "/auth/register";
      const payload = isLogin
        ? { username, password }
        : { username, password, name };

      const response = await axios.post(`${API}${endpoint}`, payload);
      localStorage.setItem("token", response.data.access_token);
      setIsAuthenticated(true);
      toast.success(isLogin ? "¡Bienvenido de nuevo!" : "¡Cuenta creada con éxito!");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Error al autenticar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-rose-50 via-pink-50 to-rose-100 p-4">
      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 items-center">
        {/* Left side - Hero */}
        <div className="hidden lg:flex flex-col items-center justify-center space-y-6 fade-in">
          <div className="relative">
            <Heart className="w-32 h-32 text-rose-400 heart-beat" fill="currentColor" />
          </div>
          <h1 className="text-5xl lg:text-6xl font-bold text-rose-600 text-center">
            Nuestros Momentos
          </h1>
          <p className="text-lg text-rose-500 text-center max-w-md">
            Guarda cada recuerdo especial con tu pareja en un solo lugar
          </p>
        </div>

        {/* Right side - Auth form */}
        <div className="slide-in-right">
          <Card className="glass border-rose-100 shadow-2xl">
            <CardHeader className="space-y-1">
              <CardTitle className="text-3xl text-rose-600">
                {isLogin ? "Iniciar Sesión" : "Crear Cuenta"}
              </CardTitle>
              <CardDescription className="text-rose-400">
                {isLogin
                  ? "Ingresa tus credenciales para continuar"
                  : "Crea tu cuenta para comenzar"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {!isLogin && (
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-rose-600 font-medium">
                      Nombre
                    </Label>
                    <Input
                      id="name"
                      data-testid="auth-name-input"
                      type="text"
                      placeholder="Tu nombre"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required={!isLogin}
                      className="border-rose-200 focus:border-rose-400"
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="username" className="text-rose-600 font-medium">
                    Usuario
                  </Label>
                  <Input
                    id="username"
                    data-testid="auth-username-input"
                    type="text"
                    placeholder="usuario123"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="border-rose-200 focus:border-rose-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-rose-600 font-medium">
                    Contraseña
                  </Label>
                  <Input
                    id="password"
                    data-testid="auth-password-input"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="border-rose-200 focus:border-rose-400"
                  />
                </div>
                <Button
                  type="submit"
                  data-testid="auth-submit-button"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-rose-400 to-pink-500 hover:from-rose-500 hover:to-pink-600 text-white font-medium py-6 rounded-full shadow-lg hover:shadow-xl"
                >
                  {loading
                    ? "Cargando..."
                    : isLogin
                    ? "Iniciar Sesión"
                    : "Crear Cuenta"}
                </Button>
              </form>

              <div className="mt-6 text-center">
                <button
                  data-testid="auth-toggle-button"
                  type="button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-rose-500 hover:text-rose-600 font-medium"
                >
                  {isLogin
                    ? "¿No tienes cuenta? Regístrate"
                    : "¿Ya tienes cuenta? Inicia sesión"}
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
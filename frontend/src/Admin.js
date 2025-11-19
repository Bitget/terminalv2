import { useState, useEffect } from "react";
import axios from "axios";
import { Coffee, Lock, Save, ArrowLeft, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function Admin() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  
  const [availableContracts, setAvailableContracts] = useState([]);
  const [currentReference, setCurrentReference] = useState("");
  const [selectedContract, setSelectedContract] = useState("");

  // Verificar se já está autenticado (sessão)
  useEffect(() => {
    const auth = sessionStorage.getItem('admin_auth');
    if (auth === 'true') {
      setIsAuthenticated(true);
      loadAdminData();
    }
  }, []);

  const loadAdminData = async () => {
    try {
      // Buscar contrato atual
      const refResponse = await axios.get(`${API}/admin/reference`);
      setCurrentReference(refResponse.data.symbol);
      setSelectedContract(refResponse.data.symbol);
      
      // Buscar contratos disponíveis
      const contractsResponse = await axios.get(`${API}/admin/available-contracts`);
      setAvailableContracts(contractsResponse.data.contracts || []);
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    
    try {
      const response = await axios.post(`${API}/admin/login`, { password });
      if (response.data.success) {
        setIsAuthenticated(true);
        sessionStorage.setItem('admin_auth', 'true');
        await loadAdminData();
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Senha incorreta");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateReference = async () => {
    setLoading(true);
    setError("");
    setSuccess("");
    
    try {
      const response = await axios.post(`${API}/admin/reference`, {
        password,
        symbol: selectedContract
      });
      
      if (response.data.success) {
        setSuccess(`Contrato de referência atualizado para ${selectedContract}!`);
        setCurrentReference(selectedContract);
        setTimeout(() => setSuccess(""), 5000);
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Erro ao atualizar");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem('admin_auth');
    setPassword("");
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <Card className="bg-zinc-950 border-emerald-900/30 max-w-md w-full">
          <CardHeader>
            <CardTitle className="text-2xl text-emerald-400 flex items-center gap-2">
              <Lock className="w-6 h-6" />
              ADMIN - Terminal Trader
            </CardTitle>
            <CardDescription className="text-gray-400">
              Acesso restrito ao painel administrativo
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Senha de Administrador</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 text-white px-4 py-2 rounded focus:outline-none focus:border-emerald-500"
                  placeholder="Digite a senha"
                  required
                  data-testid="admin-password-input"
                />
              </div>
              
              {error && (
                <div className="text-red-500 text-sm bg-red-500/10 border border-red-500 rounded p-3">
                  {error}
                </div>
              )}
              
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-bold py-3 px-4 rounded transition-colors disabled:opacity-50"
                data-testid="admin-login-button"
              >
                {loading ? 'VERIFICANDO...' : 'ENTRAR'}
              </button>
              
              <a
                href={process.env.PUBLIC_URL || "/"}
                className="block text-center text-emerald-400 hover:text-emerald-300 text-sm"
              >
                ← Voltar ao Terminal
              </a>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Coffee className="w-8 h-8 text-emerald-400" />
            <h1 className="text-3xl font-bold text-emerald-400">PAINEL ADMIN</h1>
          </div>
          <div className="flex gap-2">
            <a
              href={process.env.PUBLIC_URL || "/"}
              className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white px-4 py-2 rounded transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Terminal
            </a>
            <button
              onClick={handleLogout}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded transition-colors"
            >
              Sair
            </button>
          </div>
        </div>

        {/* Contrato de Referência Atual */}
        <Card className="bg-zinc-950 border-emerald-900/30 mb-6">
          <CardHeader>
            <CardTitle className="text-emerald-400">CONTRATO DE REFERÊNCIA ATUAL</CardTitle>
            <CardDescription className="text-gray-400">
              Este contrato aparece em destaque no terminal para os comerciantes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Badge variant="default" className="text-2xl py-2 px-4 font-bold">
                {currentReference}
              </Badge>
              <span className="text-gray-400">
                {availableContracts.find(c => c.symbol === currentReference)?.price?.toFixed(2)} USD/LB
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Atualizar Contrato de Referência */}
        <Card className="bg-zinc-950 border-emerald-900/30">
          <CardHeader>
            <CardTitle className="text-emerald-400">ALTERAR CONTRATO DE REFERÊNCIA</CardTitle>
            <CardDescription className="text-gray-400">
              Selecione o novo contrato que deseja destacar
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {success && (
              <div className="bg-emerald-500/10 border border-emerald-500 text-emerald-400 rounded p-3 flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                {success}
              </div>
            )}
            
            {error && (
              <div className="bg-red-500/10 border border-red-500 text-red-400 rounded p-3">
                {error}
              </div>
            )}

            <div>
              <label className="text-sm text-gray-400 mb-2 block">Selecionar Contrato</label>
              <select
                value={selectedContract}
                onChange={(e) => setSelectedContract(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 text-white px-4 py-3 rounded focus:outline-none focus:border-emerald-500 text-lg font-mono"
                data-testid="contract-select"
              >
                {availableContracts.map((contract) => (
                  <option key={contract.symbol} value={contract.symbol}>
                    {contract.symbol} - {contract.price?.toFixed(2)} USD/LB
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm text-gray-400 mb-2 block">Confirme sua Senha</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 text-white px-4 py-3 rounded focus:outline-none focus:border-emerald-500"
                placeholder="Digite sua senha"
                data-testid="confirm-password-input"
              />
            </div>

            <button
              onClick={handleUpdateReference}
              disabled={loading || !password || selectedContract === currentReference}
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-bold py-3 px-4 rounded transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              data-testid="update-reference-button"
            >
              <Save className="w-5 h-5" />
              {loading ? 'SALVANDO...' : 'ATUALIZAR CONTRATO DE REFERÊNCIA'}
            </button>
          </CardContent>
        </Card>

        {/* Lista de Todos os Contratos */}
        <Card className="bg-zinc-950 border-emerald-900/30 mt-6">
          <CardHeader>
            <CardTitle className="text-emerald-400">TODOS OS CONTRATOS DISPONÍVEIS</CardTitle>
            <CardDescription className="text-gray-400">
              {availableContracts.length} contratos ativos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {availableContracts.map((contract) => (
                <div
                  key={contract.symbol}
                  className={`p-3 rounded border ${
                    contract.symbol === currentReference
                      ? 'bg-emerald-500/10 border-emerald-500'
                      : 'bg-zinc-900 border-zinc-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-white">{contract.symbol}</span>
                    {contract.symbol === currentReference && (
                      <Badge variant="default" className="text-xs">ATUAL</Badge>
                    )}
                  </div>
                  <div className="text-sm text-gray-400 mt-1">
                    {contract.price?.toFixed(2)} USD/LB
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default Admin;

import { useState, useEffect } from "react";
import "@/App.css";
import axios from "axios";
import { ArrowUp, ArrowDown, Minus, TrendingUp, DollarSign, Coffee, Newspaper, Brain, Share2, HelpCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [allSymbols, setAllSymbols] = useState({});
  const [dolData, setDolData] = useState(null);
  const [cofyData, setCofyData] = useState(null);
  const [news, setNews] = useState([]);
  const [projection, setProjection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [showHelp, setShowHelp] = useState(false);

  // Função para compartilhar notícia
  const shareNews = (article) => {
    const text = `${article.title}\n\n${article.summary}\n\nVia Terminal Trader - Café NY`;
    const url = window.location.href;
    
    if (navigator.share) {
      navigator.share({
        title: article.title,
        text: text,
        url: url
      }).catch(() => {});
    } else {
      // Fallback: copiar para clipboard
      navigator.clipboard.writeText(text + '\n' + url);
      alert('Notícia copiada para a área de transferência!');
    }
  };

  // Função para compartilhar projeção IA
  const shareProjection = () => {
    if (!projection) return;
    
    const text = `📊 PROJEÇÃO IA - Terminal Trader\n\n` +
                 `Perspectiva: ${projection.outlook}\n` +
                 `Tendência: ${projection.tendency}\n\n` +
                 `Análise: ${projection.analysis}\n\n` +
                 `Fatores Chave:\n${projection.key_factors?.map((f, i) => `${i+1}. ${f}`).join('\n')}\n\n` +
                 `Via Terminal Trader - Café NY`;
    const url = window.location.href;
    
    if (navigator.share) {
      navigator.share({
        title: 'Projeção IA - Terminal Trader',
        text: text,
        url: url
      }).catch(() => {});
    } else {
      // Fallback: copiar para clipboard
      navigator.clipboard.writeText(text + '\n' + url);
      alert('Projeção copiada para a área de transferência!');
    }
  };

  // Buscar dados de cotação
  const fetchCoffeeData = async () => {
    try {
      const response = await axios.get(`${API}/coffee/all`);
      setAllSymbols(response.data.symbols || {});
      setDolData(response.data.dol || null);
      setCofyData(response.data.cofy || null);
      setReferenceSymbol(response.data.reference_symbol || "KCH6");
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    }
  };

  // Buscar notícias
  const fetchNews = async () => {
    try {
      const response = await axios.get(`${API}/news/coffee`);
      setNews(response.data.news || []);
    } catch (error) {
      console.error('Erro ao buscar notícias:', error);
    }
  };

  // Buscar projeção com IA
  const fetchProjection = async () => {
    try {
      const newsResponse = await axios.get(`${API}/news/coffee`);
      const projectionResponse = await axios.post(`${API}/analysis/projection`, newsResponse.data);
      setProjection(projectionResponse.data);
    } catch (error) {
      console.error('Erro ao buscar projeção:', error);
    }
  };

  // Inicialização
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchCoffeeData(), fetchNews(), fetchProjection()]);
      setLoading(false);
    };
    init();
  }, []);

  // Atualizar dados a cada 1 segundo
  useEffect(() => {
    const interval = setInterval(() => {
      fetchCoffeeData();
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);

  // Atualizar notícias e projeção a cada 30 segundos
  useEffect(() => {
    const interval = setInterval(() => {
      fetchNews();
      fetchProjection();
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const TrendIcon = ({ trend }) => {
    if (trend === 'up') return <ArrowUp className="w-4 h-4" data-testid="trend-up-icon" />;
    if (trend === 'down') return <ArrowDown className="w-4 h-4" data-testid="trend-down-icon" />;
    return <Minus className="w-4 h-4" data-testid="trend-neutral-icon" />;
  };

  const getTrendColor = (changePct) => {
    if (changePct > 0) return 'text-emerald-400';
    if (changePct < 0) return 'text-red-500';
    return 'text-gray-400';
  };

  // Extrair valores do dólar e cofy
  const dolPrice = dolData?.open || dolData?.price || 0;
  const dolHigh = dolData?.high || dolPrice;
  const dolLow = dolData?.low || dolPrice;
  
  const cofyPrice = cofyData?.cofy_brl || 0;
  
  // Extrair símbolo de referência da API
  const [referenceSymbol, setReferenceSymbol] = useState("KCH6");
  
  // Filtrar símbolos ativos (com dados válidos)
  const activeSymbols = Object.entries(allSymbols).filter(([key, data]) => {
    return data.open !== null || data.price !== null;
  });
  
  // Encontrar contrato de referência baseado no símbolo configurado
  const referenceContract = activeSymbols.find(([symbol]) => symbol === referenceSymbol) || activeSymbols[0] || null;
  
  // Outros contratos (excluindo o de referência)
  const otherContracts = activeSymbols.filter(([symbol]) => symbol !== referenceSymbol);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center" data-testid="loading-screen">
        <div className="text-emerald-400 text-2xl font-mono animate-pulse">CARREGANDO TERMINAL TRADER...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-4" data-testid="main-app">
      {/* Header */}
      <header className="mb-6 border-b border-emerald-900/30 pb-4" data-testid="app-header">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Coffee className="w-8 h-8 text-emerald-400" />
            <h1 className="text-3xl font-bold text-emerald-400 font-mono" style={{fontFamily: 'Space Mono, monospace'}}>
              TERMINAL TRADER - CAFÉ NY
            </h1>
          </div>
          <div className="text-right" data-testid="last-update-info">
            <div className="text-xs text-gray-500 font-mono">ÚLTIMA ATUALIZAÇÃO</div>
            <div className="text-sm text-emerald-400 font-mono">{lastUpdate.toLocaleTimeString('pt-BR')}</div>
          </div>
        </div>
      </header>

      {/* Cards em Destaque no Topo - Referência, Dólar e COFY */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-emerald-400 mb-4 flex items-center gap-2">
          <Coffee className="w-6 h-6" />
          COTAÇÕES EM DESTAQUE
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {/* Contrato de Referência */}
          {referenceContract && (
            <Card 
              className={`${
                referenceContract[1].changePct >= 0 
                  ? 'card-3d-reference-positive card-shine-positive' 
                  : 'card-3d-reference-negative card-shine-negative'
              }`}
              data-testid="reference-contract"
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl flex items-center gap-2 text-emerald-400">
                      <Coffee className="w-6 h-6 animate-pulse" />
                      {referenceContract[0]}
                    </CardTitle>
                    <CardDescription 
                      className="text-xs font-bold tracking-wider"
                      style={{
                        color: referenceContract[1].changePct >= 0 ? '#10b981' : '#ef4444',
                        textShadow: referenceContract[1].changePct >= 0 
                          ? '0 0 10px rgba(16, 185, 129, 0.8)' 
                          : '0 0 10px rgba(239, 68, 68, 0.8)'
                      }}
                    >
                      ⭐ CONTRATO DE REFERÊNCIA ⭐
                    </CardDescription>
                  </div>
                  <Badge 
                    variant={referenceContract[1].changePct >= 0 ? 'default' : 'destructive'} 
                    className="text-sm font-bold animate-pulse"
                    style={{
                      boxShadow: referenceContract[1].changePct >= 0 
                        ? '0 0 20px rgba(16, 185, 129, 0.6)' 
                        : '0 0 20px rgba(239, 68, 68, 0.6)'
                    }}
                  >
                    {referenceContract[1].changePct >= 0 ? '↑' : '↓'} {Math.abs(referenceContract[1].changePct).toFixed(2)}%
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-3">
                  <div className={`text-5xl font-bold font-mono ${referenceContract[1].changePct >= 0 ? 'text-emerald-400' : 'text-red-500'}`}>
                    {(referenceContract[1].price || referenceContract[1].open || 0).toFixed(2)}
                  </div>
                  <div className="text-sm text-gray-400 mt-1">USD/LB</div>
                  {referenceContract[1].changeAbs !== 0 && (
                    <div className={`text-lg font-mono mt-2 ${referenceContract[1].changePct >= 0 ? 'text-emerald-400' : 'text-red-500'}`}>
                      {referenceContract[1].changeAbs >= 0 ? '+' : ''}{referenceContract[1].changeAbs.toFixed(2)} pontos
                    </div>
                  )}
                </div>
                
                <div className="grid grid-cols-3 gap-2 text-xs border-t border-emerald-800 pt-3">
                  <div>
                    <div className="text-gray-400">Abertura</div>
                    <div className="text-white font-mono font-bold">{(referenceContract[1].open || 0).toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-gray-400">Máxima</div>
                    <div className="text-white font-mono font-bold">{(referenceContract[1].high || 0).toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-gray-400">Mínima</div>
                    <div className="text-white font-mono font-bold">{(referenceContract[1].low || 0).toFixed(2)}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Dólar */}
          <Card className="card-3d-neutral" data-testid="dollar-card-top">
            <CardHeader className="pb-2">
              <CardTitle className="text-xl flex items-center gap-2 text-emerald-400">
                <DollarSign className="w-6 h-6" />
                DÓLAR
              </CardTitle>
              <CardDescription className="text-xs text-gray-400">BRL/USD</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-3">
                <div className="text-5xl font-bold font-mono text-white">
                  {dolPrice.toFixed(4)}
                </div>
                <div className="text-sm text-gray-400 mt-1">Reais por Dólar</div>
              </div>
              
              <div className="grid grid-cols-3 gap-2 text-xs border-t border-zinc-800 pt-3">
                <div>
                  <div className="text-gray-400">Abertura</div>
                  <div className="text-white font-mono">{dolPrice.toFixed(4)}</div>
                </div>
                <div>
                  <div className="text-gray-400">Máxima</div>
                  <div className="text-white font-mono">{dolHigh.toFixed(4)}</div>
                </div>
                <div>
                  <div className="text-gray-400">Mínima</div>
                  <div className="text-white font-mono">{dolLow.toFixed(4)}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Token COFY */}
          <Card className="card-3d-cofy" data-testid="cofy-token-card-top">
            <CardHeader className="pb-2">
              <CardTitle className="text-xl flex items-center gap-2" style={{ color: '#fbbf24' }}>
                <TrendingUp className="w-6 h-6 animate-pulse" />
                TOKEN COFY
              </CardTitle>
              <CardDescription 
                className="text-xs font-bold tracking-wider"
                style={{
                  color: '#f59e0b',
                  textShadow: '0 0 10px rgba(251, 191, 36, 0.8)'
                }}
              >
                💰 CAFÉ DIGITAL TOKENIZADO 💰
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-3">
                <div 
                  className="text-5xl font-bold font-mono"
                  style={{
                    color: '#fbbf24',
                    textShadow: '0 0 20px rgba(251, 191, 36, 0.6), 0 0 40px rgba(251, 191, 36, 0.3)'
                  }}
                >
                  R$ {cofyPrice.toFixed(2)}
                </div>
                <div className="text-sm text-amber-200 mt-1">BRL por libra</div>
              </div>
              
              <div className="border-t border-amber-700/50 pt-3 mb-3">
                <div className="text-xs text-amber-200/70 mb-1">SACA (60kg = 132.28 lb)</div>
                <div 
                  className="text-2xl font-bold font-mono"
                  style={{
                    color: '#10b981',
                    textShadow: '0 0 15px rgba(16, 185, 129, 0.5)'
                  }}
                >
                  R$ {(cofyPrice * 132.2772).toFixed(2)}
                </div>
              </div>
              
              <button 
                onClick={() => window.open('https://cofy.app', '_blank')}
                className="w-full font-bold py-3 px-4 rounded transition-all flex items-center justify-center gap-2 text-sm"
                style={{
                  background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
                  color: '#000',
                  boxShadow: '0 4px 15px rgba(251, 191, 36, 0.4), 0 0 20px rgba(251, 191, 36, 0.2)',
                  transform: 'translateY(0)',
                }}
                onMouseEnter={(e) => {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 6px 20px rgba(251, 191, 36, 0.6), 0 0 30px rgba(251, 191, 36, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 4px 15px rgba(251, 191, 36, 0.4), 0 0 20px rgba(251, 191, 36, 0.2)';
                }}
                data-testid="buy-cofy-button"
              >
                <TrendingUp className="w-5 h-5" />
                COMPRAR TOKEN
              </button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Todos os Contratos Futuros */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-emerald-400 mb-4 flex items-center gap-2">
          <Coffee className="w-6 h-6" />
          TODOS OS CONTRATOS FUTUROS
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-6">
          {otherContracts.map(([symbol, data]) => {
            const price = data.price || data.open || 0;
            const open = data.open || 0;
            const changeAbs = data.changeAbs || 0;
            const changePct = data.changePct || 0;
            
            return (
              <Card 
                key={symbol} 
                className={`${
                  changePct > 0 
                    ? 'card-3d-positive' 
                    : changePct < 0 
                      ? 'card-3d-negative' 
                      : 'card-3d-neutral'
                }`}
                data-testid={`symbol-${symbol}`}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center justify-between text-emerald-400">
                    <span>{symbol}</span>
                    <Badge variant={changePct >= 0 ? 'default' : 'destructive'} className="text-xs">
                      {changePct >= 0 ? '↑' : '↓'} {Math.abs(changePct).toFixed(2)}%
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="mb-3">
                    <div className={`text-3xl font-bold font-mono ${changePct >= 0 ? 'text-emerald-400' : 'text-red-500'}`}>
                      {price.toFixed(2)}
                    </div>
                    <div className="text-xs text-gray-500">USD/LB</div>
                    {changeAbs !== 0 && (
                      <div className={`text-sm font-mono mt-1 ${changePct >= 0 ? 'text-emerald-400' : 'text-red-500'}`}>
                        {changeAbs >= 0 ? '+' : ''}{changeAbs.toFixed(2)} pts
                      </div>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2 text-xs border-t border-zinc-800 pt-2">
                    <div>
                      <div className="text-gray-500">Abertura</div>
                      <div className="text-white font-mono">{open.toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Máxima</div>
                      <div className="text-white font-mono">{(data.high || 0).toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Mínima</div>
                      <div className="text-white font-mono">{(data.low || 0).toFixed(2)}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Projeção IA */}
      <div className="mb-6">
        <Card className="bg-zinc-950 border-emerald-900/30 max-w-2xl mx-auto" data-testid="ai-projection-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-emerald-400 flex items-center gap-2">
                  <Brain className="w-5 h-5" />
                  PROJEÇÃO IA
                </CardTitle>
                <CardDescription className="text-gray-500">Análise baseada em notícias</CardDescription>
              </div>
              {projection && (
                <button
                  onClick={shareProjection}
                  className="flex items-center gap-1 text-sm text-emerald-400 hover:text-emerald-300 transition-colors px-3 py-1 border border-emerald-500 rounded hover:bg-emerald-500/10"
                  data-testid="share-projection-button"
                >
                  <Share2 className="w-4 h-4" />
                  Compartilhar
                </button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {projection ? (
              <div className="space-y-4">
                <div>
                  <div className="flex gap-2 mb-2">
                    <Badge 
                      variant={projection.outlook?.toLowerCase().includes('alta') ? 'default' : 'secondary'}
                      data-testid="projection-outlook-badge"
                    >
                      {projection.outlook}
                    </Badge>
                    {projection.tendency && (
                      <Badge 
                        variant={projection.tendency === 'ALTA' ? 'default' : 'destructive'}
                        data-testid="projection-tendency-badge"
                        className="font-bold"
                      >
                        TENDÊNCIA: {projection.tendency}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-300" data-testid="projection-analysis">{projection.analysis}</p>
                  {projection.tendency && (
                    <p className="text-xs text-gray-400 mt-2 italic">
                      {projection.tendency === 'ALTA' 
                        ? '📈 Bolsa de café NY com expectativa de valorização nos próximos dias'
                        : '📉 Bolsa de café NY com expectativa de queda nos próximos dias'
                      }
                    </p>
                  )}
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-emerald-400 mb-2">FATORES CHAVE:</h4>
                  <ul className="space-y-1" data-testid="projection-factors">
                    {projection.key_factors?.map((factor, idx) => (
                      <li key={idx} className="text-xs text-gray-400 flex items-start gap-2">
                        <span className="text-emerald-400 mt-0.5">▸</span>
                        <span>{factor}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="text-gray-500 text-sm">Carregando projeção...</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Notícias */}
      <Card className="bg-zinc-950 border-emerald-900/30" data-testid="news-card">
        <CardHeader>
          <CardTitle className="text-emerald-400 flex items-center gap-2">
            <Newspaper className="w-5 h-5" />
            NOTÍCIAS DO AGRO - CAFÉ BRASIL
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {news.map((article, idx) => (
              <div 
                key={idx} 
                className="p-4 bg-zinc-900/50 border border-zinc-800 rounded hover:border-emerald-500/50 transition-all"
                data-testid={`news-article-${idx}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <Badge 
                    variant={article.sentiment === 'positive' ? 'default' : 'destructive'}
                    className="text-xs"
                  >
                    {article.sentiment === 'positive' ? '↑ POSITIVO' : '↓ NEGATIVO'}
                  </Badge>
                  <span className="text-xs text-gray-500">{article.date}</span>
                </div>
                <h3 className="text-sm font-semibold text-white mb-2">{article.title}</h3>
                <p className="text-xs text-gray-400 mb-3">{article.summary}</p>
                
                {/* Botão Compartilhar */}
                <button
                  onClick={() => shareNews(article)}
                  className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
                  data-testid={`share-news-${idx}`}
                >
                  <Share2 className="w-3 h-3" />
                  Compartilhar
                </button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Footer */}
      <footer className="mt-6 text-center text-xs text-gray-600 font-mono">
        <p>TERMINAL TRADER © 2025 | DADOS EM TEMPO REAL | POWERED BY IA</p>
      </footer>

      {/* Botão Flutuante de Ajuda/Suporte */}
      <button
        onClick={() => setShowHelp(!showHelp)}
        className="fixed bottom-6 right-6 bg-emerald-500 hover:bg-emerald-600 text-black p-4 rounded-full shadow-lg transition-all hover:scale-110 z-50"
        data-testid="help-button"
        aria-label="Ajuda e Suporte"
      >
        <HelpCircle className="w-6 h-6" />
      </button>

      {/* Modal de Ajuda */}
      {showHelp && (
        <div 
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
          onClick={() => setShowHelp(false)}
          data-testid="help-modal"
        >
          <div 
            className="bg-zinc-950 border border-emerald-500 rounded-lg p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-emerald-400 flex items-center gap-2">
                <HelpCircle className="w-6 h-6" />
                AJUDA & SUPORTE
              </h2>
              <button 
                onClick={() => setShowHelp(false)}
                className="text-gray-500 hover:text-white text-2xl"
              >
                ×
              </button>
            </div>

            <div className="space-y-4 text-sm text-gray-300">
              <section>
                <h3 className="text-lg font-semibold text-emerald-400 mb-2">📊 O que é o Terminal Trader?</h3>
                <p>Terminal profissional para acompanhar cotações de café da Bolsa de NY em tempo real, com análises de IA e notícias do mercado.</p>
              </section>

              <section>
                <h3 className="text-lg font-semibold text-emerald-400 mb-2">☕ O que é Token COFY?</h3>
                <p className="mb-2">Token COFY é um <strong>café digital tokenizado</strong> onde:</p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li><strong>1 Token COFY = 1 Libra de Café</strong></li>
                  <li>60 quilos = 1 saca de café</li>
                  <li>1 quilo = 2.20462 libras</li>
                  <li>60 quilos = 132.2772 libras</li>
                  <li><strong>Preço da Saca = 132.2772 × Valor do Token COFY</strong></li>
                </ul>
              </section>

              <section>
                <h3 className="text-lg font-semibold text-emerald-400 mb-2">🔄 Atualização dos Dados</h3>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Cotações: Atualização a cada <strong>1 segundo</strong></li>
                  <li>Notícias e Projeções IA: A cada <strong>30 segundos</strong></li>
                  <li>Gráfico: Histórico dos últimos <strong>60 segundos</strong></li>
                </ul>
              </section>

              <section>
                <h3 className="text-lg font-semibold text-emerald-400 mb-2">📈 Indicadores de Cores</h3>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li><span className="text-emerald-400">■ Verde:</span> Preço acima da abertura (alta)</li>
                  <li><span className="text-red-500">■ Vermelho:</span> Preço abaixo da abertura (baixa)</li>
                  <li><span className="text-gray-400">■ Cinza:</span> Sem variação</li>
                </ul>
              </section>

              <section>
                <h3 className="text-lg font-semibold text-emerald-400 mb-2">🤖 Projeção IA</h3>
                <p>Nossa IA analisa notícias do mercado de café e fornece:</p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Perspectiva geral do mercado</li>
                  <li><strong>Tendência de Alta ou Baixa</strong> para os próximos dias</li>
                  <li>Fatores-chave que influenciam o mercado</li>
                </ul>
              </section>

              <section>
                <h3 className="text-lg font-semibold text-emerald-400 mb-2">💬 Suporte</h3>
                <p>Para dúvidas ou suporte técnico:</p>
                <p className="mt-2">📧 Email: <a href="mailto:suporte@cofy.app" className="text-emerald-400 hover:underline">suporte@cofy.app</a></p>
                <p>🌐 Site: <a href="https://cofy.app" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">cofy.app</a></p>
              </section>

              <section>
                <h3 className="text-lg font-semibold text-emerald-400 mb-2">🔧 Painel Admin</h3>
                <p>Administradores podem alterar o contrato de referência:</p>
                <p className="mt-2">
                  <a href={`${process.env.PUBLIC_URL}/admin`} className="text-emerald-400 hover:underline font-semibold">
                    → Acessar Painel Admin
                  </a>
                </p>
              </section>
            </div>

            <button
              onClick={() => setShowHelp(false)}
              className="mt-6 w-full bg-emerald-500 hover:bg-emerald-600 text-black font-bold py-2 px-4 rounded transition-colors"
            >
              FECHAR
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

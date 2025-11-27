import React, { useState, useEffect } from 'react';
import { Navigation } from './components/Navigation';
import { Header } from './components/Header';
import { Theme, User, MapMarker } from './types';
import { Flame, MapPin, Camera, Send, Trophy, Info, AlertTriangle, MessageSquare, ExternalLink, RefreshCw, X, Navigation as NavIcon } from 'lucide-react';
import { analyzeWasteImage, chatWithAI, findDisposalLocations } from './services/geminiService';

// --- MOCK DATA ---
const INITIAL_USER: User = {
  name: "Cidadão Consciente",
  points: 1250,
  streakDays: 14,
  rank: 5,
};

const MISSIONS = [
  { id: '1', title: 'Descarte 5 garrafas plásticas', reward: 100, completed: false },
  { id: '2', title: 'Denuncie 1 foco de lixo', reward: 300, completed: true },
  { id: '3', title: 'Compartilhe o app', reward: 50, completed: false },
];

const MOCK_MAP_MARKERS: MapMarker[] = [
  { id: 1, type: 'risk', lat: -23.5505, lng: -46.6333, title: 'Risco de Alagamento', description: 'Área propensa a alagamentos em dias de chuva forte. Evite descartar lixo nas sarjetas.', x: 30, y: 40 },
  { id: 2, type: 'disposal', lat: -23.5520, lng: -46.6350, title: 'Ecoponto Central', description: 'Recebe recicláveis, madeira e pequenos entulhos.', x: 60, y: 25 },
  { id: 3, type: 'disposal', lat: -23.5540, lng: -46.6380, title: 'Coleta de Eletrônicos', description: 'Descarte pilhas, baterias e celulares antigos aqui.', x: 45, y: 65 },
  { id: 4, type: 'risk', lat: -23.5510, lng: -46.6310, title: 'Acúmulo de Lixo', description: 'Denúncia recente de lixo acumulado na calçada.', x: 75, y: 55 },
  { id: 5, type: 'disposal', lat: -23.5560, lng: -46.6390, title: 'Lixeira Comunitária', description: 'Apenas para lixo orgânico bem ensacado.', x: 20, y: 80 },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [theme, setTheme] = useState<Theme>('green');
  const [user, setUser] = useState<User>(INITIAL_USER);
  const [showFireModal, setShowFireModal] = useState(false);
  
  // -- HOME STATES --
  const [reportText, setReportText] = useState('');
  const [reportLocation, setReportLocation] = useState('');

  // -- DISPOSAL STATES --
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<{valid: boolean; desc: string} | null>(null);
  const [nearbyPlaces, setNearbyPlaces] = useState<string | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [selectedMarker, setSelectedMarker] = useState<MapMarker | null>(null);

  // -- CHAT STATES --
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<{role: string, text: string}[]>([
    {role: 'model', text: 'Olá! Sou a IA do SmartCycle. Como posso ajudar você hoje com reciclagem?'}
  ]);
  const [chatLoading, setChatLoading] = useState(false);

  // -- EFFECT FOR THEME --
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // -- HANDLERS --
  const handleThemeColor = () => {
    switch (theme) {
      case 'green': return 'text-emerald-600 bg-emerald-50 border-emerald-200';
      case 'blue': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'dark': return 'text-purple-400 bg-zinc-800 border-zinc-700';
    }
  };

  const handleButtonColor = () => {
    switch (theme) {
      case 'green': return 'bg-emerald-600 hover:bg-emerald-700';
      case 'blue': return 'bg-blue-600 hover:bg-blue-700';
      case 'dark': return 'bg-purple-600 hover:bg-purple-700';
    }
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mailtoLink = `mailto:GovernoBrasil@gmail.com?subject=Denúncia Ambiental SmartCycle&body=Nome: ${user.name}%0D%0ALocal: ${reportLocation}%0D%0ADescrição: ${reportText}`;
    window.location.href = mailtoLink;
    alert("Redirecionando para seu app de e-mail para enviar a denúncia!");
    setReportText('');
    setReportLocation('');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      setSelectedImage(base64);
      setAnalyzing(true);
      setAnalysisResult(null);

      // Extract raw base64 without prefix
      const base64Data = base64.split(',')[1];
      const result = await analyzeWasteImage(base64Data);
      
      setAnalysisResult({
        valid: result.valid,
        desc: result.description || result.material
      });
      
      if (result.valid) {
        setUser(prev => ({ 
          ...prev, 
          points: prev.points + 50,
          streakDays: prev.streakDays // Logic to increment only once per day would go here
        }));
        // Fire animation effect could trigger here
      }
      setAnalyzing(false);
    };
    reader.readAsDataURL(file);
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const newHistory = [...chatHistory, { role: 'user', text: chatInput }];
    setChatHistory(newHistory);
    setChatInput('');
    setChatLoading(true);

    const response = await chatWithAI(chatInput, newHistory);
    setChatHistory([...newHistory, { role: 'model', text: response }]);
    setChatLoading(false);
  };

  const handleFindPlaces = async () => {
    setLocLoading(true);
    // Use geolocation API
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        const result = await findDisposalLocations(latitude, longitude, "Onde posso descartar lixo reciclável e eletrônico perto de mim?");
        setNearbyPlaces(result.text);
        setLocLoading(false);
      }, () => {
        alert("Precisamos da sua localização para encontrar pontos de coleta.");
        setLocLoading(false);
      }, { timeout: 10000 });
    } else {
      alert("Geolocalização não suportada.");
      setLocLoading(false);
    }
  };

  const openGoogleMaps = (lat: number, lng: number) => {
    window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, '_blank');
  };

  // --- RENDER CONTENT BASED ON TAB ---

  const renderHome = () => (
    <div className="space-y-6 animate-fade-in pb-24">
      {/* Banner */}
      <div className={`p-6 rounded-2xl shadow-lg text-white relative overflow-hidden ${theme === 'blue' ? 'bg-gradient-to-r from-blue-500 to-indigo-600' : theme === 'dark' ? 'bg-zinc-800 border border-zinc-700' : 'bg-gradient-to-r from-emerald-500 to-teal-600'}`}>
        <div className="relative z-10">
          <h2 className="text-2xl font-bold mb-2">Olá, {user.name}!</h2>
          <p className="opacity-90 mb-4">Mantenha a cidade limpa e ganhe recompensas.</p>
          <div className="flex items-center space-x-2 bg-white/20 w-fit px-3 py-1 rounded-full backdrop-blur-sm">
            <Trophy size={16} className="text-yellow-300" />
            <span className="font-semibold">{user.points} Pontos</span>
          </div>
        </div>
        <div className="absolute right-0 bottom-0 opacity-20 transform translate-x-10 translate-y-10">
          <RefreshCw size={150} />
        </div>
      </div>

      {/* Live Alerts */}
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-xl shadow-sm border border-orange-100 dark:border-orange-900/30">
        <div className="flex items-center space-x-2 mb-3">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-orange-500"></span>
          </span>
          <h3 className="font-bold text-gray-800 dark:text-gray-100">Alertas em Tempo Real</h3>
        </div>
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-zinc-800 rounded-lg">
              <AlertTriangle className="text-orange-500 shrink-0 mt-0.5" size={18} />
              <div>
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">Risco de Alagamento - Centro</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Evite descartar lixo nas vias da Zona 4 devido à chuva forte.</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Report Form */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl shadow-sm">
        <h3 className="font-bold text-lg mb-4 text-gray-800 dark:text-gray-100">Denúncia Rápida</h3>
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Local</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-3 text-gray-400" size={18} />
              <input 
                type="text" 
                value={reportLocation}
                onChange={(e) => setReportLocation(e.target.value)}
                placeholder="Ex: Rua das Flores, 123" 
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descrição</label>
            <textarea 
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              placeholder="Descreva o problema (lixo acumulado, bueiro entupido...)"
              className="w-full p-3 rounded-lg border border-gray-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none h-24 resize-none"
              required
            />
          </div>
          <button 
            type="submit"
            className={`w-full ${handleButtonColor()} text-white py-3 rounded-lg font-semibold shadow-md active:scale-[0.98] transition-all flex items-center justify-center space-x-2`}
          >
            <Send size={18} />
            <span>Enviar Denúncia</span>
          </button>
        </form>
      </div>
    </div>
  );

  const renderDisposal = () => (
    <div className="space-y-4 pb-36 animate-fade-in">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white px-1">Mapa & Descartes</h2>

      {/* Interactive Map */}
      <div className="relative w-full h-64 rounded-2xl overflow-hidden shadow-lg border border-gray-200 dark:border-zinc-800 bg-gray-100 dark:bg-zinc-900 group">
        
        {/* Pseudo-Map Background */}
        <div className="absolute inset-0 bg-[#e5e7eb] dark:bg-[#27272a]">
          {/* Abstract roads/shapes */}
          <div className="absolute top-[20%] left-0 w-full h-2 bg-white dark:bg-zinc-700/50 rotate-3"></div>
          <div className="absolute top-[60%] left-0 w-full h-3 bg-white dark:bg-zinc-700/50 -rotate-2"></div>
          <div className="absolute top-0 left-[40%] w-2 h-full bg-white dark:bg-zinc-700/50 rotate-12"></div>
          <div className="absolute top-0 left-[70%] w-3 h-full bg-white dark:bg-zinc-700/50 -rotate-6"></div>
          
          {/* Water/Parks */}
          <div className="absolute top-10 left-10 w-24 h-24 rounded-full bg-blue-200/50 dark:bg-blue-900/20 blur-xl"></div>
          <div className="absolute bottom-10 right-10 w-32 h-32 rounded-full bg-green-200/50 dark:bg-green-900/20 blur-xl"></div>
        </div>

        {/* Markers */}
        {MOCK_MAP_MARKERS.map((marker) => (
          <button
            key={marker.id}
            onClick={() => setSelectedMarker(marker)}
            style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
            className={`absolute transform -translate-x-1/2 -translate-y-1/2 transition-transform hover:scale-125 z-10 ${
              selectedMarker?.id === marker.id ? 'scale-125 z-20' : 'scale-100'
            }`}
          >
            <div className={`
              w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-2 border-white dark:border-zinc-800
              ${marker.type === 'risk' ? 'bg-red-500 text-white' : 'bg-emerald-500 text-white'}
            `}>
              {marker.type === 'risk' ? <AlertTriangle size={16} /> : <MapPin size={16} />}
            </div>
            {/* Pulse effect for risk */}
            {marker.type === 'risk' && (
              <span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-75 -z-10"></span>
            )}
          </button>
        ))}

        {/* User Location Mock */}
        <div className="absolute bottom-4 left-4 z-10 flex flex-col gap-2">
            <div className="bg-white/90 dark:bg-zinc-800/90 backdrop-blur px-3 py-1.5 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300 shadow-sm">
                Sua Localização
            </div>
            <div className="w-4 h-4 bg-blue-500 rounded-full border-2 border-white shadow-lg animate-pulse ml-4"></div>
        </div>

        {/* Selected Marker Details Overlay */}
        {selectedMarker && (
          <div className="absolute bottom-0 left-0 right-0 p-4 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-t border-gray-200 dark:border-zinc-800 rounded-t-2xl animate-slide-up z-30 shadow-[0_-5px_15px_rgba(0,0,0,0.1)]">
            <div className="flex justify-between items-start mb-2">
              <div className="flex items-center gap-2">
                <div className={`p-1.5 rounded-lg ${selectedMarker.type === 'risk' ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'}`}>
                    {selectedMarker.type === 'risk' ? <AlertTriangle size={16} /> : <MapPin size={16} />}
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 dark:text-white text-sm">{selectedMarker.title}</h4>
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${selectedMarker.type === 'risk' ? 'text-red-500' : 'text-emerald-500'}`}>
                    {selectedMarker.type === 'risk' ? 'Risco Detectado' : 'Ponto de Descarte'}
                  </span>
                </div>
              </div>
              <button onClick={() => setSelectedMarker(null)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            
            <p className="text-xs text-gray-600 dark:text-gray-300 mb-4 leading-relaxed">
              {selectedMarker.description}
            </p>
            
            <button 
              onClick={() => openGoogleMaps(selectedMarker.lat, selectedMarker.lng)}
              className="w-full flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm font-semibold transition-colors"
            >
              <NavIcon size={14} />
              <span>Ver rota no Google Maps</span>
            </button>
          </div>
        )}
      </div>

      <div className="flex justify-between items-center px-1">
        <h3 className="text-lg font-bold text-gray-800 dark:text-white">Locais Próximos</h3>
        <button 
          onClick={handleFindPlaces}
          disabled={locLoading}
          className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
        >
          {locLoading ? <RefreshCw className="animate-spin" size={12} /> : <MapPin size={12} />}
          {locLoading ? 'Buscando...' : 'Atualizar Lista'}
        </button>
      </div>

      {nearbyPlaces ? (
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-800 animate-fade-in">
           <div className="text-sm text-gray-600 dark:text-gray-300 prose prose-sm dark:prose-invert prose-p:my-1 prose-headings:text-gray-800 dark:prose-headings:text-gray-200">
              {/* Simple split rendering for demo, ideally markdown parser */}
              {nearbyPlaces.split('\n').map((line, i) => <p key={i} className="mb-1">{line}</p>)}
           </div>
        </div>
      ) : (
        <div className="text-center py-6 bg-white dark:bg-zinc-900 rounded-xl border border-dashed border-gray-300 dark:border-zinc-700">
            <MapPin size={24} className="mx-auto text-gray-300 mb-2" />
            <p className="text-xs text-gray-500">Clique em "Atualizar Lista" para encontrar<br/>pontos de coleta próximos via GPS.</p>
        </div>
      )}

      {/* AI Camera Analysis */}
      <div className={`p-4 rounded-2xl border-2 border-dashed ${theme === 'dark' ? 'border-zinc-700 bg-zinc-800' : 'border-emerald-200 bg-emerald-50'} text-center`}>
        <div className="mb-3">
          <div className="w-12 h-12 mx-auto bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mb-2">
            <Camera size={24} />
          </div>
          <h3 className="font-bold text-base dark:text-white">Ganhe Pontos Descartando</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">Tire uma foto do seu descarte correto.</p>
        </div>

        <label className={`block w-full ${handleButtonColor()} text-white py-2.5 rounded-xl font-semibold cursor-pointer shadow-md transition-transform hover:scale-[1.02] active:scale-95 text-sm`}>
          <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
          {analyzing ? 'Analisando...' : 'Abrir Câmera / Galeria'}
        </label>

        {selectedImage && (
          <div className="mt-4 animate-fade-in bg-white dark:bg-zinc-900 p-3 rounded-xl shadow-md">
            <img src={selectedImage} alt="Upload" className="w-full h-40 object-cover rounded-lg mb-3" />
            
            {analyzing ? (
              <div className="flex items-center justify-center space-x-2 text-emerald-600 text-sm">
                <RefreshCw className="animate-spin" size={16} />
                <span>A Inteligência Artificial está analisando...</span>
              </div>
            ) : analysisResult ? (
              <div className={`text-left p-3 rounded-lg ${analysisResult.valid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                <p className="font-bold flex items-center text-sm">
                  {analysisResult.valid ? <Trophy className="mr-2" size={16}/> : <AlertTriangle className="mr-2" size={16}/>}
                  {analysisResult.valid ? '+50 Pontos!' : 'Tente Novamente'}
                </p>
                <p className="text-xs mt-1">{analysisResult.desc}</p>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );

  const renderPoints = () => (
    <div className="space-y-6 pb-24 animate-fade-in">
      <div className="text-center py-8">
        <h2 className="text-3xl font-black text-gray-800 dark:text-white mb-1">{user.points}</h2>
        <p className="text-gray-500 dark:text-gray-400 uppercase tracking-widest text-xs font-bold">Pontos Totais</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className={`p-4 rounded-xl ${theme === 'dark' ? 'bg-zinc-800' : 'bg-white'} shadow-sm border-l-4 border-orange-500`}>
          <p className="text-xs text-gray-500 dark:text-gray-400">Sequência</p>
          <p className="text-xl font-bold dark:text-white flex items-center">
            {user.streakDays} Dias <Flame size={16} className="ml-1 text-orange-500 fill-orange-500" />
          </p>
        </div>
        <div className={`p-4 rounded-xl ${theme === 'dark' ? 'bg-zinc-800' : 'bg-white'} shadow-sm border-l-4 border-yellow-500`}>
          <p className="text-xs text-gray-500 dark:text-gray-400">Ranking Semanal</p>
          <p className="text-xl font-bold dark:text-white">#{user.rank} Lugar</p>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-zinc-800">
          <h3 className="font-bold dark:text-white">Missões Semanais</h3>
        </div>
        <div className="divide-y divide-gray-100 dark:divide-zinc-800">
          {MISSIONS.map((mission) => (
            <div key={mission.id} className="p-4 flex justify-between items-center hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition">
              <div className="flex items-center space-x-3">
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${mission.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-gray-300 dark:border-zinc-600'}`}>
                  {mission.completed && <Trophy size={12} />}
                </div>
                <div>
                  <p className={`text-sm font-medium ${mission.completed ? 'text-gray-400 line-through' : 'text-gray-800 dark:text-gray-200'}`}>
                    {mission.title}
                  </p>
                  <span className="text-xs text-yellow-600 font-bold">+{mission.reward} pts</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderProfile = () => (
    <div className="space-y-6 pb-24 animate-fade-in">
      {/* Profile Info */}
      <div className="flex flex-col items-center py-6">
        <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-emerald-400 to-blue-500 mb-4">
          <img 
            src="https://picsum.photos/seed/user1/200/200" 
            alt="Profile" 
            className="w-full h-full rounded-full object-cover border-4 border-white dark:border-zinc-900" 
          />
        </div>
        <h2 className="text-xl font-bold dark:text-white">{user.name}</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">Membro desde 2024</p>
      </div>

      {/* Theme Settings */}
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-xl shadow-sm">
        <h3 className="font-bold mb-4 text-sm uppercase tracking-wide text-gray-500">Aparência do App</h3>
        <div className="flex space-x-3">
          <button onClick={() => setTheme('green')} className={`flex-1 py-2 rounded-lg border-2 ${theme === 'green' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-transparent bg-gray-100 text-gray-600'} text-sm font-medium`}>Verde</button>
          <button onClick={() => setTheme('blue')} className={`flex-1 py-2 rounded-lg border-2 ${theme === 'blue' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-transparent bg-gray-100 text-gray-600'} text-sm font-medium`}>Azul</button>
          <button onClick={() => setTheme('dark')} className={`flex-1 py-2 rounded-lg border-2 ${theme === 'dark' ? 'border-purple-500 bg-zinc-800 text-purple-300' : 'border-transparent bg-gray-100 text-gray-600'} text-sm font-medium`}>Escuro</button>
        </div>
      </div>

      {/* AI Chat */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-sm overflow-hidden flex flex-col h-[400px]">
        <div className="p-4 border-b border-gray-100 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-800 flex items-center justify-between">
          <h3 className="font-bold flex items-center space-x-2 dark:text-white">
            <MessageSquare size={18} />
            <span>SmartCycle AI</span>
          </h3>
          <span className="text-xs text-emerald-600 font-medium px-2 py-0.5 bg-emerald-100 rounded-full">Online</span>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50 dark:bg-zinc-900/50">
          {chatHistory.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
                msg.role === 'user' 
                  ? `${handleButtonColor()} text-white rounded-br-none` 
                  : 'bg-white dark:bg-zinc-800 text-gray-800 dark:text-gray-200 border border-gray-100 dark:border-zinc-700 rounded-bl-none shadow-sm'
              }`}>
                {msg.text}
              </div>
            </div>
          ))}
          {chatLoading && (
             <div className="flex justify-start">
               <div className="bg-white dark:bg-zinc-800 px-4 py-2 rounded-2xl rounded-bl-none border border-gray-100 dark:border-zinc-700">
                 <div className="flex space-x-1">
                   <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms'}}></div>
                   <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms'}}></div>
                   <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms'}}></div>
                 </div>
               </div>
             </div>
          )}
        </div>

        <form onSubmit={handleChatSubmit} className="p-3 bg-white dark:bg-zinc-900 border-t border-gray-100 dark:border-zinc-800 flex space-x-2">
          <input 
            type="text" 
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Pergunte sobre reciclagem..." 
            className="flex-1 px-4 py-2 rounded-full border border-gray-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
          />
          <button type="submit" disabled={chatLoading} className={`p-2 rounded-full ${handleButtonColor()} text-white disabled:opacity-50`}>
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-black' : 'bg-gray-50'}`}>
      <Header user={user} theme={theme} onFireClick={() => setShowFireModal(true)} />
      
      <main className="pt-20 px-4 max-w-md mx-auto">
        {activeTab === 'home' && renderHome()}
        {activeTab === 'disposal' && renderDisposal()}
        {activeTab === 'points' && renderPoints()}
        {activeTab === 'profile' && renderProfile()}
      </main>

      <Navigation activeTab={activeTab} setActiveTab={setActiveTab} theme={theme} />

      {/* Streak Fire Modal */}
      {showFireModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl p-8 max-w-sm w-full text-center relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 left-0 w-full h-2 bg-orange-500"></div>
            <button 
              onClick={() => setShowFireModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
            
            <div className="mx-auto w-24 h-24 bg-orange-100 rounded-full flex items-center justify-center mb-6 relative">
               <Flame size={48} className="text-orange-500 fill-orange-500 fire-animation" />
               <div className="absolute -bottom-2 bg-orange-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                 {user.streakDays} Dias
               </div>
            </div>
            
            <h3 className="text-2xl font-bold mb-2 dark:text-white">Sequência Incrível!</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">Você está contribuindo para um planeta mais limpo há {user.streakDays} dias seguidos. Continue assim!</p>
            
            <button 
              onClick={() => { setShowFireModal(false); setActiveTab('points'); }}
              className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white font-bold py-3 rounded-xl shadow-lg hover:shadow-orange-500/30 transition transform active:scale-95"
            >
              Ver Meus Prêmios
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
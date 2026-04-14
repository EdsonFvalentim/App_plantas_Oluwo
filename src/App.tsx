/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Leaf, 
  Map as MapIcon, 
  Camera, 
  Users, 
  ChevronRight, 
  Search, 
  TreePine, 
  Award, 
  ShoppingBag,
  Menu,
  X,
  ArrowRight,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { cn } from './lib/utils';
import { identifyPlant, PlantInfo } from './services/geminiService';
import { 
  auth, 
  db, 
  googleProvider, 
  OperationType, 
  handleFirestoreError 
} from './firebase';
import { 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  User as FirebaseUser 
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp,
  doc,
  setDoc,
  getDoc
} from 'firebase/firestore';

export default function App() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'map' | 'identify' | 'community'>('home');
  const [isIdentifying, setIsIdentifying] = useState(false);
  const [identifiedPlant, setIdentifiedPlant] = useState<PlantInfo | null>(null);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [mappedPlants, setMappedPlants] = useState<any[]>([]);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setIsAuthReady(true);
      
      if (currentUser) {
        // Ensure user profile exists
        const userRef = doc(db, 'users', currentUser.uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          try {
            await setDoc(userRef, {
              name: currentUser.displayName || 'Usuário Semente',
              email: currentUser.email,
              role: 'user',
              points: 0,
              level: 'Iniciante'
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.uid}`);
          }
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Real-time Plants Listener
  useEffect(() => {
    const q = query(collection(db, 'plants'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const plants = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMappedPlants(plants);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'plants');
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleLogout = () => signOut(auth);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsIdentifying(true);
    setIdentifiedPlant(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const info = await identifyPlant(base64);
        setIdentifiedPlant(info);
      } catch (error) {
        console.error(error);
        alert("Erro ao identificar planta. Verifique sua conexão.");
      } finally {
        setIsIdentifying(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const saveMapping = async () => {
    if (!user || !identifiedPlant) return;

    // Get current location
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        await addDoc(collection(db, 'plants'), {
          ...identifiedPlant,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          authorId: user.uid,
          authorName: user.displayName,
          createdAt: serverTimestamp()
        });
        alert("Planta mapeada com sucesso!");
        setIdentifiedPlant(null);
        setActiveTab('map');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'plants');
      }
    }, (error) => {
      alert("Erro ao obter localização. Por favor, permita o acesso ao GPS.");
    });
  };

  return (
    <div className="min-h-screen bg-brand-earth selection:bg-brand-green selection:text-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-brand-earth/80 backdrop-blur-md border-b border-brand-olive/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-brand-green rounded-full flex items-center justify-center text-white">
                <Leaf size={18} />
              </div>
              <span className="text-xl font-serif font-bold tracking-tight text-brand-green">Semente</span>
            </div>
            
            <div className="flex items-center gap-4">
              {user ? (
                <div className="flex items-center gap-2">
                  <img src={user.photoURL || ''} alt="" className="w-8 h-8 rounded-full border border-brand-green" />
                  <button onClick={handleLogout} className="text-[10px] font-bold text-red-600">Sair</button>
                </div>
              ) : (
                <button 
                  onClick={handleLogin}
                  className="bg-brand-green text-white px-4 py-1.5 rounded-full text-xs font-medium"
                >
                  Entrar
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-0 z-40 bg-brand-earth pt-20 px-4 md:hidden"
          >
            <div className="flex flex-col gap-6 text-center">
              {['Home', 'Mapa', 'Identificar', 'Comunidade'].map((item) => (
                <button 
                  key={item}
                  onClick={() => {
                    setActiveTab(item.toLowerCase() as any);
                    setIsMenuOpen(false);
                  }}
                  className="text-2xl font-serif text-brand-green"
                >
                  {item}
                </button>
              ))}
              <button className="bg-brand-green text-white px-8 py-4 rounded-full text-lg font-medium">
                Semente Pro
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className={cn("pb-24", activeTab === 'map' ? "pt-16" : "pt-20")}>
        {activeTab === 'home' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Hero Section */}
            <div className="grid lg:grid-cols-2 gap-8 items-center mb-16">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="text-center lg:text-left"
              >
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-brand-green/10 text-brand-green rounded-full text-[10px] font-bold uppercase tracking-wider mb-4">
                  <Award size={12} /> Pitch Deck 2024
                </div>
                <h1 className="text-5xl md:text-8xl font-serif font-bold text-brand-green leading-[0.9] mb-6">
                  Conectando <br />
                  <span className="italic text-brand-olive">Pessoas</span> à <br />
                  Natureza
                </h1>
                <p className="text-lg text-gray-600 max-w-lg mx-auto lg:mx-0 mb-8 leading-relaxed">
                  Transforme-se em um guardião do conhecimento natural mapeando plantas medicinais e frutíferas.
                </p>
                <div className="flex flex-col sm:flex-row justify-center lg:justify-start gap-4">
                  <button 
                    onClick={() => setActiveTab('identify')}
                    className="bg-brand-green text-white px-8 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-brand-olive transition-all active:scale-95"
                  >
                    Começar Agora <ChevronRight size={20} />
                  </button>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="relative px-4"
              >
                <div className="aspect-square rounded-[2.5rem] overflow-hidden shadow-xl">
                  <img 
                    src="https://picsum.photos/seed/nature-garden/800/800" 
                    alt="Natureza" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-white p-4 rounded-xl shadow-lg w-[85%] border border-brand-olive/5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-brand-green/10 rounded-full flex items-center justify-center text-brand-green">
                      <TreePine size={20} />
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest">Meta 2024</p>
                      <p className="text-lg font-serif font-bold text-brand-green">1M+ Plantas</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Features Grid - Scrollable on mobile */}
            <div className="flex overflow-x-auto pb-8 gap-4 snap-x no-scrollbar md:grid md:grid-cols-3 md:overflow-visible">
              {[
                { 
                  icon: <Camera />, 
                  title: "IA Botânica", 
                  desc: "Identificação instantânea via câmera." 
                },
                { 
                  icon: <MapIcon />, 
                  title: "Mapa Vivo", 
                  desc: "Geolocalização precisa da flora." 
                },
                { 
                  icon: <Users />, 
                  title: "Comunidade", 
                  desc: "Troca de saberes ancestrais." 
                }
              ].map((feature, i) => (
                <div 
                  key={i}
                  className="min-w-[280px] bg-white p-6 rounded-[2rem] border border-brand-olive/5 snap-center shadow-sm"
                >
                  <div className="w-12 h-12 bg-brand-earth rounded-xl flex items-center justify-center mb-4 text-brand-green">
                    {React.cloneElement(feature.icon as React.ReactElement, { size: 24 })}
                  </div>
                  <h3 className="text-xl font-serif font-bold text-brand-green mb-2">{feature.title}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'identify' && (
          <div className="max-w-lg mx-auto px-4">
            <div className="text-center mb-8">
              <h2 className="text-4xl font-serif font-bold text-brand-green mb-2">Identificar</h2>
              <p className="text-sm text-gray-600">Use sua câmera para descobrir a espécie.</p>
            </div>

            <div className="bg-white rounded-[2.5rem] p-6 shadow-lg border border-brand-olive/5">
              {!identifiedPlant && !isIdentifying ? (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="aspect-[4/5] border-2 border-dashed border-brand-olive/20 rounded-[2rem] flex flex-col items-center justify-center cursor-pointer active:bg-brand-earth/50 transition-all"
                >
                  <div className="w-16 h-16 bg-brand-earth rounded-full flex items-center justify-center text-brand-green mb-4">
                    <Camera size={32} />
                  </div>
                  <p className="font-bold text-brand-green">Abrir Câmera</p>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    capture="environment"
                    onChange={handleFileUpload}
                  />
                </div>
              ) : isIdentifying ? (
                <div className="aspect-[4/5] flex flex-col items-center justify-center">
                  <Loader2 size={48} className="text-brand-green animate-spin mb-4" />
                  <p className="font-serif italic text-brand-green">Analisando...</p>
                </div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  <div className="aspect-square rounded-2xl overflow-hidden shadow-inner">
                    <img 
                      src="https://picsum.photos/seed/identified-plant/800/800" 
                      alt="Planta" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  
                  <div>
                    <h3 className="text-2xl font-serif font-bold text-brand-green">{identifiedPlant?.name}</h3>
                    <p className="text-xs italic text-brand-olive font-medium mb-4">{identifiedPlant?.scientificName}</p>
                    
                    <div className="space-y-4">
                      <div className="bg-brand-earth/50 p-4 rounded-xl">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">Usos</p>
                        <div className="flex flex-wrap gap-1">
                          {identifiedPlant?.medicinalUses.map(use => (
                            <span key={use} className="px-2 py-0.5 bg-brand-green/10 text-brand-green text-[9px] font-bold rounded">{use}</span>
                          ))}
                        </div>
                      </div>

                      <button 
                        onClick={saveMapping}
                        disabled={!user}
                        className={cn(
                          "w-full py-4 rounded-xl font-bold transition-all active:scale-95 shadow-lg",
                          user ? "bg-brand-green text-white" : "bg-gray-200 text-gray-400"
                        )}
                      >
                        {user ? "Salvar no Mapa" : "Entre para Salvar"}
                      </button>
                      
                      <button 
                        onClick={() => setIdentifiedPlant(null)}
                        className="w-full py-2 text-sm text-gray-400 font-medium"
                      >
                        Tentar Outra
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'map' && (
          <div className="fixed inset-0 pt-16 pb-20 z-0">
            <div className="h-full w-full relative">
              {/* Map View */}
              <div className="absolute inset-0 bg-brand-earth/30">
                <img 
                  src="https://picsum.photos/seed/map-placeholder/1920/1080?blur=2" 
                  alt="Mapa" 
                  className="w-full h-full object-cover opacity-60"
                  referrerPolicy="no-referrer"
                />
                
                {mappedPlants.map((plant, i) => (
                  <motion.div 
                    key={plant.id}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    style={{ 
                      top: `${50 + (plant.latitude - -23.55) * 100}%`, 
                      left: `${50 + (plant.longitude - -46.63) * 100}%` 
                    }}
                    className="absolute cursor-pointer group"
                  >
                    <div className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center text-white shadow-xl border-2 border-white transform active:scale-125 transition-transform",
                      plant.isEdible ? "bg-orange-500" : "bg-brand-green"
                    )}>
                      {plant.isEdible ? <ShoppingBag size={18} /> : <Leaf size={18} />}
                    </div>
                    
                    {/* Tooltip with Navigation */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-white p-3 rounded-lg shadow-xl opacity-0 group-hover:opacity-100 group-active:opacity-100 transition-opacity whitespace-nowrap z-20 min-w-[150px]">
                      <p className="text-xs font-bold text-brand-green">{plant.name}</p>
                      <p className="text-[10px] italic text-brand-olive mb-2">{plant.scientificName}</p>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(`https://www.google.com/maps/dir/?api=1&destination=${plant.latitude},${plant.longitude}`, '_blank');
                        }}
                        className="w-full py-2 bg-brand-green text-white text-[10px] font-bold rounded-xl hover:bg-brand-olive transition-colors flex items-center justify-center gap-1"
                      >
                        Como Chegar <ArrowRight size={10} />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Mobile Map Controls */}
              <div className="absolute top-4 left-4 right-4 pointer-events-none">
                <div className="bg-white/90 backdrop-blur-sm p-2 rounded-2xl shadow-lg pointer-events-auto flex items-center gap-2 border border-brand-olive/10">
                  <Search className="ml-2 text-gray-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Buscar plantas..." 
                    className="flex-1 bg-transparent py-2 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div className="absolute bottom-4 right-4 flex flex-col gap-3">
                <button className="w-12 h-12 bg-white rounded-2xl shadow-lg flex items-center justify-center text-brand-green active:bg-brand-earth">
                  <MapIcon size={24} />
                </button>
                <button 
                  onClick={() => setActiveTab('identify')}
                  className="w-14 h-14 bg-brand-green text-white rounded-2xl shadow-xl flex items-center justify-center active:bg-brand-olive"
                >
                  <Camera size={28} />
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'community' && (
          <div className="max-w-lg mx-auto px-4">
            <div className="text-center mb-8">
              <h2 className="text-4xl font-serif font-bold text-brand-green mb-2">Comunidade</h2>
              <p className="text-sm text-gray-600">Guardiões da Natureza em ação.</p>
            </div>
            
            <div className="space-y-4">
              {mappedPlants.slice(0, 5).map((plant, i) => (
                <div key={i} className="bg-white p-4 rounded-2xl shadow-sm border border-brand-olive/5 flex gap-4 items-center">
                  <div className="w-16 h-16 rounded-xl bg-brand-earth overflow-hidden flex-shrink-0">
                    <img src={`https://picsum.photos/seed/${plant.name}/100/100`} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-brand-green uppercase tracking-tighter">{plant.name}</p>
                    <p className="text-[10px] text-gray-400">Mapeado por {plant.authorName}</p>
                  </div>
                  <button className="text-brand-green p-2">
                    <ArrowRight size={20} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 w-full z-50 bg-white border-t border-brand-olive/10 pb-safe">
        <div className="flex justify-around items-center h-20 px-2">
          {[
            { id: 'home', icon: <Leaf />, label: 'Início' },
            { id: 'map', icon: <MapIcon />, label: 'Mapa' },
            { id: 'identify', icon: <Camera />, label: 'Câmera' },
            { id: 'community', icon: <Users />, label: 'Social' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex flex-col items-center justify-center gap-1 flex-1 transition-all",
                activeTab === tab.id ? "text-brand-green" : "text-gray-400"
              )}
            >
              <div className={cn(
                "p-2 rounded-xl transition-all",
                activeTab === tab.id ? "bg-brand-green/10" : ""
              )}>
                {React.cloneElement(tab.icon as React.ReactElement, { size: 24 })}
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Footer */}
      <footer className="bg-brand-green text-brand-earth py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            <div className="col-span-2">
              <div className="flex items-center gap-2 mb-6">
                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-brand-green">
                  <Leaf size={24} />
                </div>
                <span className="text-2xl font-serif font-bold tracking-tight">Semente</span>
              </div>
              <p className="text-brand-earth/60 max-w-sm leading-relaxed">
                Transformando cidades em jardins comestíveis e farmácias naturais através do conhecimento compartilhado.
              </p>
            </div>
            <div>
              <h4 className="font-serif font-bold text-xl mb-6">Links Rápidos</h4>
              <ul className="space-y-4 text-brand-earth/60 text-sm">
                <li><a href="#" className="hover:text-white transition-colors">Sobre Nós</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Mapa Global</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Semente Pro</a></li>
                <li><a href="#" className="hover:text-white transition-colors">API para Empresas</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-serif font-bold text-xl mb-6">Newsletter</h4>
              <p className="text-xs text-brand-earth/60 mb-4">Receba guias de cultivo e receitas naturais.</p>
              <div className="flex gap-2">
                <input 
                  type="email" 
                  placeholder="Seu e-mail" 
                  className="bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-sm focus:outline-none flex-1"
                />
                <button className="bg-white text-brand-green p-2 rounded-lg">
                  <ArrowRight size={20} />
                </button>
              </div>
            </div>
          </div>
          <div className="pt-12 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-6">
            <p className="text-xs text-brand-earth/40">© 2024 Semente App. Todos os direitos reservados.</p>
            <div className="flex gap-6 text-xs text-brand-earth/40">
              <a href="#" className="hover:text-white">Privacidade</a>
              <a href="#" className="hover:text-white">Termos de Uso</a>
              <a href="#" className="hover:text-white">Contato</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

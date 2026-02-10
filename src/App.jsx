import React, { useState, useEffect, useRef } from 'react';
import { Phone, PhoneOff, History, DollarSign, Calculator, Save, Trash2, Filter, Edit3, XCircle, AlertTriangle } from 'lucide-react';

export default function App() {
  // --- ESTADOS Y PERSISTENCIA ---

  const [ratePerMinute, setRatePerMinute] = useState(() => {
    try {
      const saved = localStorage.getItem('callTimerRate');
      return saved ? parseFloat(saved) : 0.25;
    } catch (e) { return 0.25; }
  });

  const [isEditingRate, setIsEditingRate] = useState(false);
  const [tempRate, setTempRate] = useState(ratePerMinute);

  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('callTimerHistory');
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });

  // Estados de la llamada actual
  const [isActive, setIsActive] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [currentCost, setCurrentCost] = useState(0);

  // Estados del cobro
  const [showCheckout, setShowCheckout] = useState(false);
  const [cashReceived, setCashReceived] = useState('');
  const [change, setChange] = useState(0);

  // Estados de Filtro
  const [filterDate, setFilterDate] = useState('');

  // Estados para Modales de Confirmación (Reemplazo de window.confirm)
  const [itemToDelete, setItemToDelete] = useState(null); // ID del item a borrar
  const [showClearModal, setShowClearModal] = useState(false); // Modal de borrar todo

  const timerRef = useRef(null);

  // --- EFECTOS (Persistencia y Timer) ---

  useEffect(() => {
    localStorage.setItem('callTimerHistory', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('callTimerRate', ratePerMinute.toString());
  }, [ratePerMinute]);

  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setSeconds((prev) => {
          const newSeconds = prev + 1;
          const cost = (newSeconds / 60) * ratePerMinute;
          setCurrentCost(cost);
          return newSeconds;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isActive, ratePerMinute]);

  // --- FUNCIONES AUXILIARES ---

  const formatTime = (totalSeconds) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const formatDateForDisplay = (isoString) => {
    return new Date(isoString).toLocaleString('es-ES', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  };

  // --- LÓGICA DE NEGOCIO ---

  const saveNewRate = () => {
    const newRate = parseFloat(tempRate);
    if (!isNaN(newRate) && newRate >= 0) {
      setRatePerMinute(newRate);
      setIsEditingRate(false);
    }
  };

  const startCall = () => {
    setSeconds(0);
    setCurrentCost(0);
    setIsActive(true);
    setShowCheckout(false);
    setCashReceived('');
    setChange(0);
  };

  const stopAndCharge = () => {
    setIsActive(false);
    setShowCheckout(true);
  };

  const handleCashInput = (e) => {
    const value = e.target.value;
    setCashReceived(value);
    const cash = parseFloat(value);
    if (!isNaN(cash)) {
      setChange(cash - currentCost);
    } else {
      setChange(0);
    }
  };

  const finalizeTransaction = () => {
    const maxId = history.reduce((max, item) => (item.id > max ? item.id : max), 0);
    
    const newEntry = {
      id: maxId + 1,
      timestamp: new Date().toISOString(),
      duration: formatTime(seconds),
      cost: currentCost,
      rateApplied: ratePerMinute
    };

    setHistory([newEntry, ...history]);
    setShowCheckout(false);
    setSeconds(0);
    setCurrentCost(0);
  };

  // --- GESTIÓN DE HISTORIAL (Sin window.confirm) ---

  // 1. Iniciar borrado de un item
  const initiateDelete = (id) => {
    setItemToDelete(id);
  };

  // 2. Confirmar borrado de un item
  const confirmDelete = () => {
    if (itemToDelete !== null) {
      setHistory(history.filter(item => item.id !== itemToDelete));
      setItemToDelete(null);
    }
  };

  // 3. Confirmar borrado total
  const confirmClearAll = () => {
    setHistory([]);
    localStorage.removeItem('callTimerHistory');
    setShowClearModal(false);
  };

  // Filtrado de datos
  const filteredHistory = history.filter(item => {
    if (!filterDate) return true;
    return item.timestamp.startsWith(filterDate);
  });

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8 font-sans text-slate-800 relative">
      
      {/* --- MODALES DE CONFIRMACIÓN --- */}
      
      {/* Modal Borrar Uno */}
      {itemToDelete !== null && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold text-slate-800 mb-2">¿Eliminar registro?</h3>
            <p className="text-slate-600 mb-6">Esta acción eliminará la llamada #{itemToDelete} del historial.</p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setItemToDelete(null)}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium"
              >
                Cancelar
              </button>
              <button 
                onClick={confirmDelete}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Borrar Todo */}
      {showClearModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full border-l-4 border-red-500">
            <div className="flex items-center gap-3 mb-4 text-red-600">
              <AlertTriangle size={24} />
              <h3 className="text-xl font-bold">¿Borrar todo el historial?</h3>
            </div>
            <p className="text-slate-600 mb-6">Esta acción es irreversible. Se eliminarán todas las llamadas registradas y no podrán recuperarse.</p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setShowClearModal(false)}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium"
              >
                Cancelar
              </button>
              <button 
                onClick={confirmClearAll}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold shadow-lg shadow-red-200"
              >
                Sí, Borrar Todo
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Header Configurable */}
        <header className="bg-white rounded-xl shadow-sm p-4 md:p-6 flex flex-col md:flex-row justify-between items-center border-l-4 border-blue-600 gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 text-slate-800">
              <Phone className="text-blue-600" /> Tarifador Pro
            </h1>
            <p className="text-slate-500 text-sm mt-1">Sistema de Control de Llamadas</p>
          </div>
          
          <div className="flex items-center gap-3 bg-blue-50 px-4 py-3 rounded-lg border border-blue-100">
            <div className="flex flex-col">
              <span className="text-xs text-blue-600 font-semibold uppercase tracking-wider">Tarifa por Minuto</span>
              {isEditingRate ? (
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-lg font-bold text-blue-800">$</span>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={tempRate}
                    onChange={(e) => setTempRate(e.target.value)}
                    className="w-20 p-1 text-lg font-bold text-blue-800 border-b-2 border-blue-500 bg-transparent focus:outline-none"
                    autoFocus
                  />
                  <button onClick={saveNewRate} className="bg-green-500 text-white p-1 rounded hover:bg-green-600"><Save size={16}/></button>
                  <button onClick={() => setIsEditingRate(false)} className="bg-red-400 text-white p-1 rounded hover:bg-red-500"><XCircle size={16}/></button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xl font-bold text-blue-800">{formatCurrency(ratePerMinute)}</span>
                  <button 
                    onClick={() => { setTempRate(ratePerMinute); setIsEditingRate(true); }}
                    className="text-slate-400 hover:text-blue-600 transition-colors"
                    title="Editar tarifa"
                  >
                    <Edit3 size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Panel Principal (Timer) */}
          <div className="bg-white rounded-xl shadow-lg p-8 flex flex-col justify-center items-center relative overflow-hidden">
            {isActive && <div className="absolute top-0 w-full h-1 bg-green-500 animate-pulse"></div>}
            
            <div className="text-center w-full mb-8">
              <div className="text-slate-400 font-medium mb-2 uppercase tracking-wide text-xs">Tiempo en curso</div>
              <div className={`text-7xl font-mono font-bold tabular-nums tracking-tight ${isActive ? 'text-slate-800' : 'text-slate-300'}`}>
                {formatTime(seconds)}
              </div>
            </div>

            <div className="text-center w-full mb-8 bg-slate-50 p-6 rounded-2xl border border-slate-100">
              <div className="text-slate-400 font-medium mb-1 uppercase tracking-wide text-xs">Costo Actual</div>
              <div className="text-5xl font-bold text-green-600">
                {formatCurrency(currentCost)}
              </div>
            </div>

            <div className="flex gap-4 w-full">
              {!isActive && !showCheckout ? (
                <button 
                  onClick={startCall}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white py-4 rounded-xl text-lg font-bold shadow-lg shadow-green-200 transition-all flex items-center justify-center gap-2 active:scale-95"
                >
                  <Phone size={24} /> Iniciar
                </button>
              ) : (
                <button 
                  onClick={stopAndCharge}
                  disabled={showCheckout}
                  className={`flex-1 py-4 rounded-xl text-lg font-bold shadow-lg transition-all flex items-center justify-center gap-2 ${showCheckout ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-red-500 hover:bg-red-600 text-white shadow-red-200 active:scale-95'}`}
                >
                  <PhoneOff size={24} /> Cobrar
                </button>
              )}
            </div>
          </div>

          {/* Panel de Cobro */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200 flex flex-col">
            <div className="flex items-center gap-2 mb-6 text-slate-800 border-b pb-4">
              <Calculator className="text-indigo-600" />
              <h2 className="text-xl font-bold">Caja / Cobro</h2>
            </div>

            {showCheckout ? (
              <div className="flex-1 flex flex-col justify-between animate-fadeIn">
                <div className="space-y-6">
                  <div className="flex justify-between items-end">
                    <span className="text-slate-600 text-lg">Total a Pagar:</span>
                    <span className="font-bold text-4xl text-slate-800">{formatCurrency(currentCost)}</span>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-slate-700">Efectivo Recibido</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <DollarSign className="h-5 w-5 text-slate-400" />
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        autoFocus
                        value={cashReceived}
                        onChange={handleCashInput}
                        className="block w-full pl-10 pr-4 py-4 border-2 border-indigo-100 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-2xl font-bold text-slate-800 bg-indigo-50"
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  <div className={`p-4 rounded-lg border flex justify-between items-center transition-colors ${change < 0 ? 'bg-red-50 border-red-100 text-red-700' : 'bg-green-50 border-green-100 text-green-800'}`}>
                    <span className="font-semibold text-lg">Su Vuelto:</span>
                    <span className="font-bold text-3xl">{formatCurrency(change < 0 ? 0 : change)}</span>
                  </div>
                </div>

                <button 
                  onClick={finalizeTransaction}
                  disabled={!cashReceived || change < 0}
                  className="w-full mt-6 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white py-4 rounded-lg font-bold text-lg flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 transition-all active:scale-95"
                >
                  <Save size={20} /> Guardar Venta
                </button>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-300 space-y-3">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center border border-slate-100">
                  <DollarSign size={40} />
                </div>
                <p className="text-center font-medium">Esperando finalizar llamada...</p>
              </div>
            )}
          </div>
        </div>

        {/* Historial Avanzado */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-slate-200">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row justify-between items-center gap-4">
            <h3 className="font-bold text-slate-700 flex items-center gap-2 text-lg">
              <History size={20} /> Historial de Ventas
            </h3>
            
            <div className="flex items-center gap-3 w-full md:w-auto">
              {/* Filtro de Fecha */}
              <div className="relative flex items-center">
                <Filter className="absolute left-3 text-slate-400 w-4 h-4" />
                <input 
                  type="date" 
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-slate-600"
                />
                {filterDate && (
                  <button onClick={() => setFilterDate('')} className="ml-2 text-xs text-blue-600 hover:underline">Ver todo</button>
                )}
              </div>

              {history.length > 0 && (
                <button 
                  onClick={() => setShowClearModal(true)}
                  className="ml-auto bg-white border border-red-200 text-red-500 hover:bg-red-50 hover:text-red-700 px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors"
                >
                  <Trash2 size={14} /> Borrar Todo
                </button>
              )}
            </div>
          </div>
          
          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
                <tr className="text-slate-500 uppercase tracking-wider text-xs">
                  <th className="px-6 py-3 font-semibold">ID</th>
                  <th className="px-6 py-3 font-semibold">Fecha</th>
                  <th className="px-6 py-3 font-semibold">Duración</th>
                  <th className="px-6 py-3 font-semibold">Tarifa</th>
                  <th className="px-6 py-3 font-semibold text-right">Total</th>
                  <th className="px-6 py-3 font-semibold text-center">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-slate-400">
                      {filterDate ? 'No hay llamadas en esta fecha.' : 'El historial está vacío.'}
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((call) => (
                    <tr key={call.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-6 py-4 font-mono font-medium text-slate-500">#{call.id}</td>
                      <td className="px-6 py-4 text-slate-700 whitespace-nowrap">
                        {formatDateForDisplay(call.timestamp)}
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-semibold font-mono">
                          {call.duration}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-500 text-xs">
                        {formatCurrency(call.rateApplied)}/min
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-green-600 text-base">
                        {formatCurrency(call.cost)}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button 
                          onClick={() => initiateDelete(call.id)}
                          className="text-slate-300 hover:text-red-500 transition-colors p-2 rounded-full hover:bg-red-50"
                          title="Eliminar registro"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="bg-slate-50 p-3 text-xs text-center text-slate-400 border-t border-slate-200">
            Mostrando {filteredHistory.length} de {history.length} registros guardados en base de datos local.
          </div>
        </div>

      </div>
    </div>
  );
}
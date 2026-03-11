/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Calculator, 
  Info, 
  Zap, 
  Monitor, 
  Wifi, 
  Cpu, 
  BookOpen, 
  Plus, 
  Trash2, 
  ArrowRightLeft,
  HelpCircle,
  Download,
  Users,
  GraduationCap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const UPS_SIZES = [400, 500, 600, 700, 800, 1000, 1500, 2000];

interface Device {
  id: string;
  name: string;
  watts: number;
}

interface Student {
  nie: string;
  name: string;
  code: string;
}

type Mode = 'W_TO_VA' | 'VA_TO_W';

// INTI Visual Identity Colors
const INTI_COLORS = {
  primary: '#003366', // Navy Blue
  secondary: '#FFFFFF',
  accent: '#0056b3',
  text: '#1e293b'
};

export default function App() {
  const [mode, setMode] = useState<Mode>('W_TO_VA');
  const [watts, setWatts] = useState<string>('');
  const [vaInput, setVaInput] = useState<string>('');
  const [pf, setPf] = useState<string>('0.6');
  const [devices, setDevices] = useState<Device[]>([]);
  const [newDeviceName, setNewDeviceName] = useState('');
  const [newDeviceWatts, setNewDeviceWatts] = useState('');
  
  // Student Data (5 students)
  const [students, setStudents] = useState<Student[]>(
    Array(5).fill({ nie: '', name: '', code: '' })
  );

  const [result, setResult] = useState<{
    input: number;
    output: number;
    recommended?: number;
    mode: Mode;
  } | null>(null);
  
  const [showExplanation, setShowExplanation] = useState(false);
  const [showPFTable, setShowPFTable] = useState(false);

  const totalDeviceWatts = useMemo(() => {
    return devices.reduce((sum, dev) => sum + dev.watts, 0);
  }, [devices]);

  const handleStudentChange = (index: number, field: keyof Student, value: string) => {
    const updated = [...students];
    updated[index] = { ...updated[index], [field]: value };
    setStudents(updated);
  };

  const addDevice = () => {
    if (!newDeviceName || !newDeviceWatts) return;
    const w = parseFloat(newDeviceWatts);
    if (isNaN(w) || w <= 0) return;

    const newDevice: Device = {
      id: crypto.randomUUID(),
      name: newDeviceName,
      watts: w
    };

    setDevices([...devices, newDevice]);
    setNewDeviceName('');
    setNewDeviceWatts('');
    if (mode === 'W_TO_VA') {
      setWatts((totalDeviceWatts + w).toString());
    }
  };

  const removeDevice = (id: string) => {
    const updated = devices.filter(d => d.id !== id);
    setDevices(updated);
    if (mode === 'W_TO_VA') {
      const newTotal = updated.reduce((sum, dev) => sum + dev.watts, 0);
      setWatts(newTotal > 0 ? newTotal.toString() : '');
    }
  };

  const calculate = () => {
    const f = parseFloat(pf);
    if (isNaN(f) || f <= 0 || f > 1) {
      alert('El factor de potencia debe estar entre 0.1 y 1.0.');
      return;
    }

    if (mode === 'W_TO_VA') {
      const w = parseFloat(watts);
      if (isNaN(w) || w <= 0) {
        alert('Por favor, ingresa un consumo válido en Watts.');
        return;
      }
      const va = w / f;
      const recommended = UPS_SIZES.find(size => size >= va) || UPS_SIZES[UPS_SIZES.length - 1];
      setResult({ input: w, output: Math.round(va), recommended, mode });
    } else {
      const va = parseFloat(vaInput);
      if (isNaN(va) || va <= 0) {
        alert('Por favor, ingresa una capacidad válida en VA.');
        return;
      }
      const w = va * f;
      setResult({ input: va, output: Math.round(w), mode });
    }
  };

  const clearAll = () => {
    if (confirm('¿Estás seguro de que deseas limpiar todos los datos?')) {
      setWatts('');
      setVaInput('');
      setDevices([]);
      setResult(null);
      setStudents(Array(5).fill({ nie: '', name: '', code: '' }));
    }
  };

  const exportPDF = () => {
    if (!result) {
      alert('Primero realiza un cálculo para exportar.');
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header
    doc.setFillColor(0, 51, 102); // Navy Blue
    doc.rect(0, 0, pageWidth, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text('INSTITUTO NACIONAL TÉCNICO INDUSTRIAL', pageWidth / 2, 20, { align: 'center' });
    doc.setFontSize(14);
    doc.text('REPORTE TÉCNICO DE DIMENSIONAMIENTO DE UPS - ITSI', pageWidth / 2, 30, { align: 'center' });

    // Student Info Table
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.text('DATOS DEL GRUPO:', 14, 50);
    
    const studentData = students
      .filter(s => s.name || s.nie || s.code)
      .map((s, i) => [i + 1, s.nie || '-', s.name || '-', s.code || '-']);

    autoTable(doc, {
      startY: 55,
      head: [['#', 'NIE', 'Nombre Completo', 'Código']],
      body: studentData.length > 0 ? studentData : [['-', '-', 'No ingresado', 'ITSI']],
      theme: 'grid',
      headStyles: { fillColor: [0, 51, 102] }
    });

    // Calculation Results
    const currentY = (doc as any).lastAutoTable.finalY + 15;
    doc.setFontSize(12);
    doc.setTextColor(0, 51, 102);
    doc.text('RESULTADOS DEL CÁLCULO:', 14, currentY);
    
    const calcData = [
      ['Modo de Cálculo', mode === 'W_TO_VA' ? 'Watts a VA (Dimensionamiento)' : 'VA a Watts (Capacidad Real)'],
      ['Fórmula Utilizada', mode === 'W_TO_VA' ? 'VA = Watts / FP' : 'Watts = VA × FP'],
      ['Valor de Entrada', `${result.input} ${mode === 'W_TO_VA' ? 'W' : 'VA'}`],
      ['Factor de Potencia (FP)', pf],
      ['Resultado Final', `${result.output} ${mode === 'W_TO_VA' ? 'VA' : 'W'}`],
    ];

    if (result.recommended) {
      calcData.push(['UPS Comercial Recomendado', `${result.recommended} VA`]);
    }

    autoTable(doc, {
      startY: currentY + 5,
      body: calcData,
      theme: 'striped',
      styles: { fontSize: 10 },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 70 } }
    });

    // Device List
    if (devices.length > 0) {
      const deviceY = (doc as any).lastAutoTable.finalY + 15;
      doc.setTextColor(0, 51, 102);
      doc.text('INVENTARIO DE EQUIPOS DETALLADO:', 14, deviceY);
      autoTable(doc, {
        startY: deviceY + 5,
        head: [['Equipo', 'Consumo (W)']],
        body: devices.map(d => [d.name, `${d.watts} W`]),
        theme: 'grid',
        headStyles: { fillColor: [0, 86, 179] }
      });
      
      doc.setFontSize(10);
      doc.text(`Consumo Total: ${totalDeviceWatts} W`, 14, (doc as any).lastAutoTable.finalY + 7);
    }

    // Signatures
    const finalY = (doc as any).lastAutoTable.finalY + 35;
    doc.setDrawColor(200, 200, 200);
    doc.line(30, finalY, 90, finalY);
    doc.line(120, finalY, 180, finalY);
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text('Firma del Estudiante', 60, finalY + 5, { align: 'center' });
    doc.text('Sello / Firma del Instructor', 150, finalY + 5, { align: 'center' });

    // Footer / Notes
    doc.setFontSize(8);
    doc.text('Este documento es un reporte técnico generado por el Simulador de UPS de la Especialidad ITSI - INTI.', pageWidth / 2, 285, { align: 'center' });
    doc.text(`Generado el: ${new Date().toLocaleString()}`, pageWidth / 2, 290, { align: 'center' });

    doc.save(`Reporte_UPS_ITSI_${Date.now()}.pdf`);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-blue-100 pb-20">
      {/* Header INTI Style */}
      <header className="bg-[#003366] text-white py-12 px-4 shadow-lg border-b-4 border-blue-400">
        <div className="max-w-5xl mx-auto text-center">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-center mb-4"
          >
            <div className="p-4 bg-white rounded-full shadow-xl">
              <GraduationCap className="w-10 h-10 text-[#003366]" />
            </div>
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-3xl md:text-5xl font-black tracking-tight mb-2 uppercase"
          >
            INTI - Simulador de Cálculo de UPS
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-blue-200 text-lg md:text-xl font-medium"
          >
            Especialidad ITSI - Herramienta de Dimensionamiento Eléctrico
          </motion.p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12 -mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Group Info & Inputs */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Student Table Section */}
            <section className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-[#003366]">
                <Users className="w-6 h-6" />
                Información del Grupo (ITSI)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-[#003366] uppercase text-xs font-bold">
                      <th className="p-3 border border-slate-200 w-12 text-center">#</th>
                      <th className="p-3 border border-slate-200">NIE</th>
                      <th className="p-3 border border-slate-200">Nombre Completo</th>
                      <th className="p-3 border border-slate-200 w-24 text-center">Código</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="p-2 border border-slate-200 text-center font-bold text-slate-400">{idx + 1}</td>
                        <td className="p-2 border border-slate-200">
                          <input 
                            type="text" 
                            className="w-full p-2 bg-transparent outline-none focus:ring-1 focus:ring-blue-400 rounded"
                            placeholder="NIE..."
                            value={student.nie}
                            onChange={(e) => handleStudentChange(idx, 'nie', e.target.value)}
                          />
                        </td>
                        <td className="p-2 border border-slate-200">
                          <input 
                            type="text" 
                            className="w-full p-2 bg-transparent outline-none focus:ring-1 focus:ring-blue-400 rounded"
                            placeholder="Nombre..."
                            value={student.name}
                            onChange={(e) => handleStudentChange(idx, 'name', e.target.value)}
                          />
                        </td>
                        <td className="p-2 border border-slate-200">
                          <input 
                            type="text" 
                            className="w-full p-2 bg-transparent outline-none focus:ring-1 focus:ring-blue-400 rounded font-mono font-bold text-blue-600"
                            placeholder="Código..."
                            value={student.code}
                            onChange={(e) => handleStudentChange(idx, 'code', e.target.value)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Mode Selector & Actions */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="flex p-1 bg-slate-200 rounded-2xl w-fit">
                <button 
                  onClick={() => { setMode('W_TO_VA'); setResult(null); }}
                  className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${mode === 'W_TO_VA' ? 'bg-[#003366] text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Watts a VA
                </button>
                <button 
                  onClick={() => { setMode('VA_TO_W'); setResult(null); }}
                  className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${mode === 'VA_TO_W' ? 'bg-[#003366] text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  VA a Watts
                </button>
              </div>
              
              <button 
                onClick={clearAll}
                className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1 px-4 py-2 border border-red-100 rounded-xl hover:bg-red-50 transition-all"
              >
                <Trash2 className="w-3 h-3" />
                Limpiar Todo
              </button>
            </div>

            {/* Device List Section (Only for W_TO_VA) */}
            {mode === 'W_TO_VA' && (
              <section className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200">
                <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-[#003366]">
                  <Monitor className="w-5 h-5" />
                  Inventario de Equipos
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-6">
                  <div className="md:col-span-7">
                    <input
                      type="text"
                      placeholder="Nombre del equipo (ej: Servidor)"
                      value={newDeviceName}
                      onChange={(e) => setNewDeviceName(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div className="md:col-span-3 relative">
                    <input
                      type="number"
                      placeholder="Watts"
                      value={newDeviceWatts}
                      onChange={(e) => setNewDeviceWatts(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">W</span>
                  </div>
                  <button 
                    onClick={addDevice}
                    className="md:col-span-2 bg-[#003366] text-white rounded-xl flex items-center justify-center hover:bg-blue-800 transition-colors"
                  >
                    <Plus className="w-6 h-6" />
                  </button>
                </div>

                <div className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                  <AnimatePresence initial={false}>
                    {devices.map((device) => (
                      <motion.div 
                        key={device.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group"
                      >
                        <div className="flex items-center gap-4">
                          <div className="p-2 bg-white rounded-lg shadow-sm">
                            <Cpu className="w-4 h-4 text-blue-500" />
                          </div>
                          <span className="font-medium text-slate-700">{device.name}</span>
                        </div>
                        <div className="flex items-center gap-6">
                          <span className="font-mono font-bold text-slate-900">{device.watts} W</span>
                          <button 
                            onClick={() => removeDevice(device.id)}
                            className="text-slate-300 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {devices.length === 0 && (
                    <div className="text-center py-8 text-slate-400 border-2 border-dashed border-slate-100 rounded-3xl">
                      No hay equipos agregados.
                    </div>
                  )}
                </div>

                {devices.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-slate-100 flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Consumo Total Acumulado:</span>
                    <span className="text-2xl font-mono font-bold text-[#003366]">{totalDeviceWatts} W</span>
                  </div>
                )}
              </section>
            )}

            {/* Calculation Section */}
            <section className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-[#003366]">
                <Calculator className="w-5 h-5" />
                {mode === 'W_TO_VA' ? 'Cálculo de Capacidad (VA)' : 'Cálculo de Potencia Real (Watts)'}
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2 uppercase tracking-wide">
                    {mode === 'W_TO_VA' ? 'Consumo Total (Watts)' : 'Capacidad del UPS (VA)'}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      value={mode === 'W_TO_VA' ? watts : vaInput}
                      onChange={(e) => mode === 'W_TO_VA' ? setWatts(e.target.value) : setVaInput(e.target.value)}
                      placeholder={mode === 'W_TO_VA' ? "Ej: 250" : "Ej: 1000"}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#003366] outline-none transition-all text-lg font-mono"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                      {mode === 'W_TO_VA' ? 'W' : 'VA'}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-medium text-slate-700 uppercase tracking-wide">
                      Factor de Potencia (FP)
                    </label>
                    <button 
                      onClick={() => setShowPFTable(!showPFTable)}
                      className="text-[10px] font-bold text-blue-600 hover:underline"
                    >
                      Ver tabla de referencia
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="1"
                      value={pf}
                      onChange={(e) => setPf(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#003366] outline-none transition-all text-lg font-mono"
                    />
                    <HelpCircle className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 w-5 h-5" />
                  </div>
                  
                  <AnimatePresence>
                    {showPFTable && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="mt-4 overflow-hidden"
                      >
                        <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 text-[11px]">
                          <p className="font-bold text-blue-800 mb-2 uppercase">FP Típicos por Equipo:</p>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                            <div className="flex justify-between border-b border-blue-100 pb-1">
                              <span>UPS Básico (Standby)</span>
                              <span className="font-bold">0.6</span>
                            </div>
                            <div className="flex justify-between border-b border-blue-100 pb-1">
                              <span>UPS Profesional (Line-Int)</span>
                              <span className="font-bold">0.7 - 0.8</span>
                            </div>
                            <div className="flex justify-between border-b border-blue-100 pb-1">
                              <span>UPS Online / Servidores</span>
                              <span className="font-bold">0.9 - 1.0</span>
                            </div>
                            <div className="flex justify-between border-b border-blue-100 pb-1">
                              <span>Cargas Inductivas</span>
                              <span className="font-bold">0.4 - 0.5</span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <button
                onClick={calculate}
                className="w-full mt-8 bg-[#003366] hover:bg-blue-900 text-white font-bold py-4 rounded-xl shadow-lg transition-all transform active:scale-[0.98] flex items-center justify-center gap-2 text-lg uppercase tracking-widest"
              >
                <Zap className="w-5 h-5" />
                {mode === 'W_TO_VA' ? 'Calcular Capacidad' : 'Calcular Watts'}
              </button>
            </section>

            {/* Results Section */}
            <AnimatePresence>
              {result && (
                <motion.section
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-slate-900 text-white rounded-3xl p-8 shadow-2xl overflow-hidden relative border-t-4 border-blue-500"
                >
                  <div className="absolute top-0 right-0 p-8 opacity-10">
                    <Zap className="w-32 h-32" />
                  </div>
                  
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 relative z-10 gap-4">
                      <h2 className="text-2xl font-bold">Resultados del Análisis</h2>
                      <div className="flex flex-wrap gap-3">
                        <button 
                          onClick={() => window.print()}
                          className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white px-6 py-2 rounded-xl font-bold transition-all shadow-lg"
                        >
                          <Calculator className="w-4 h-4" />
                          Imprimir Pantalla
                        </button>
                        <button 
                          onClick={exportPDF}
                          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-xl font-bold transition-all shadow-lg"
                        >
                          <Download className="w-4 h-4" />
                          Descargar Reporte PDF
                        </button>
                      </div>
                    </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
                    <div className="bg-white/10 p-6 rounded-2xl backdrop-blur-sm border border-white/10">
                      <p className="text-slate-400 text-xs uppercase tracking-wider font-bold mb-1">
                        {mode === 'W_TO_VA' ? 'Entrada (Watts)' : 'Entrada (VA)'}
                      </p>
                      <p className="text-3xl font-mono">{result.input} <span className="text-lg">{mode === 'W_TO_VA' ? 'W' : 'VA'}</span></p>
                    </div>
                    <div className="bg-white/10 p-6 rounded-2xl backdrop-blur-sm border border-white/10">
                      <p className="text-slate-400 text-xs uppercase tracking-wider font-bold mb-1">
                        {mode === 'W_TO_VA' ? 'Conversión (VA)' : 'Conversión (Watts)'}
                      </p>
                      <p className="text-3xl font-mono text-blue-400">{result.output} <span className="text-lg">{mode === 'W_TO_VA' ? 'VA' : 'W'}</span></p>
                    </div>
                    {mode === 'W_TO_VA' && (
                      <div className="bg-blue-600 p-6 rounded-2xl shadow-xl shadow-blue-900/40 border border-blue-400/30">
                        <p className="text-blue-100 text-xs uppercase tracking-wider font-bold mb-1">UPS Recomendado</p>
                        <p className="text-3xl font-mono font-bold">{result.recommended} <span className="text-lg">VA</span></p>
                      </div>
                    )}
                    {mode === 'VA_TO_W' && (
                      <div className="bg-emerald-600 p-6 rounded-2xl shadow-xl shadow-emerald-900/40 border border-emerald-400/30">
                        <p className="text-emerald-100 text-xs uppercase tracking-wider font-bold mb-1">Carga Máxima Real</p>
                        <p className="text-3xl font-mono font-bold">{result.output} <span className="text-lg">W</span></p>
                      </div>
                    )}
                  </div>

                  <div className="mt-8 p-4 bg-white/5 rounded-xl border border-white/5 flex gap-3 items-start relative z-10">
                    <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                    <p className="text-sm text-slate-300 leading-relaxed italic">
                      {mode === 'W_TO_VA' 
                        ? "Recuerda: El UPS debe ser capaz de manejar la potencia aparente (VA), que siempre es mayor o igual a la potencia real (W)."
                        : "Importante: Un UPS de 1000VA no soporta 1000W. La potencia real depende directamente del Factor de Potencia."}
                    </p>
                  </div>

                  <div className="mt-6 flex justify-center relative z-10">
                    <button 
                      onClick={() => setShowExplanation(!showExplanation)}
                      className="flex items-center gap-2 text-blue-400 hover:text-blue-300 font-medium transition-colors text-sm"
                    >
                      <BookOpen className="w-4 h-4" />
                      {showExplanation ? "Ocultar fundamentos técnicos" : "Mostrar fundamentos técnicos"}
                    </button>
                  </div>

                  <AnimatePresence>
                    {showExplanation && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-8 pt-8 border-t border-white/10 space-y-6">
                          <div>
                            <h3 className="font-bold text-blue-400 uppercase text-xs tracking-widest mb-3">¿Por qué se usa VA en lugar de Watts?</h3>
                            <p className="text-sm text-slate-300 leading-relaxed space-y-2">
                              Esta es la pregunta clave en electricidad. Los fabricantes usan VA (Potencia Aparente) porque:
                            </p>
                            <ul className="mt-2 space-y-3 text-sm text-slate-300 list-disc pl-5">
                              <li>
                                <span className="text-white font-medium">Límites Físicos:</span> Los componentes internos del UPS (cables, transformadores y circuitos) se calientan y limitan según el <span className="text-blue-300">Voltaje</span> y la <span className="text-blue-300">Corriente (Amperios)</span> que circula, sin importar cuánta de esa energía se convierta realmente en trabajo (Watts).
                              </li>
                              <li>
                                <span className="text-white font-medium">Potencia Reactiva:</span> Muchos equipos electrónicos tienen condensadores o bobinas que "devuelven" parte de la energía a la red. Esa energía fluye por los cables del UPS pero no se consume. Los VA miden el <span className="text-white">total de energía que fluye</span>, mientras que los Watts solo miden la que se consume.
                              </li>
                              <li>
                                <span className="text-white font-medium">Seguridad:</span> Si un UPS se clasificara solo en Watts, podrías sobrecargar sus componentes internos con equipos que tengan un factor de potencia muy bajo, incluso si no superas los Watts indicados.
                              </li>
                            </ul>
                            <div className="mt-4 p-3 bg-blue-900/30 rounded-xl border border-blue-500/20">
                              <p className="text-xs text-blue-200 italic">
                                💡 <span className="font-bold">Analogía de la Cerveza:</span> Los Watts son el líquido (lo que bebes/aprovechas). Los VA son el vaso completo, incluyendo la espuma. El UPS debe ser lo suficientemente grande para que quepa todo el vaso (líquido + espuma).
                              </p>
                            </div>
                          </div>

                          <div>
                            <h3 className="font-bold text-blue-400 uppercase text-xs tracking-widest mb-3">¿Cómo convertir VA a Watts?</h3>
                            <p className="text-sm text-slate-300 leading-relaxed">
                              Para saber cuántos Watts reales soporta un UPS, multiplicamos su capacidad en VA por su Factor de Potencia (FP).
                              <br/>
                              <code className="bg-black/30 px-3 py-2 rounded mt-2 inline-block font-mono text-blue-300">Watts = VA × FP</code>
                              <br/>
                              <span className="text-xs mt-2 block text-slate-400">Ejemplo: Un UPS de 1000 VA con FP de 0.6 soporta: 1000 × 0.6 = 600 Watts.</span>
                            </p>
                          </div>

                          <div>
                            <h3 className="font-bold text-blue-400 uppercase text-xs tracking-widest mb-3">¿De qué depende el Factor de Potencia (FP)?</h3>
                            <p className="text-sm text-slate-300 leading-relaxed">
                              El FP es una medida de la eficiencia con la que se utiliza la energía. Depende principalmente de:
                            </p>
                            <ul className="mt-2 space-y-2 text-sm text-slate-300 list-disc pl-5">
                              <li><span className="text-white font-medium">Diseño del UPS:</span> Los UPS más avanzados (Online) suelen tener un FP más alto (0.9 o 1.0) que los básicos (0.6).</li>
                              <li><span className="text-white font-medium">Tipo de Carga:</span> Equipos con motores o transformadores antiguos (cargas inductivas) suelen bajar el FP.</li>
                              <li><span className="text-white font-medium">Fuentes de Poder:</span> Las fuentes modernas con PFC (Power Factor Correction) ayudan a mantener un FP cercano a 1.</li>
                            </ul>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.section>
              )}
            </AnimatePresence>
          </div>

          {/* Right Column: Sidebar */}
          <aside className="lg:col-span-4 space-y-8">
            
            {/* Quick Reference Card */}
            <section className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-[#003366]">
                <ArrowRightLeft className="w-5 h-5" />
                Referencia Rápida
              </h3>
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-xs font-bold text-slate-400 uppercase mb-2">De Watts a VA</p>
                  <p className="text-sm font-medium text-slate-700">Se usa para saber qué UPS comprar.</p>
                  <p className="text-lg font-mono font-bold text-blue-600 mt-1">VA = W / FP</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-xs font-bold text-slate-400 uppercase mb-2">De VA a Watts</p>
                  <p className="text-sm font-medium text-slate-700">Se usa para saber cuánto aguanta un UPS.</p>
                  <p className="text-lg font-mono font-bold text-emerald-600 mt-1">W = VA × FP</p>
                </div>
              </div>
            </section>

            {/* Typical Values Card */}
            <section className="bg-slate-800 text-white rounded-3xl p-6 shadow-lg">
              <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-4">Consumos Típicos</h3>
              <div className="space-y-3">
                {[
                  { name: 'Laptop', w: '45-65W' },
                  { name: 'PC Oficina', w: '150-250W' },
                  { name: 'PC Gaming', w: '400-700W' },
                  { name: 'Monitor LED', w: '20-40W' },
                  { name: 'Router WiFi', w: '10-15W' },
                  { name: 'Consola Pro', w: '150-200W' }
                ].map(item => (
                  <div key={item.name} className="flex justify-between items-center text-sm border-b border-white/5 pb-2">
                    <span className="text-slate-300">{item.name}</span>
                    <span className="font-mono font-bold">{item.w}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Sizes Card */}
            <section className="bg-[#003366] text-white rounded-3xl p-6 shadow-xl shadow-blue-200">
              <h3 className="text-sm font-bold uppercase tracking-widest text-blue-100 mb-4">Estándares UPS</h3>
              <div className="grid grid-cols-2 gap-2">
                {UPS_SIZES.map(size => (
                  <div key={size} className="bg-white/10 border border-white/20 rounded-lg py-2 px-3 text-center text-xs font-mono font-bold">
                    {size} VA
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </main>

      <footer className="max-w-5xl mx-auto px-4 py-8 text-center text-slate-400 text-sm border-t border-slate-100">
        <p>© 2026 INTI - Especialidad ITSI • Simulador Educativo de UPS</p>
      </footer>
    </div>
  );
}

import { useMemo, useRef, useState } from 'react';
import {
  Scale, Camera, Trash2, TrendingUp, TrendingDown,
  Minus, Plus, ChevronDown, ChevronUp, ImageOff, X, Columns2, Ruler,
} from 'lucide-react';
import type { WeightEntry, ProgressPhoto, BodyMeasurement } from '../../../types';
import { useBodyData } from '../BodyDataContext';
import { toISODate, formatShortDate, fromISODate } from '../../../lib/date';
import { uid } from '../../../lib/id';
import { storageUsageKB } from '../../../lib/storage';
import WeightChart from '../components/WeightChart';
import MeasurementChart from '../components/MeasurementChart';
import { MEASUREMENT_FIELDS, buildMeasurementLabel, hasAnyMeasurement, type MeasurementField } from '../constants';
import { useT } from '../../../i18n/I18nContext';

// ─── Página principal de seguimiento corporal ─────────────────────────────────
export default function BodyTracking() {
  const t = useT();
  const MEASUREMENT_LABEL = useMemo(() => buildMeasurementLabel(t), [t]);
  const { weightEntries, setWeightEntries, photos, setPhotos, measurements, setMeasurements } = useBodyData();

  const sorted = useMemo(
    () => [...weightEntries].sort((a, b) => a.date.localeCompare(b.date)),
    [weightEntries],
  );

  const latest = sorted.at(-1);
  const previous = sorted.at(-2);

  const delta = latest && previous
    ? +(latest.weightKg - previous.weightKg).toFixed(2)
    : null;

  // ─── Formulario de nuevo pesaje ───────────────────────────────────────────
  const [date,   setDate]   = useState(toISODate());
  const [weight, setWeight] = useState('');
  const [notes,  setNotes]  = useState('');

  function saveWeight() {
    const kg = parseFloat(weight);
    if (!kg || kg < 20 || kg > 300) return;
    // Si ya existe una entrada para esa fecha, la actualizamos.
    const existing = weightEntries.find(e => e.date === date);
    if (existing) {
      setWeightEntries(prev =>
        prev.map(e => e.date === date ? { ...e, weightKg: kg, notes: notes || undefined } : e)
      );
    } else {
      const entry: WeightEntry = { id: uid(), date, weightKg: kg, notes: notes || undefined };
      setWeightEntries(prev => [...prev, entry]);
    }
    setWeight('');
    setNotes('');
  }

  function deleteWeight(id: string) {
    if (!confirm(t('body.confirmDeleteWeight'))) return;
    setWeightEntries(prev => prev.filter(e => e.id !== id));
  }

  // ─── Fotos ────────────────────────────────────────────────────────────────
  const fileRef = useRef<HTMLInputElement>(null);
  const [photoDate, setPhotoDate] = useState(toISODate());
  const [photoNotes, setPhotoNotes] = useState('');
  const [viewPhoto, setViewPhoto] = useState<ProgressPhoto | null>(null);
  const [photosExpanded, setPhotosExpanded] = useState(true);
  const usedKB = storageUsageKB();

  // ─── Modo comparación (elegir 2 fotos y verlas lado a lado) ───────────────
  const [compareMode, setCompareMode] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showComparison, setShowComparison] = useState(false);

  function toggleCompareMode() {
    setCompareMode(m => !m);
    setCompareIds([]);
  }

  function togglePhotoForCompare(id: string) {
    setCompareIds(prev => {
      if (prev.includes(id)) return prev.filter(p => p !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  }

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Advertir si ya estamos cerca del límite de localStorage (~5 MB).
    if (usedKB > 4000) {
      alert(t('body.storageWarning'));
      e.target.value = '';
      return;
    }

    // FileReader lee el archivo y lo convierte a base64 de forma asíncrona.
    // Esto es lo que permite guardar la imagen en localStorage sin un servidor.
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;

      // Comprimir: si el archivo supera 800 KB, redimensionamos con canvas.
      if (file.size > 800_000) {
        compressImage(dataUrl, 0.75).then(compressed => {
          addPhoto(compressed);
        });
      } else {
        addPhoto(dataUrl);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function addPhoto(dataUrl: string) {
    const photo: ProgressPhoto = {
      id: uid(),
      date: photoDate,
      dataUrl,
      notes: photoNotes || undefined,
    };
    setPhotos(prev => [...prev, photo]);
    setPhotoNotes('');
  }

  function deletePhoto(id: string) {
    if (!confirm(t('body.confirmDeletePhoto'))) return;
    setPhotos(prev => prev.filter(p => p.id !== id));
    if (viewPhoto?.id === id) setViewPhoto(null);
  }

  const photosSorted = useMemo(
    () => [...photos].sort((a, b) => b.date.localeCompare(a.date)),
    [photos],
  );

  // ─── Medidas corporales ────────────────────────────────────────────────────
  const [measurementsExpanded, setMeasurementsExpanded] = useState(false);
  const [measurementDate, setMeasurementDate] = useState(toISODate());
  const emptyForm: Record<MeasurementField, string> = {
    waistCm: '', chestCm: '', hipCm: '', armCm: '', thighCm: '', neckCm: '',
  };
  const [measurementForm, setMeasurementForm] = useState(emptyForm);
  const [chartMetric, setChartMetric] = useState<MeasurementField>('waistCm');

  function setMeasurementField(field: MeasurementField, value: string) {
    setMeasurementForm(prev => ({ ...prev, [field]: value }));
  }

  function saveMeasurement() {
    const patch: Partial<BodyMeasurement> = {};
    let any = false;
    MEASUREMENT_FIELDS.forEach(f => {
      const raw = measurementForm[f].trim();
      if (raw === '') return;
      const num = parseFloat(raw);
      if (!isNaN(num) && num > 0) {
        patch[f] = num;
        any = true;
      }
    });
    if (!any) return;

    const existing = measurements.find(m => m.date === measurementDate);
    if (existing) {
      setMeasurements(prev => prev.map(m => m.id === existing.id ? { ...m, ...patch } : m));
    } else {
      setMeasurements(prev => [...prev, { id: uid(), date: measurementDate, ...patch }]);
    }
    setMeasurementForm(emptyForm);
  }

  function deleteMeasurement(id: string) {
    if (!confirm(t('body.confirmDeleteMeasurement'))) return;
    setMeasurements(prev => prev.filter(m => m.id !== id));
  }

  const measurementsSorted = useMemo(
    () => [...measurements].filter(hasAnyMeasurement).sort((a, b) => b.date.localeCompare(a.date)),
    [measurements],
  );

  const chartPoints = useMemo(() => {
    return measurements
      .filter(m => typeof m[chartMetric] === 'number')
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(m => ({ id: m.id, date: m.date, value: m[chartMetric] as number }));
  }, [measurements, chartMetric]);

  const lastChartPoint = chartPoints.at(-1);
  const prevChartPoint = chartPoints.at(-2);
  const chartDelta = lastChartPoint && prevChartPoint
    ? +(lastChartPoint.value - prevChartPoint.value).toFixed(1)
    : null;

  return (
    <div className="space-y-4 pb-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Scale size={22} className="text-cyan-400" />
        <h1 className="text-2xl font-bold">{t('body.title')}</h1>
      </div>

      {/* Resumen rápido */}
      {latest && (
        <div className="grid grid-cols-3 gap-2">
          <StatCard label={t('body.lastWeight')} value={t('body.weightKg', { value: latest.weightKg })} />
          <StatCard
            label={t('body.change')}
            value={
              delta === null ? '—'
              : delta === 0 ? t('body.changeZero')
              : t('body.changeValue', { value: `${delta > 0 ? '+' : ''}${delta}` })
            }
            icon={
              delta === null || delta === 0 ? <Minus size={14} className="text-slate-400" />
              : delta > 0 ? <TrendingUp size={14} className="text-red-400" />
              : <TrendingDown size={14} className="text-green-400" />
            }
            valueColor={
              delta === null || delta === 0 ? undefined
              : delta > 0 ? 'text-red-400'
              : 'text-green-400'
            }
          />
          <StatCard label={t('body.records')} value={String(weightEntries.length)} />
        </div>
      )}

      {/* Formulario nuevo pesaje */}
      <section className="bg-slate-800 border border-slate-700/40 rounded-2xl p-4 space-y-3">
        <h2 className="font-semibold text-sm">{t('body.registerWeight')}</h2>

        <div className="flex gap-2">
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="flex-1 bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 text-sm outline-none focus:border-cyan-500"
          />
          <div className="relative">
            <input
              type="number"
              inputMode="decimal"
              value={weight}
              onChange={e => setWeight(e.target.value)}
              placeholder={t('body.weightPlaceholder')}
              className="w-24 bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 text-sm text-center outline-none focus:border-cyan-500"
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-500">kg</span>
          </div>
        </div>

        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder={t('body.notesPlaceholder')}
          rows={2}
          className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 text-sm placeholder:text-slate-600 resize-none outline-none focus:border-slate-500"
        />

        <button
          onClick={saveWeight}
          disabled={!weight || parseFloat(weight) < 20}
          className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold py-2.5 rounded-xl disabled:opacity-50 transition-colors"
        >
          <Plus size={16} /> {t('body.saveWeight')}
        </button>
      </section>

      {/* Gráfica */}
      {sorted.length >= 2 && (
        <section className="bg-slate-800 border border-slate-700/40 rounded-2xl p-4">
          <h2 className="font-semibold text-sm mb-3">{t('body.weightEvolution')}</h2>
          <WeightChart entries={sorted} />
        </section>
      )}

      {/* Lista de pesajes */}
      {sorted.length > 0 && (
        <section className="bg-slate-800 border border-slate-700/40 rounded-2xl overflow-hidden">
          <h2 className="font-semibold text-sm px-4 py-3 border-b border-slate-700/40">
            {t('body.weighInHistory')}
          </h2>
          <ul className="divide-y divide-slate-700/30">
            {[...sorted].reverse().map((entry, i, arr) => {
              const prev = arr[i + 1];
              const d = prev ? +(entry.weightKg - prev.weightKg).toFixed(2) : null;
              return (
                <li key={entry.id} className="flex items-center justify-between px-4 py-3 gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold">{entry.weightKg} kg</span>
                      {d !== null && d !== 0 && (
                        <span className={`text-xs flex items-center gap-0.5 ${d > 0 ? 'text-red-400' : 'text-green-400'}`}>
                          {d > 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                          {d > 0 ? '+' : ''}{d}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">{formatShortDate(entry.date, t)}</div>
                    {entry.notes && (
                      <div className="text-xs text-slate-500 mt-1 italic">{entry.notes}</div>
                    )}
                  </div>
                  <button
                    onClick={() => deleteWeight(entry.id)}
                    className="p-2 text-slate-600 hover:text-red-400 transition-colors shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Sección de medidas corporales */}
      <section className="bg-slate-800 border border-slate-700/40 rounded-2xl overflow-hidden">
        <button
          onClick={() => setMeasurementsExpanded(e => !e)}
          className="w-full flex items-center justify-between px-4 py-3 border-b border-slate-700/40"
        >
          <div className="flex items-center gap-2">
            <Ruler size={16} className="text-slate-400" />
            <span className="font-semibold text-sm">{t('body.measurements')}</span>
            <span className="text-xs text-slate-500 bg-slate-700 rounded px-1.5 py-0.5">
              {measurementsSorted.length}
            </span>
          </div>
          {measurementsExpanded ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
        </button>

        {measurementsExpanded && (
          <div className="p-4 space-y-3">
            {/* Formulario */}
            <input
              type="date"
              value={measurementDate}
              onChange={e => setMeasurementDate(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 text-sm outline-none"
            />
            <div className="grid grid-cols-3 gap-2">
              {MEASUREMENT_FIELDS.map(field => (
                <div key={field} className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    value={measurementForm[field]}
                    onChange={e => setMeasurementField(field, e.target.value)}
                    placeholder={MEASUREMENT_LABEL[field]}
                    className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-2.5 py-2 text-sm text-center outline-none focus:border-cyan-500"
                  />
                  <span className="absolute -top-1.5 left-1.5 bg-slate-800 px-1 text-[9px] text-slate-500">
                    {MEASUREMENT_LABEL[field]}
                  </span>
                </div>
              ))}
            </div>
            <button
              onClick={saveMeasurement}
              className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold py-2.5 rounded-xl transition-colors"
            >
              <Plus size={16} /> {t('body.saveMeasurement')}
            </button>

            {/* Gráfica de la medida elegida */}
            {measurementsSorted.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <select
                    value={chartMetric}
                    onChange={e => setChartMetric(e.target.value as MeasurementField)}
                    className="bg-slate-900 border border-slate-700/60 rounded-xl px-2.5 py-1.5 text-xs outline-none"
                  >
                    {MEASUREMENT_FIELDS.map(f => (
                      <option key={f} value={f}>{MEASUREMENT_LABEL[f]}</option>
                    ))}
                  </select>
                  {lastChartPoint && (
                    <div className="text-right">
                      <span className="font-mono font-semibold text-sm">{lastChartPoint.value} cm</span>
                      {chartDelta !== null && chartDelta !== 0 && (
                        <span className={`ml-2 text-xs ${chartDelta > 0 ? 'text-red-400' : 'text-green-400'}`}>
                          {chartDelta > 0 ? '+' : ''}{chartDelta}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <MeasurementChart points={chartPoints} />
              </div>
            )}

            {/* Historial */}
            {measurementsSorted.length > 0 && (
              <ul className="divide-y divide-slate-700/30 -mx-4 px-4">
                {measurementsSorted.map(m => (
                  <li key={m.id} className="flex items-center justify-between py-2.5 gap-2">
                    <div className="min-w-0">
                      <div className="text-xs text-slate-400">{formatShortDate(m.date, t)}</div>
                      <div className="text-sm mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
                        {MEASUREMENT_FIELDS.filter(f => typeof m[f] === 'number').map(f => (
                          <span key={f} className="text-slate-300">
                            {MEASUREMENT_LABEL[f]}: <span className="font-mono">{m[f]}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => deleteMeasurement(m.id)}
                      className="p-2 text-slate-600 hover:text-red-400 transition-colors shrink-0"
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Sección de fotos */}
      <section className="bg-slate-800 border border-slate-700/40 rounded-2xl overflow-hidden">
        {/* Header de fotos */}
        <button
          onClick={() => setPhotosExpanded(e => !e)}
          className="w-full flex items-center justify-between px-4 py-3 border-b border-slate-700/40"
        >
          <div className="flex items-center gap-2">
            <Camera size={16} className="text-slate-400" />
            <span className="font-semibold text-sm">{t('body.progressPhotos')}</span>
            <span className="text-xs text-slate-500 bg-slate-700 rounded px-1.5 py-0.5">
              {photos.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-600">{t('body.storageUsage', { used: usedKB })}</span>
            {photosExpanded ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
          </div>
        </button>

        {photosExpanded && (
          <div className="p-4 space-y-3">
            {/* Upload */}
            <div className="flex gap-2">
              <input
                type="date"
                value={photoDate}
                onChange={e => setPhotoDate(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 text-sm outline-none"
              />
              <button
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 px-3 py-2 rounded-xl text-sm transition-colors"
              >
                <Camera size={15} /> {t('body.uploadPhoto')}
              </button>
            </div>
            <input
              type="file"
              ref={fileRef}
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handlePhotoUpload}
            />
            <input
              value={photoNotes}
              onChange={e => setPhotoNotes(e.target.value)}
              placeholder={t('body.photoNotesPlaceholder')}
              className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 text-sm outline-none"
            />

            {/* Modo comparación */}
            {photosSorted.length >= 2 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleCompareMode}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm transition-colors ${
                    compareMode
                      ? 'bg-cyan-500 text-slate-900 font-semibold'
                      : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                  }`}
                >
                  <Columns2 size={15} /> {compareMode ? t('body.compareCancel') : t('body.compareBtn')}
                </button>
                {compareMode && (
                  <button
                    onClick={() => setShowComparison(true)}
                    disabled={compareIds.length !== 2}
                    className="flex-1 bg-cyan-500 disabled:opacity-40 disabled:cursor-default text-slate-900 font-semibold py-2 rounded-xl text-sm transition-colors"
                  >
                    {t('body.compareView', { count: compareIds.length })}
                  </button>
                )}
              </div>
            )}
            {compareMode && (
              <p className="text-xs text-slate-500">{t('body.compareHint')}</p>
            )}

            {/* Galería en grid */}
            {photosSorted.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-slate-600">
                <ImageOff size={32} strokeWidth={1.5} />
                <span className="text-sm">{t('body.noPhotosYet')}</span>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {photosSorted.map(photo => {
                  const compareIdx = compareIds.indexOf(photo.id);
                  return (
                    <button
                      key={photo.id}
                      onClick={() => compareMode ? togglePhotoForCompare(photo.id) : setViewPhoto(photo)}
                      className="relative aspect-square rounded-xl overflow-hidden bg-slate-900 group"
                    >
                      <img
                        src={photo.dataUrl}
                        alt={t('body.progressAlt', { date: photo.date })}
                        className={`w-full h-full object-cover ${compareIdx !== -1 ? 'ring-2 ring-cyan-400' : ''}`}
                        loading="lazy"
                      />
                      {compareMode && compareIdx !== -1 && (
                        <span className="absolute top-1 right-1 w-5 h-5 bg-cyan-500 text-slate-900 rounded-full flex items-center justify-center text-[10px] font-bold">
                          {compareIdx + 1}
                        </span>
                      )}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent pt-4 pb-1 px-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="text-[10px] text-white">{formatShortDate(photo.date, t)}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Visor de foto ampliada */}
      {viewPhoto && (
        <PhotoViewer
          photo={viewPhoto}
          onClose={() => setViewPhoto(null)}
          onDelete={() => deletePhoto(viewPhoto.id)}
        />
      )}

      {/* Comparación lado a lado */}
      {showComparison && compareIds.length === 2 && (
        <ComparisonViewer
          photos={compareIds
            .map(id => photos.find(p => p.id === id))
            .filter((p): p is ProgressPhoto => !!p)
            .sort((a, b) => a.date.localeCompare(b.date))}
          onClose={() => setShowComparison(false)}
        />
      )}
    </div>
  );
}

// ─── Componentes auxiliares ───────────────────────────────────────────────────

function StatCard({ label, value, icon, valueColor }: {
  label: string;
  value: string;
  icon?: React.ReactNode;
  valueColor?: string;
}) {
  return (
    <div className="bg-slate-800 border border-slate-700/40 rounded-2xl px-3 py-3 text-center">
      <div className="text-xs text-slate-400 mb-1">{label}</div>
      <div className={`font-bold text-sm flex items-center justify-center gap-1 ${valueColor ?? 'text-slate-200'}`}>
        {icon}
        {value}
      </div>
    </div>
  );
}

function PhotoViewer({ photo, onClose, onDelete }: {
  photo: ProgressPhoto;
  onClose: () => void;
  onDelete: () => void;
}) {
  const t = useT();
  return (
    <div
      className="fixed inset-0 bg-black/90 z-30 flex flex-col"
      onClick={onClose}
    >
      {/* Toolbar */}
      <div
        className="flex items-center justify-between px-4 py-3 bg-black/40 shrink-0"
        onClick={e => e.stopPropagation()}
      >
        <div>
          <div className="font-medium text-sm">{formatShortDate(photo.date, t)}</div>
          {photo.notes && (
            <div className="text-xs text-slate-400 mt-0.5">{photo.notes}</div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onDelete}
            className="text-red-400 hover:text-red-300 transition-colors p-2"
          >
            <Trash2 size={18} />
          </button>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors p-2">
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Imagen */}
      <div className="flex-1 flex items-center justify-center p-4">
        <img
          src={photo.dataUrl}
          alt={t('body.progressAlt', { date: photo.date })}
          className="max-w-full max-h-full object-contain rounded-xl"
          onClick={e => e.stopPropagation()}
        />
      </div>
    </div>
  );
}

function ComparisonViewer({ photos, onClose }: {
  photos: ProgressPhoto[]; // ya ordenadas por fecha ascendente, longitud 2
  onClose: () => void;
}) {
  const t = useT();
  const [before, after] = photos;
  const daysBetween = Math.round(
    (fromISODate(after.date).getTime() - fromISODate(before.date).getTime()) / 86_400_000
  );

  return (
    <div className="fixed inset-0 bg-black/90 z-40 flex flex-col" onClick={onClose}>
      <div
        className="flex items-center justify-between px-4 py-3 bg-black/40 shrink-0"
        onClick={e => e.stopPropagation()}
      >
        <div className="text-sm text-slate-300">
          {t('body.compareDaysApart', { count: daysBetween })}
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors p-2">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 min-h-0 flex gap-1 p-2" onClick={e => e.stopPropagation()}>
        {[before, after].map(photo => (
          <div key={photo.id} className="flex-1 flex flex-col gap-1 min-w-0 min-h-0">
            <div className="flex-1 min-h-0 rounded-xl overflow-hidden bg-slate-900">
              <img
                src={photo.dataUrl}
                alt={t('body.progressAlt', { date: photo.date })}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="text-center text-xs text-slate-300 shrink-0">
              {formatShortDate(photo.date, t)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Compresión de imagen con Canvas ─────────────────────────────────────────
// Decisión: comprimimos en cliente antes de guardar en localStorage.
// Canvas.toBlob / toDataURL con quality=0.75 reduce ~70-80% el tamaño
// de una foto de cámara sin pérdida visual apreciable.
function compressImage(dataUrl: string, quality: number): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const MAX = 1200; // px en el lado más largo
      const ratio = Math.min(MAX / img.width, MAX / img.height, 1);
      const canvas = document.createElement('canvas');
      canvas.width  = Math.round(img.width  * ratio);
      canvas.height = Math.round(img.height * ratio);
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.src = dataUrl;
  });
}

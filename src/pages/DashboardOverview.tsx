import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichUebungseinheiten } from '@/lib/enrich';
import type { Uebungseinheiten } from '@/types/app';
import { LivingAppsService, extractRecordId } from '@/services/livingAppsService';
import { formatDate, displayLookup, lookupKey } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { UebungseinheitenDialog } from '@/components/dialogs/UebungseinheitenDialog';
import { TrompetenVerwaltungDialog } from '@/components/dialogs/TrompetenVerwaltungDialog';
import { LaufbandEinstellungenDialog } from '@/components/dialogs/LaufbandEinstellungenDialog';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import {
  AlertCircle, Plus, Pencil, Trash2, Timer,
  TrendingUp, Calendar, Dumbbell, Activity
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { format, parseISO, isValid } from 'date-fns';
import { de } from 'date-fns/locale';

// --- Helpers ---
const ratingColors: Record<string, string> = {
  sehr_gut: 'bg-emerald-500/15 text-emerald-700 border-emerald-200',
  gut: 'bg-primary/10 text-primary border-primary/20',
  befriedigend: 'bg-amber-500/15 text-amber-700 border-amber-200',
  ausreichend: 'bg-orange-500/15 text-orange-700 border-orange-200',
  mangelhaft: 'bg-destructive/10 text-destructive border-destructive/20',
};

const ratingDot: Record<string, string> = {
  sehr_gut: 'bg-emerald-500',
  gut: 'bg-primary',
  befriedigend: 'bg-amber-500',
  ausreichend: 'bg-orange-500',
  mangelhaft: 'bg-destructive',
};

const difficultyBadge: Record<string, string> = {
  leicht: 'bg-emerald-500/10 text-emerald-700 border-emerald-200',
  mittel: 'bg-primary/10 text-primary border-primary/20',
  schwer: 'bg-orange-500/10 text-orange-700 border-orange-200',
  sehr_schwer: 'bg-destructive/10 text-destructive border-destructive/20',
};

function ratingLabel(val: unknown) {
  const key = lookupKey(val);
  const map: Record<string, string> = {
    sehr_gut: 'Sehr gut', gut: 'Gut', befriedigend: 'Befriedigend',
    ausreichend: 'Ausreichend', mangelhaft: 'Mangelhaft',
  };
  return key ? map[key] ?? displayLookup(val) : '—';
}

function difficultyLabel(val: unknown) {
  const key = lookupKey(val);
  const map: Record<string, string> = {
    leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer', sehr_schwer: 'Sehr schwer',
  };
  return key ? map[key] ?? displayLookup(val) : '—';
}

function formatSessionDate(d: string | undefined) {
  if (!d) return '—';
  try {
    const parsed = parseISO(d);
    if (!isValid(parsed)) return d;
    return format(parsed, 'EEE, dd. MMM yyyy – HH:mm', { locale: de });
  } catch { return d; }
}

function formatShortDate(d: string | undefined) {
  if (!d) return '';
  try {
    const parsed = parseISO(d);
    if (!isValid(parsed)) return d;
    return format(parsed, 'dd.MM', { locale: de });
  } catch { return d; }
}

// --- Main Component ---
export default function DashboardOverview() {
  const {
    trompetenVerwaltung, laufbandEinstellungen, uebungseinheiten,
    trompetenVerwaltungMap, laufbandEinstellungenMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedSessions = useMemo(
    () => enrichUebungseinheiten(uebungseinheiten, { trompetenVerwaltungMap, laufbandEinstellungenMap }),
    [uebungseinheiten, trompetenVerwaltungMap, laufbandEinstellungenMap]
  );

  const [sessionDialog, setSessionDialog] = useState(false);
  const [editSession, setEditSession] = useState<Uebungseinheiten | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [trompetenDialog, setTrompetenDialog] = useState(false);
  const [laufbandDialog, setLaufbandDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<'sessions' | 'trompeten' | 'laufband'>('sessions');

  // KPIs
  const totalSessions = uebungseinheiten.length;
  const totalMinutes = useMemo(() =>
    uebungseinheiten.reduce((s, r) => s + (r.fields.tatsaechliche_dauer ?? 0), 0),
    [uebungseinheiten]
  );
  const avgDuration = totalSessions > 0 ? Math.round(totalMinutes / totalSessions) : 0;

  const recentSessions = useMemo(() =>
    [...enrichedSessions].sort((a, b) => {
      const da = a.fields.session_datum ?? '';
      const db = b.fields.session_datum ?? '';
      return db.localeCompare(da);
    }),
    [enrichedSessions]
  );

  // Last 7 sessions chart data
  const chartData = useMemo(() => {
    const last7 = [...recentSessions].slice(0, 14).reverse();
    return last7.map(s => ({
      date: formatShortDate(s.fields.session_datum),
      dauer: s.fields.tatsaechliche_dauer ?? 0,
      rating: lookupKey(s.fields.leistungs_bewertung) ?? '',
    }));
  }, [recentSessions]);

  const bestRating = useMemo(() => {
    const order = ['sehr_gut', 'gut', 'befriedigend', 'ausreichend', 'mangelhaft'];
    for (const r of order) {
      if (uebungseinheiten.some(s => lookupKey(s.fields.leistungs_bewertung) === r)) {
        return r;
      }
    }
    return null;
  }, [uebungseinheiten]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleDeleteSession = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteUebungseinheitenEntry(deleteTarget);
    setDeleteTarget(null);
    fetchAll();
  };

  const barColor = (rating: string) => {
    const map: Record<string, string> = {
      sehr_gut: '#10b981',
      gut: 'var(--primary)',
      befriedigend: '#f59e0b',
      ausreichend: '#f97316',
      mangelhaft: '#ef4444',
    };
    return map[rating] ?? 'var(--primary)';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Übungstracking</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Trompete & Laufband – Dein Trainingsjournal</p>
        </div>
        <Button onClick={() => { setEditSession(null); setSessionDialog(true); }} className="gap-2 self-start sm:self-auto">
          <Plus size={16} />
          Neue Übungseinheit
        </Button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Einheiten gesamt"
          value={String(totalSessions)}
          description="Alle Übungseinheiten"
          icon={<Activity size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Gesamt-Minuten"
          value={String(totalMinutes)}
          description="Trainingszeit total"
          icon={<Timer size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Ø Dauer"
          value={`${avgDuration} min`}
          description="Pro Einheit"
          icon={<TrendingUp size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Trompeten"
          value={String(trompetenVerwaltung.length)}
          description="Registrierte Instrumente"
          icon={<Dumbbell size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Chart: Recent Sessions */}
      {chartData.length > 0 && (
        <div className="rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-foreground">Trainingsverauf</h2>
            <span className="text-xs text-muted-foreground">Letzte {chartData.length} Einheiten</span>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={chartData} barSize={22}>
              <XAxis dataKey="date" stroke="var(--muted-foreground)" tick={{ fontSize: 11 }} />
              <YAxis stroke="var(--muted-foreground)" tick={{ fontSize: 11 }} unit=" min" />
              <Tooltip
                contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '12px', fontSize: 12 }}
                formatter={(v: number) => [`${v} min`, 'Dauer']}
              />
              <Bar dataKey="dauer" radius={[6, 6, 0, 0]}>
                {chartData.map((entry, i) => (
                  <Cell key={i} fill={barColor(entry.rating)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-3 mt-3">
            {['sehr_gut', 'gut', 'befriedigend', 'ausreichend', 'mangelhaft'].map(r => (
              <div key={r} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className={`w-2.5 h-2.5 rounded-full ${ratingDot[r]}`} />
                {ratingLabel({ key: r, label: '' })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex gap-1 bg-muted/50 rounded-xl p-1 w-fit">
        {([
          { key: 'sessions', label: 'Übungseinheiten' },
          { key: 'trompeten', label: 'Trompeten' },
          { key: 'laufband', label: 'Laufband-Profile' },
        ] as const).map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.key
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sessions List */}
      {activeTab === 'sessions' && (
        <div className="space-y-3">
          {recentSessions.length === 0 ? (
            <EmptyState
              icon={<Calendar size={28} className="text-muted-foreground" />}
              title="Noch keine Übungseinheiten"
              description="Starte dein erstes Training und erfasse es hier."
              action={<Button size="sm" onClick={() => { setEditSession(null); setSessionDialog(true); }}>
                <Plus size={14} className="mr-1.5" /> Jetzt beginnen
              </Button>}
            />
          ) : (
            recentSessions.map(session => {
              const ratingKey = lookupKey(session.fields.leistungs_bewertung) ?? '';
              return (
                <div
                  key={session.record_id}
                  className="group rounded-2xl border bg-card p-4 hover:shadow-sm transition-shadow"
                >
                  <div className="flex items-start gap-4">
                    {/* Rating indicator */}
                    <div className={`mt-0.5 w-3 h-3 rounded-full shrink-0 ${ratingDot[ratingKey] ?? 'bg-muted'}`} />

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                        <span className="font-semibold text-foreground text-sm">
                          {formatSessionDate(session.fields.session_datum)}
                        </span>
                        {ratingKey && (
                          <Badge variant="outline" className={`text-xs shrink-0 ${ratingColors[ratingKey] ?? ''}`}>
                            {ratingLabel(session.fields.leistungs_bewertung)}
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-sm text-muted-foreground">
                        {session.verwendete_trompeteName && (
                          <span>🎺 {session.verwendete_trompeteName}</span>
                        )}
                        {session.verwendete_laufband_einstellungName && (
                          <span>🏃 {session.verwendete_laufband_einstellungName}</span>
                        )}
                        {session.fields.tatsaechliche_dauer != null && (
                          <span>⏱ {session.fields.tatsaechliche_dauer} min</span>
                        )}
                      </div>
                      {session.fields.session_notizen && (
                        <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 italic">
                          {session.fields.session_notizen}
                        </p>
                      )}
                    </div>

                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <Button
                        size="icon" variant="ghost"
                        className="h-7 w-7"
                        onClick={() => { setEditSession(session); setSessionDialog(true); }}
                      >
                        <Pencil size={13} />
                      </Button>
                      <Button
                        size="icon" variant="ghost"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(session.record_id)}
                      >
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Trompeten Panel */}
      {activeTab === 'trompeten' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setTrompetenDialog(true)} className="gap-1.5">
              <Plus size={14} /> Trompete erfassen
            </Button>
          </div>
          {trompetenVerwaltung.length === 0 ? (
            <EmptyState
              icon={<Dumbbell size={28} className="text-muted-foreground" />}
              title="Keine Trompeten erfasst"
              description="Erfasse deine Instrumente, um sie in Übungseinheiten auswählen zu können."
              action={<Button size="sm" onClick={() => setTrompetenDialog(true)}>
                <Plus size={14} className="mr-1.5" /> Trompete hinzufügen
              </Button>}
            />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {trompetenVerwaltung.map(t => {
                const sessionCount = uebungseinheiten.filter(s => {
                  const id = extractRecordId(s.fields.verwendete_trompete);
                  return id === t.record_id;
                }).length;
                return (
                  <div key={t.record_id} className="rounded-2xl border bg-card p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-foreground">{t.fields.trompeten_name ?? '—'}</span>
                      <Badge variant="secondary" className="text-xs">{sessionCount} Sessions</Badge>
                    </div>
                    {t.fields.hersteller && (
                      <p className="text-sm text-muted-foreground">{t.fields.hersteller}</p>
                    )}
                    {t.fields.seriennummer && (
                      <p className="text-xs text-muted-foreground">S/N: {t.fields.seriennummer}</p>
                    )}
                    {t.fields.kaufdatum && (
                      <p className="text-xs text-muted-foreground">Gekauft: {formatDate(t.fields.kaufdatum)}</p>
                    )}
                    {t.fields.notizen && (
                      <p className="text-xs text-muted-foreground italic line-clamp-2">{t.fields.notizen}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Laufband-Einstellungen Panel */}
      {activeTab === 'laufband' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setLaufbandDialog(true)} className="gap-1.5">
              <Plus size={14} /> Profil anlegen
            </Button>
          </div>
          {laufbandEinstellungen.length === 0 ? (
            <EmptyState
              icon={<Activity size={28} className="text-muted-foreground" />}
              title="Keine Laufband-Profile"
              description="Lege Laufband-Profile an, um sie in Übungseinheiten zu verwenden."
              action={<Button size="sm" onClick={() => setLaufbandDialog(true)}>
                <Plus size={14} className="mr-1.5" /> Profil anlegen
              </Button>}
            />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {laufbandEinstellungen.map(l => {
                const diffKey = lookupKey(l.fields.schwierigkeitsgrad) ?? '';
                const sessionCount = uebungseinheiten.filter(s => {
                  const id = extractRecordId(s.fields.verwendete_laufband_einstellung);
                  return id === l.record_id;
                }).length;
                return (
                  <div key={l.record_id} className="rounded-2xl border bg-card p-4 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-foreground">{l.fields.einstellungs_name ?? '—'}</span>
                      {diffKey && (
                        <Badge variant="outline" className={`text-xs shrink-0 ${difficultyBadge[diffKey] ?? ''}`}>
                          {difficultyLabel(l.fields.schwierigkeitsgrad)}
                        </Badge>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2 mt-1">
                      <div className="text-center bg-muted/40 rounded-lg p-2">
                        <p className="text-xs text-muted-foreground">Tempo</p>
                        <p className="font-semibold text-sm">{l.fields.geschwindigkeit ?? '—'}</p>
                        <p className="text-xs text-muted-foreground">km/h</p>
                      </div>
                      <div className="text-center bg-muted/40 rounded-lg p-2">
                        <p className="text-xs text-muted-foreground">Steigung</p>
                        <p className="font-semibold text-sm">{l.fields.steigung ?? '—'}</p>
                        <p className="text-xs text-muted-foreground">%</p>
                      </div>
                      <div className="text-center bg-muted/40 rounded-lg p-2">
                        <p className="text-xs text-muted-foreground">Dauer</p>
                        <p className="font-semibold text-sm">{l.fields.geplante_dauer ?? '—'}</p>
                        <p className="text-xs text-muted-foreground">min</p>
                      </div>
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-xs text-muted-foreground">{sessionCount} Sessions</span>
                    </div>
                    {l.fields.einstellungs_notizen && (
                      <p className="text-xs text-muted-foreground italic line-clamp-2">{l.fields.einstellungs_notizen}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Dialogs */}
      <UebungseinheitenDialog
        open={sessionDialog}
        onClose={() => { setSessionDialog(false); setEditSession(null); }}
        onSubmit={async (fields) => {
          if (editSession) {
            await LivingAppsService.updateUebungseinheitenEntry(editSession.record_id, fields);
          } else {
            await LivingAppsService.createUebungseinheitenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editSession?.fields}
        trompeten_verwaltungList={trompetenVerwaltung}
        laufband_einstellungenList={laufbandEinstellungen}
        enablePhotoScan={AI_PHOTO_SCAN['Uebungseinheiten']}
      />

      <TrompetenVerwaltungDialog
        open={trompetenDialog}
        onClose={() => setTrompetenDialog(false)}
        onSubmit={async (fields) => {
          await LivingAppsService.createTrompetenVerwaltungEntry(fields);
          fetchAll();
        }}
        enablePhotoScan={AI_PHOTO_SCAN['TrompetenVerwaltung']}
      />

      <LaufbandEinstellungenDialog
        open={laufbandDialog}
        onClose={() => setLaufbandDialog(false)}
        onSubmit={async (fields) => {
          await LivingAppsService.createLaufbandEinstellungenEntry(fields);
          fetchAll();
        }}
        enablePhotoScan={AI_PHOTO_SCAN['LaufbandEinstellungen']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Übungseinheit löschen"
        description="Diese Übungseinheit wird dauerhaft gelöscht. Fortfahren?"
        onConfirm={handleDeleteSession}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

// --- Sub-components ---
function EmptyState({ icon, title, description, action }: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 rounded-2xl border border-dashed bg-muted/20">
      {icon}
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">{title}</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{description}</p>
      </div>
      {action}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}

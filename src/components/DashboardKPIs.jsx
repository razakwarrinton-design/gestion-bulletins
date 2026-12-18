import React, { useMemo, useState } from 'react';
import { currentAcademicYear } from '../utils/studentUtils';
import { mentionLevels, getMentionLevel, countByMention } from '../utils/mentions';
import { getScale } from '../utils/gradingScale';
import {
    LineChart, Line, BarChart, Bar, RadarChart, Radar,
    PolarGrid, PolarAngleAxis, PolarRadiusAxis,
    XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import {
    GraduationCap, Users, BookOpen, TrendingUp, TrendingDown,
    Award, AlertTriangle, CheckCircle, Clock, Star,
    BarChart3, Activity, Target, Pencil, FileText, ChartBar, UserPlus, Send, Trophy, Flame
} from 'lucide-react';

const fmt = (n) => parseFloat(n || 0).toFixed(2);
const fmtPct = (n) => `${parseFloat(n || 0).toFixed(1)}%`;

const getMention = (v) => {
    // Une valeur non numérique garde l'affichage « Très Insuf. » d'avant
    const level = getMentionLevel(v) ?? mentionLevels().at(-1);
    return { text: level.short, color: level.color, bg: level.bg };
};

/* ─── Tuile de comptage (trois par ligne, même sur téléphone) ─ */
function StatTile({ icon: Icon, label, value, sub, color, bg, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="bg-white border border-gray-100 rounded-2xl shadow-sm p-3 sm:p-4 min-w-0 flex flex-col sm:flex-row items-center gap-1 sm:gap-3 text-center sm:text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md"
        >
            <span className="w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: bg }}>
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" style={{ color }} />
            </span>
            <span className="min-w-0 block">
                <span className="block text-xl sm:text-2xl font-black text-gray-900 leading-tight">{value}</span>
                <span className="block text-xs font-semibold text-gray-600">{label}</span>
                {sub && <span className="hidden sm:block text-xs text-gray-400">{sub}</span>}
            </span>
        </button>
    );
}

/* ─── Mini progress bar ─────────────────────────────────────── */
function MiniProgress({ value, max = 20, color }) {
    const pct = Math.min((value / max) * 100, 100);
    return (
        <div className="h-1.5 bg-brand-50 rounded-full overflow-hidden flex-1">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
        </div>
    );
}

/* ─── Section card wrapper ──────────────────────────────────── */
function SectionCard({ title, icon: Icon, iconColor = '#047857', action, children }) {
    return (
        <div className="bg-white rounded-2xl border border-brand-50 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-gray-800 flex items-center gap-2 text-sm">
                    {Icon && <Icon className="w-4 h-4 flex-shrink-0" style={{ color: iconColor }} />}
                    {title}
                </h3>
                {action}
            </div>
            {children}
        </div>
    );
}

/* ─── Quick action button ───────────────────────────────────── */
function QuickBtn({ icon: Icon, label, iconColor, bg, border, onClick }) {
    return (
        <button
            onClick={onClick}
            className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2.5 p-2.5 rounded-2xl border w-full min-w-0 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm"
            style={{ background: bg, borderColor: border }}
        >
            <Icon className="w-4 h-4 flex-shrink-0" style={{ color: iconColor }} />
            <span className="text-xs font-semibold" style={{ color: iconColor }}>{label}</span>
        </button>
    );
}

/* ─── Main component ────────────────────────────────────────── */
export default function DashboardKPIs({
    classes, students, subjects, grades,
    calculateAverage, currentUser,
    currentYear = currentAcademicYear(),
    setCurrentView, activities = []
}) {
    const [selectedTrimester, setSelectedTrimester] = useState('1');

    /* ── all stats logic unchanged ── */
    const stats = useMemo(() => {
        const validGrades = grades.filter(g => g.value != null);
        const allAverages = students
            .map(s => parseFloat(calculateAverage(s.id, selectedTrimester)))
            .filter(a => a > 0 && !isNaN(a));

        const globalAvg = allAverages.length ? allAverages.reduce((a, b) => a + b, 0) / allAverages.length : 0;
        const bestAvg = allAverages.length ? Math.max(...allAverages) : 0;
        const worstAvg = allAverages.length ? Math.min(...allAverages) : 0;
        const { cutoffs, difficulty } = getScale();
        const passMark = cutoffs[cutoffs.length - 1]; // seuil « Passable »
        const excellMark = cutoffs[2]; // seuil « Bien »
        const passRate = allAverages.length ? (allAverages.filter(a => a >= passMark).length / allAverages.length) * 100 : 0;
        const excellRate = allAverages.length ? (allAverages.filter(a => a >= excellMark).length / allAverages.length) * 100 : 0;
        const failRate = allAverages.length ? (allAverages.filter(a => a < difficulty).length / allAverages.length) * 100 : 0;

        const mentionDist = countByMention(allAverages)
            .map(level => ({ name: level.short, value: level.count, color: level.color }))
            .filter(m => m.value > 0);

        const topStudents = students
            .map(s => ({ student: s, avg: parseFloat(calculateAverage(s.id, selectedTrimester)) || 0 }))
            .filter(x => x.avg > 0)
            .sort((a, b) => b.avg - a.avg)
            .slice(0, 5);

        const atRisk = students
            .map(s => ({ student: s, avg: parseFloat(calculateAverage(s.id, selectedTrimester)) || 0 }))
            .filter(x => x.avg > 0 && x.avg < passMark)
            .sort((a, b) => a.avg - b.avg)
            .slice(0, 5);

        const classStats = classes.map(cls => {
            const clsStudents = students.filter(s => (s.classId || s.class_id) === cls.id);
            const clsAvgs = clsStudents
                .map(s => parseFloat(calculateAverage(s.id, selectedTrimester)))
                .filter(a => a > 0 && !isNaN(a));
            const avg = clsAvgs.length ? clsAvgs.reduce((a, b) => a + b, 0) / clsAvgs.length : 0;
            return { name: cls.name, moyenne: parseFloat(avg.toFixed(2)), effectif: clsStudents.length };
        }).filter(c => c.moyenne > 0);

        const evolution = ['1', '2', '3'].map(t => {
            const avgs = students
                .map(s => parseFloat(calculateAverage(s.id, t)))
                .filter(a => a > 0 && !isNaN(a));
            const avg = avgs.length ? avgs.reduce((a, b) => a + b, 0) / avgs.length : 0;
            return { trimestre: `T${t}`, moyenne: parseFloat(avg.toFixed(2)) };
        });

        const subjectStats = subjects.map(subj => {
            const sg = grades.filter(g =>
                (g.subjectId || g.subject_id) === subj.id &&
                g.trimester === selectedTrimester && g.value != null
            );
            const avg = sg.length ? sg.reduce((s, g) => s + g.value, 0) / sg.length : 0;
            return { name: subj.name.slice(0, 10), moyenne: parseFloat(avg.toFixed(2)) };
        }).filter(s => s.moyenne > 0);

        return {
            totalStudents: students.length, totalClasses: classes.length,
            totalSubjects: subjects.length, totalGrades: validGrades.length,
            globalAvg, bestAvg, worstAvg,
            passRate, excellRate, failRate, passMark, excellMark, difficulty,
            mentionDist, topStudents, atRisk, classStats, evolution, subjectStats
        };
    }, [students, classes, subjects, grades, calculateAverage, selectedTrimester]);

    const globalMention = getMention(stats.globalAvg);

    /* ── quick actions filtered by role ── */
    const quickActions = [
        { icon: Pencil, label: 'Saisir notes', view: 'grades', iconColor: '#d97706', bg: '#fef3c7', border: '#fde68a', roles: ['admin', 'professeur'] },
        { icon: FileText, label: 'Bulletins', view: 'bulletins', iconColor: '#059669', bg: '#dcfce7', border: '#bbf7d0', roles: ['admin', 'professeur', 'secretaire'] },
        { icon: BarChart3, label: 'Statistiques', view: 'statistics', iconColor: '#7c3aed', bg: '#ede9fe', border: '#ddd6fe', roles: ['admin', 'professeur'] },
    ].filter(item => !currentUser || item.roles.includes(currentUser.role));

    return (
        <div className="space-y-5">

            {/* ── Bandeau d'accueil : moyenne générale et choix du trimestre ── */}
            <div className="relative overflow-hidden rounded-3xl p-5 sm:p-7 text-white shadow-md"
                style={{ background: 'linear-gradient(135deg, #022c22 0%, #064e3b 45%, #047857 100%)' }}>
                <div aria-hidden="true" className="absolute -right-12 -top-16 w-52 h-52 rounded-full" style={{ background: 'rgba(167,243,208,0.12)' }} />
                <div aria-hidden="true" className="absolute right-24 -bottom-20 w-40 h-40 rounded-full" style={{ background: 'rgba(167,243,208,0.08)' }} />

                <div className="relative flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h2 className="text-lg font-black tracking-tight" style={{ color: '#fff' }}>Tableau de bord</h2>
                        <p className="text-xs mt-0.5" style={{ color: '#a7f3d0' }}>
                            Vue d'ensemble — {currentYear}
                            {currentUser && <span className="ml-2 font-semibold">Bienvenue, {currentUser.firstName} 👋</span>}
                        </p>
                    </div>
                    {/* Trimester selector */}
                    <div className="flex items-center gap-1 p-1 rounded-full self-start" style={{ background: 'rgba(255,255,255,0.14)' }}>
                        {['1', '2', '3'].map(t => (
                            <button
                                key={t}
                                onClick={() => setSelectedTrimester(t)}
                                aria-pressed={selectedTrimester === t}
                                className="px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-150"
                                style={selectedTrimester === t
                                    ? { background: '#fff', color: '#064e3b' }
                                    : { background: 'transparent', color: '#d1fae5' }}
                            >
                                T{t}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="relative mt-5 flex items-end justify-between gap-3 flex-wrap">
                    <div>
                        <div className="text-[11px] font-bold uppercase tracking-widest flex items-center gap-1.5" style={{ color: '#a7f3d0' }}>
                            <Target className="w-3.5 h-3.5" aria-hidden="true" />
                            Moy. générale
                        </div>
                        <div className="text-5xl font-black leading-none mt-1.5 tracking-tight">
                            {fmt(stats.globalAvg)}<span className="text-xl font-bold" style={{ color: '#6ee7b7' }}>/20</span>
                        </div>
                    </div>
                    <span className="text-xs font-bold px-3 py-1.5 rounded-full" style={{ background: '#fff', color: globalMention.color }}>
                        {globalMention.text}
                    </span>
                </div>
            </div>

            {/* ── Comptages ── */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <StatTile icon={GraduationCap} label="Classes" value={stats.totalClasses} sub={`${stats.totalStudents} élèves`} color="#047857" bg="#ecfdf5" onClick={() => setCurrentView('classes')} />
                <StatTile icon={Users} label="Élèves" value={stats.totalStudents} sub={`${stats.totalClasses} classes`} color="#d97706" bg="#fffbeb" onClick={() => setCurrentView('students')} />
                <StatTile icon={BookOpen} label="Matières" value={stats.totalSubjects} sub={`${stats.totalGrades} notes saisies`} color="#7c3aed" bg="#faf5ff" onClick={() => setCurrentView('subjects')} />
            </div>

            {/* ── Quick actions ── */}
            {quickActions.length > 0 && (
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    {quickActions.map((item, i) => (
                        <QuickBtn
                            key={i}
                            icon={item.icon}
                            label={item.label}
                            iconColor={item.iconColor}
                            bg={item.bg}
                            border={item.border}
                            onClick={() => setCurrentView(item.view)}
                        />
                    ))}
                </div>
            )}

            {/* ── Taux de réussite + Extrêmes + Mentions ── */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

                <SectionCard title="Taux de réussite" icon={CheckCircle} iconColor="#059669">
                    <div className="space-y-4">
                        {[
                            { label: `Admis (≥ ${stats.passMark})`, val: stats.passRate, color: '#059669' },
                            { label: `Excellence (≥ ${stats.excellMark})`, val: stats.excellRate, color: '#2563eb' },
                            { label: `En difficulté (< ${stats.difficulty})`, val: stats.failRate, color: '#dc2626' },
                        ].map((item, i) => (
                            <div key={i}>
                                <div className="flex justify-between text-xs mb-1.5">
                                    <span className="text-gray-500 font-medium">{item.label}</span>
                                    <span className="font-bold" style={{ color: item.color }}>{fmtPct(item.val)}</span>
                                </div>
                                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                    <div className="h-full rounded-full transition-all duration-700"
                                        style={{ width: `${item.val}%`, background: item.color }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </SectionCard>

                <SectionCard title={`Extrêmes (T${selectedTrimester})`} icon={Activity} iconColor="#047857">
                    <div className="space-y-2">
                        {[
                            { label: 'MEILLEURE', val: stats.bestAvg, color: '#059669', bg: '#f0fdf4', icon: Award },
                            { label: 'MOYENNE', val: stats.globalAvg, color: '#475569', bg: '#f1f5f9', icon: BarChart3 },
                            { label: 'PLUS BASSE', val: stats.worstAvg, color: '#dc2626', bg: '#fef2f2', icon: TrendingDown },
                        ].map(({ label, val, color, bg, icon: Ic }, i) => (
                            <div key={i} className="flex items-center justify-between p-3 rounded-xl" style={{ background: bg }}>
                                <div>
                                    <div className="text-xs font-black tracking-wider" style={{ color }}>{label}</div>
                                    <div className="text-2xl font-black leading-none mt-0.5" style={{ color }}>{fmt(val)}</div>
                                </div>
                                <Ic className="w-7 h-7 opacity-30" style={{ color }} />
                            </div>
                        ))}
                    </div>
                </SectionCard>

                <SectionCard title={`Mentions (T${selectedTrimester})`} icon={Award} iconColor="#d97706">
                    {stats.mentionDist.length === 0
                        ? <div className="text-center py-6 text-gray-300 text-xs">Aucune donnée</div>
                        : <div className="space-y-2">
                            {stats.mentionDist.map((m, i) => (
                                <div key={i} className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: m.color }} />
                                    <span className="text-xs text-gray-500 flex-1">{m.name}</span>
                                    <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                        <div className="h-full rounded-full"
                                            style={{ width: `${(m.value / stats.totalStudents) * 100}%`, background: m.color }} />
                                    </div>
                                    <span className="text-xs font-bold w-4 text-right" style={{ color: m.color }}>{m.value}</span>
                                </div>
                            ))}
                        </div>
                    }
                </SectionCard>
            </div>

            {/* ── Charts ── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">

                <SectionCard title="Évolution sur l'année" icon={TrendingUp} iconColor="#047857">
                    {stats.evolution.some(e => e.moyenne > 0) ? (
                        <ResponsiveContainer width="100%" height={190}>
                            <AreaChart data={stats.evolution}>
                                <defs>
                                    <linearGradient id="avgGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#047857" stopOpacity={0.15} />
                                        <stop offset="95%" stopColor="#047857" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#effaf4" />
                                <XAxis dataKey="trimestre" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                                <YAxis domain={[0, 20]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                                <Tooltip
                                    contentStyle={{ borderRadius: 10, border: '1px solid #d1fae5', fontSize: 12 }}
                                    formatter={(v) => [`${v}/20`, 'Moyenne']}
                                />
                                <Area type="monotone" dataKey="moyenne" stroke="#047857" strokeWidth={2.5}
                                    fill="url(#avgGrad)" dot={{ r: 5, fill: '#047857', strokeWidth: 2, stroke: 'white' }} />
                            </AreaChart>
                        </ResponsiveContainer>
                    ) : <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Données insuffisantes</div>}
                </SectionCard>

                <SectionCard title={`Moyennes par classe (T${selectedTrimester})`} icon={GraduationCap} iconColor="#7c3aed">
                    {stats.classStats.length > 0 ? (
                        <ResponsiveContainer width="100%" height={190}>
                            <BarChart data={stats.classStats} barCategoryGap="35%">
                                <CartesianGrid strokeDasharray="3 3" stroke="#effaf4" />
                                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                                <YAxis domain={[0, 20]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                                <Tooltip
                                    contentStyle={{ borderRadius: 10, border: '1px solid #d1fae5', fontSize: 12 }}
                                    formatter={(v) => [`${v}/20`, 'Moyenne']}
                                />
                                <Bar dataKey="moyenne" radius={[8, 8, 0, 0]}>
                                    {stats.classStats.map((entry, i) => (
                                        <Cell key={i} fill={
                                            entry.moyenne >= stats.excellMark ? '#059669' :
                                                entry.moyenne >= stats.passMark ? '#2563eb' : '#dc2626'
                                        } />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    ) : <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>}
                </SectionCard>

                <SectionCard title={`Performance par matière (T${selectedTrimester})`} icon={BookOpen} iconColor="#059669">
                    {stats.subjectStats.length > 0 ? (
                        <ResponsiveContainer width="100%" height={190}>
                            <RadarChart data={stats.subjectStats}>
                                <PolarGrid stroke="#d1fae5" />
                                <PolarAngleAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                                <PolarRadiusAxis domain={[0, 20]} tick={{ fontSize: 9, fill: '#cbd5e1' }} />
                                <Radar dataKey="moyenne" stroke="#047857" fill="#047857" fillOpacity={0.15} strokeWidth={2} />
                                <Tooltip
                                    contentStyle={{ borderRadius: 10, border: '1px solid #d1fae5', fontSize: 12 }}
                                    formatter={(v) => [`${v}/20`, 'Moyenne']}
                                />
                            </RadarChart>
                        </ResponsiveContainer>
                    ) : <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>}
                </SectionCard>

                <SectionCard title={`Répartition des mentions (T${selectedTrimester})`} icon={Star} iconColor="#d97706">
                    {stats.mentionDist.length > 0 ? (
                        <div className="flex items-center gap-4">
                            <ResponsiveContainer width="50%" height={175}>
                                <PieChart>
                                    <Pie data={stats.mentionDist} cx="50%" cy="50%"
                                        innerRadius={42} outerRadius={72}
                                        dataKey="value" paddingAngle={3}>
                                        {stats.mentionDist.map((entry, i) => (
                                            <Cell key={i} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{ borderRadius: 10, border: '1px solid #d1fae5', fontSize: 12 }}
                                        formatter={(v) => [v + ' élève(s)']}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="flex-1 space-y-2">
                                {stats.mentionDist.map((m, i) => (
                                    <div key={i} className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: m.color }} />
                                        <span className="text-xs text-gray-500 flex-1">{m.name}</span>
                                        <span className="text-xs font-bold" style={{ color: m.color }}>{m.value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>}
                </SectionCard>
            </div>

            {/* ── Top 5 + Élèves à suivre ── */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

                <SectionCard title={`Top 5 élèves (T${selectedTrimester})`} icon={Trophy} iconColor="#d97706">
                    {stats.topStudents.length === 0
                        ? <div className="text-center py-6 text-gray-300 text-xs">Aucune donnée</div>
                        : <div className="space-y-3">
                            {stats.topStudents.map((item, i) => {
                                const mention = getMention(item.avg);
                                const cls = classes.find(c => c.id === (item.student.classId || item.student.class_id));
                                const medals = [
                                    <span key="g" className="text-lg">🥇</span>,
                                    <span key="s" className="text-lg">🥈</span>,
                                    <span key="b" className="text-lg">🥉</span>,
                                ];
                                return (
                                    <div key={i} className="flex items-center gap-3">
                                        <div className="w-7 text-center flex-shrink-0">
                                            {medals[i] || <span className="text-xs font-bold text-gray-400">{i + 1}</span>}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-center mb-1">
                                                <span className="text-sm font-semibold text-gray-800 truncate">
                                                    {item.student.firstName} {item.student.lastName}
                                                </span>
                                                <span className="text-sm font-black ml-2 flex-shrink-0" style={{ color: mention.color }}>
                                                    {item.avg.toFixed(2)}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <MiniProgress value={item.avg} color={mention.color} />
                                                <span className="text-xs text-gray-400 flex-shrink-0">{cls?.name}</span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    }
                </SectionCard>

                <SectionCard title={`Élèves à suivre (T${selectedTrimester})`} icon={AlertTriangle} iconColor="#dc2626">
                    {stats.atRisk.length === 0
                        ? (
                            <div className="text-center py-8">
                                <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-2" />
                                <p className="text-sm text-gray-400">Tous les élèves ont la moyenne !</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {stats.atRisk.map((item, i) => {
                                    const mention = getMention(item.avg);
                                    const cls = classes.find(c => c.id === (item.student.classId || item.student.class_id));
                                    return (
                                        <div key={i} className="flex items-center gap-3 p-3 bg-red-50 rounded-xl border border-red-100">
                                            <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center flex-shrink-0">
                                                <span className="text-xs font-black text-red-600">{item.avg.toFixed(1)}</span>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="text-sm font-semibold text-gray-800 truncate">
                                                    {item.student.firstName} {item.student.lastName}
                                                </div>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <span className="text-xs text-gray-400">{cls?.name}</span>
                                                    <span className="text-xs font-bold" style={{ color: mention.color }}>
                                                        · {mention.text}
                                                    </span>
                                                </div>
                                            </div>
                                            <MiniProgress value={item.avg} color={mention.color} />
                                        </div>
                                    );
                                })}
                            </div>
                        )
                    }
                </SectionCard>
            </div>

            {/* ── Activités récentes ── */}
            {activities.length > 0 && (
                <SectionCard title="Activités récentes" icon={Clock} iconColor="#64748b">
                    <div className="space-y-1">
                        {activities.slice(0, 6).map((activity, i) => (
                            <div key={i} className="flex items-start gap-3 py-2.5 border-b border-brand-50 last:border-0">
                                <div className="w-7 h-7 bg-brand-50 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                                    <Activity className="w-3.5 h-3.5 text-brand-500" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs text-gray-700">
                                        <span className="font-semibold">{activity.action}</span>
                                        <span className="text-gray-400 ml-1">— {activity.details}</span>
                                    </p>
                                    <p className="text-xs text-gray-400 mt-0.5">
                                        {activity.user} · {new Date(activity.timestamp).toLocaleDateString('fr-FR', {
                                            day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                                        })}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </SectionCard>
            )}

        </div>
    );
}
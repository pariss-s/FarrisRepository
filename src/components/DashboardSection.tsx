import { useState } from 'react';
import {
  Activity,
  BellRing,
  BookCheck,
  Clock,
  Mail,
  ScanBarcode,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  ActivityEvent,
  DashboardAnalytics,
  EmailNotificationLog,
  Loan,
  PublicUser,
} from '../types';
import { CirculationCharts } from './CirculationCharts';

interface DashboardSectionProps {
  analytics: DashboardAnalytics;
  user: PublicUser | null;
  wsConnected: boolean;
  syncMode: 'websocket' | 'polling' | 'reconnecting';
  loans: Loan[];
  activities: ActivityEvent[];
  emails: EmailNotificationLog[];
  onOpenAuth: (tab?: 'member' | 'admin') => void;
  onVerifyReturnBarcode: (loan: Loan) => void;
  onDirectReturn: (loan: Loan) => void;
  onSendManualReminder: (loanId: string) => void;
}

function formatDateShort(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatTimeShort(iso: string): string {
  return new Date(iso).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function getDueCountdown(dueAt: string, status: Loan['status']): string {
  if (status === 'returned') return 'Sudah dikembalikan';
  const diffMs = new Date(dueAt).getTime() - Date.now();
  const hours = Math.round(diffMs / 3600000);
  if (hours < 0) {
    const daysLate = Math.max(1, Math.ceil(Math.abs(hours) / 24));
    return `Terlambat ${daysLate} hari`;
  }
  if (hours < 24) {
    return `Jatuh tempo ${Math.max(1, hours)} jam lagi`;
  }
  const daysLeft = Math.ceil(hours / 24);
  return `Sisa ${daysLeft} hari`;
}

export function DashboardSection({
  analytics,
  user,
  wsConnected,
  syncMode,
  loans,
  activities,
  emails,
  onOpenAuth,
  onVerifyReturnBarcode,
  onDirectReturn,
  onSendManualReminder,
}: DashboardSectionProps) {
  const [loanFilter, setLoanFilter] = useState<'active' | 'overdue' | 'all'>('active');

  const filteredLoans = loans.filter((l) => {
    if (loanFilter === 'active') return l.status !== 'returned';
    if (loanFilter === 'overdue') return l.status === 'overdue';
    return true;
  });

  return (
    <section className="space-y-6">
      {/* Header & Real-Time Connection State */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {user?.role === 'admin'
              ? 'Dashboard Sirkulasi Real-Time (Admin)'
              : user?.role === 'member'
                ? `Dashboard Peminjaman Saya — ${user.name}`
                : 'Statistik Sirkulasi Perpustakaan Real-Time'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {user
              ? `Kode Akun: ${user.memberCode} · Pemantauan transaksi langsung melalui WebSocket`
              : 'Ringkasan koleksi & tren sirkulasi. Masuk sebagai Member atau Admin untuk melihat pinjaman pribadi dan log transaksi langsung.'}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium whitespace-nowrap shrink-0">
          {wsConnected ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700 bg-white border border-slate-200 px-3 py-1.5 rounded-md">
              <Wifi className="w-3.5 h-3.5" />
              WebSocket Terhubung
            </span>
          ) : syncMode === 'polling' ? (
            <span className="inline-flex items-center gap-1.5 text-blue-700 bg-white border border-slate-200 px-3 py-1.5 rounded-md">
              <Wifi className="w-3.5 h-3.5" />
              Sinkronisasi HTTP Aktif
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-amber-700 bg-white border border-slate-200 px-3 py-1.5 rounded-md">
              <WifiOff className="w-3.5 h-3.5" />
              Menghubungkan Ulang...
            </span>
          )}
        </div>
      </div>

      {/* 2-Column Public KPI Strip: Total Koleksi Buku & Statistik Pengunjung */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Koleksi Buku</span>
            <span className="p-2 rounded-lg bg-indigo-50 text-indigo-700">
              <BookCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {analytics.totalTitles} judul
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {analytics.availableCopies} tersedia dari {analytics.totalCopies} eksemplar
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Statistik Pengunjung</span>
            <span className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {analytics.totalVisitors} kunjungan
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {analytics.todayVisitors} pengunjung hari ini · {analytics.totalMembers} anggota aktif
          </div>
        </div>
      </div>

      {/* 3 Operational KPI Cards — Admin Only */}
      {user?.role === 'admin' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Sedang Dipinjam</span>
              <span className="p-2 rounded-lg bg-blue-50 text-blue-700">
                <Activity className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {analytics.activeLoans + analytics.overdueLoans} transaksi
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              Utilisasi koleksi {analytics.utilizationPct}%
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Jatuh Tempo &amp; Terlambat</span>
              <span className="p-2 rounded-lg bg-amber-50 text-amber-700">
                <Clock className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-bold font-mono text-red-700 tabular-nums">
              {analytics.overdueLoans} terlambat
            </div>
            <div className="mt-1 text-xs text-amber-700 tabular-nums">
              {analytics.dueSoonLoans} akan jatuh tempo &lt;48 jam
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Pengingat Email Terkirim</span>
              <span className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                <Mail className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {analytics.totalEmailsSent} email
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Pemicu otomatis &amp; manual real-time
            </div>
          </div>
        </div>
      )}

      {/* Charts */}
      <CirculationCharts analytics={analytics} />

      {/* Authenticated Personal / Admin Interactive Workspace */}
      {!user ? (
        <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-blue-950 text-white rounded-xl p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div>
            <h3 className="text-base font-semibold text-white">
              Masuk untuk Memantau Aktivitas Transaksi & Notifikasi Email
            </h3>
            <p className="text-xs text-indigo-100/85 mt-1 max-w-2xl leading-relaxed">
              Anggota dapat meminjam buku online, memantau lokasi rak buku, dan melihat kotak
              pengingat email. Administrator dapat memantau seluruh sirkulasi secara real-time.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('member')}
              className="px-4 py-2 text-xs font-medium text-slate-900 bg-white hover:bg-indigo-50 rounded-lg cursor-pointer whitespace-nowrap transition-colors"
            >
              Masuk Member
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('admin')}
              className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 border border-indigo-400/30 rounded-lg cursor-pointer whitespace-nowrap transition-colors"
            >
              Masuk Admin
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Active Loans & Return Verification Table */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {user.role === 'admin' ? 'Daftar Peminjaman Aktif' : 'Buku yang Saya Pinjam'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pantau jatuh tempo dan verifikasi pengembalian via barcode
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(['active', 'overdue', 'all'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setLoanFilter(tab)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      loanFilter === tab
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab === 'active' ? 'Aktif' : tab === 'overdue' ? 'Terlambat' : 'Semua'}
                  </button>
                ))}
              </div>
            </div>

            {filteredLoans.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Belum ada transaksi peminjaman pada filter ini.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 max-h-[420px] overflow-y-auto">
                {filteredLoans.map((loan) => {
                  const countdown = getDueCountdown(loan.dueAt, loan.status);
                  const isOverdue = loan.status === 'overdue';
                  const isReturned = loan.status === 'returned';

                  return (
                    <div
                      key={loan.id}
                      className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900 truncate">
                            {loan.bookTitle}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono text-slate-700">{loan.bookBarcode}</span>
                          <span aria-hidden="true">·</span>
                          <span>{loan.userName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            Tempo {formatDateShort(loan.dueAt)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-3 text-xs">
                          <span
                            className={`font-medium tabular-nums ${
                              isReturned
                                ? 'text-emerald-700'
                                : isOverdue
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            {countdown}
                          </span>
                          {loan.reminderSentCount > 0 && (
                            <span className="text-slate-500 tabular-nums">
                              · {loan.reminderSentCount}x pengingat email
                            </span>
                          )}
                        </div>
                      </div>

                      {!isReturned && (
                        <div className="flex items-center gap-2 shrink-0">
                          {user.role === 'admin' && (
                            <button
                              type="button"
                              onClick={() => onSendManualReminder(loan.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md cursor-pointer whitespace-nowrap"
                              title="Kirim pengingat email jatuh tempo"
                            >
                              <BellRing className="w-3.5 h-3.5" />
                              Ingatkan
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onVerifyReturnBarcode(loan)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer whitespace-nowrap"
                          >
                            <ScanBarcode className="w-3.5 h-3.5" />
                            Kembalikan (Barcode)
                          </button>
                          <button
                            type="button"
                            onClick={() => onDirectReturn(loan)}
                            className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer whitespace-nowrap"
                          >
                            Selesai
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Real-Time Activity Stream + Personal Email Notifications */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Aktivitas Transaksi Real-Time
                </h3>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {activities.length} log
                </span>
              </div>
              {activities.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Belum ada aktivitas tercatat untuk akun Anda.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 max-h-[220px] overflow-y-auto">
                  {activities.slice(0, 12).map((act) => (
                    <div key={act.id} className="px-5 py-3 text-xs">
                      <div className="flex items-center justify-between gap-2 text-slate-500">
                        <span className="font-medium text-slate-800">{act.actorName}</span>
                        <span className="font-mono tabular-nums">
                          {formatTimeShort(act.timestamp)}
                        </span>
                      </div>
                      <p className="text-slate-600 mt-0.5 leading-snug">{act.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Notifikasi Email Jatuh Tempo Terbaru
                </h3>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {emails.length} email
                </span>
              </div>
              {emails.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Belum ada email pengingat jatuh tempo yang dikirim ke akun ini.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 max-h-[180px] overflow-y-auto">
                  {emails.slice(0, 5).map((mail) => (
                    <div key={mail.id} className="px-5 py-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-900 truncate">
                          {mail.subject}
                        </span>
                        <span className="font-mono text-slate-500 shrink-0 tabular-nums">
                          {formatTimeShort(mail.sentAt)}
                        </span>
                      </div>
                      <div className="text-slate-500 mt-0.5 truncate">
                        Ke: {mail.recipientEmail} ·{' '}
                        {mail.status === 'sent_smtp'
                          ? 'Terkirim via SMTP'
                          : mail.status === 'preview_captured'
                            ? 'Tercatat di Pratinjau Server'
                            : 'Gagal'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Panduan Cara Menggunakan Perpustakaan Digital */}
      <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/60">
          <h3 className="text-base font-semibold text-slate-900">
            Panduan Penggunaan Perpustakaan Digital Farris Library
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Langkah singkat untuk mencari koleksi, meminjam buku online, melihat letak rak fisik, dan memantau pengingat jatuh tempo
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-6 space-y-2.5">
            <div className="inline-block px-2 py-0.5 text-xs font-mono font-semibold text-indigo-700 bg-indigo-50 rounded">
              01. Masuk Portal
            </div>
            <h4 className="text-sm font-semibold text-slate-900">Daftar atau Masuk Akun</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Klik <span className="font-medium text-slate-800">Masuk Portal</span> di pojok kanan atas. Pilih{' '}
              <span className="font-medium text-slate-800">Portal Member</span> untuk mendaftar sebagai anggota baru atau{' '}
              <span className="font-medium text-slate-800">Administrator</span> untuk mengelola koleksi dan laporan.
            </p>
          </div>

          <div className="p-6 space-y-2.5">
            <div className="inline-block px-2 py-0.5 text-xs font-mono font-semibold text-blue-700 bg-blue-50 rounded">
              02. Cari & Pinjam
            </div>
            <h4 className="text-sm font-semibold text-slate-900">Temukan Koleksi Tersedia</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Buka menu <span className="font-medium text-slate-800">Katalog</span>, gunakan kolom pencarian atau aktifkan{' '}
              <span className="font-medium text-slate-800">Hanya yang Tersedia</span>. Lihat bagian{' '}
              <span className="font-medium text-slate-800">Koleksi Terbaru</span> lalu klik{' '}
              <span className="font-medium text-slate-800">Pinjam</span> dan pilih durasi 3–14 hari.
            </p>
          </div>

          <div className="p-6 space-y-2.5">
            <div className="inline-block px-2 py-0.5 text-xs font-mono font-semibold text-emerald-700 bg-emerald-50 rounded">
              03. Deskripsi & Letak Rak
            </div>
            <h4 className="text-sm font-semibold text-slate-900">Cek Ringkasan & Rak Fisik</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Klik tombol <span className="font-medium text-slate-800">Deskripsi</span> pada kartu buku untuk membaca sinopsis lengkap, lalu pilih{' '}
              <span className="font-medium text-slate-800">Letak Buku</span> untuk melihat posisi lantai, sayap ruangan, dan nomor rak di perpustakaan konvensional.
            </p>
          </div>

          <div className="p-6 space-y-2.5">
            <div className="inline-block px-2 py-0.5 text-xs font-mono font-semibold text-amber-700 bg-amber-50 rounded">
              04. Email & Laporan
            </div>
            <h4 className="text-sm font-semibold text-slate-900">Pantau Jatuh Tempo Real-Time</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Dashboard memperbarui statistik secara otomatis. Sistem mengirim pengingat email 24 jam sebelum jatuh tempo, sementara Admin dapat mengunduh rekap transaksi CSV di menu{' '}
              <span className="font-medium text-slate-800">Laporan & Email</span>.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}


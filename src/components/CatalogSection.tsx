import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Search,
  X,
  CheckCircle2,
  AlertCircle,
  SlidersHorizontal,
  Sparkles,
  MapPin,
  Heart,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { Book, Loan, PublicUser } from '../types';
import heroAtriumImg from '../assets/images/hero_library_atrium_1797530624254.jpg';
import heroReadingHallImg from '../assets/images/hero_reading_hall_1797530626311.jpg';
import heroArchiveShelvesImg from '../assets/images/hero_archive_shelves_1797530624794.jpg';

const HERO_BACKDROPS = [
  { src: heroAtriumImg, label: 'Atrium Utama' },
  { src: heroReadingHallImg, label: 'Ruang Baca' },
  { src: heroArchiveShelvesImg, label: 'Galeri Rak Koleksi' },
];

interface CatalogSectionProps {
  books: Book[];
  user: PublicUser | null;
  onOpenScanner?: () => void;
  onOpenAuth: (tab?: 'member' | 'admin') => void;
  onBorrowed: (loan: Loan, updatedBook: Book) => void;
  borrowRequestBook: Book | null;
  onClearBorrowRequest: () => void;
}

function getConventionalShelfGuide(book: Book) {
  const match = book.shelfLocation.match(/Rak\s*([A-Za-z])(?:-(\d+))?/i);
  const wingCode = match?.[1]?.toUpperCase() || 'A';
  const shelfNumber = match?.[2] || '01';

  switch (wingCode) {
    case 'A':
      return {
        floor: 'Lantai 1',
        zone: 'Sayap Utara · Sains, Matematika & Informatika',
        aisle: `Lorong Rak A (No. ${shelfNumber})`,
        directions: `Dari meja sirkulasi utama Lantai 1, berjalan lurus ke sayap utara di sisi kiri dan cari papan penanda ${book.shelfLocation}.`,
      };
    case 'B':
      return {
        floor: 'Lantai 1',
        zone: 'Sayap Timur · Arsitektur, Desain & Seni',
        aisle: `Lorong Rak B (No. ${shelfNumber})`,
        directions: `Dari lobi utama Lantai 1, belok kanan menuju ruang baca sayap timur dan ikuti jajaran ${book.shelfLocation}.`,
      };
    case 'C':
      return {
        floor: 'Lantai 2',
        zone: 'Sayap Barat · Ekologi & Ilmu Alam',
        aisle: `Lorong Rak C (No. ${shelfNumber})`,
        directions: `Naik ke Lantai 2 melalui tangga utama, lalu belok kiri ke ruang baca sayap barat menuju ${book.shelfLocation}.`,
      };
    case 'D':
      return {
        floor: 'Lantai 2',
        zone: 'Sayap Selatan · Sejarah, Humaniora & Referensi',
        aisle: `Lorong Rak D (No. ${shelfNumber})`,
        directions: `Naik ke Lantai 2 dan menuju ruang koleksi referensi sayap selatan pada jajaran ${book.shelfLocation}.`,
      };
    default:
      return {
        floor: 'Lantai 1',
        zone: 'Ruang Koleksi Umum',
        aisle: book.shelfLocation,
        directions: `Ikuti papan penunjuk rak di ruang koleksi umum menuju ${book.shelfLocation}.`,
      };
  }
}

type SortOption = 'newest' | 'year' | 'title' | 'available';

const FAVORITES_STORAGE_KEY = 'farris_favorite_book_ids';
const DEFAULT_FAVORITE_IDS = [
  'bk-001',
  'bk-002',
  'bk-003',
  'bk-004',
  'bk-005',
  'bk-007',
  'bk-013',
  'bk-016',
];

function loadInitialFavoriteIds(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((id): id is string => typeof id === 'string');
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_FAVORITE_IDS;
}

function getCategoryCoverGradient(category: string): string {
  switch (category) {
    case 'Informatika':
      return 'from-indigo-900 via-blue-950 to-slate-950';
    case 'Arsitektur':
      return 'from-stone-800 via-amber-950 to-stone-950';
    case 'Sains & Matematika':
      return 'from-slate-900 via-cyan-950 to-slate-950';
    case 'Ekologi & Alam':
      return 'from-emerald-900 via-teal-950 to-slate-950';
    case 'Desain & Seni':
      return 'from-rose-900 via-fuchsia-950 to-slate-950';
    case 'Sejarah & Humaniora':
      return 'from-amber-900 via-stone-900 to-neutral-950';
    default:
      return 'from-slate-800 via-indigo-950 to-slate-950';
  }
}

function BookCover({ book }: { book: Book }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (book.coverUrl && !imgFailed) {
    return (
      <img
        src={book.coverUrl}
        alt={`Sampul buku ${book.title}`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    );
  }

  const coverGradient = getCategoryCoverGradient(book.category);

  return (
    <div
      className={`w-full h-full bg-gradient-to-br ${coverGradient} p-5 flex flex-col justify-between text-white relative overflow-hidden`}
    >
      <div className="flex items-center justify-between text-[11px] font-mono text-amber-200/90">
        <span>{book.shelfLocation}</span>
        <span>{book.year}</span>
      </div>
      <div>
        <div className="text-[11px] text-white/70 mb-1.5">{book.category}</div>
        <h4 className="font-display text-sm font-semibold leading-snug line-clamp-3">
          {book.title}
        </h4>
      </div>
      <div className="pt-3 border-t border-white/15 flex items-center justify-between text-[11px] text-white/80">
        <span className="truncate pr-2">{book.author}</span>
        <BookOpen className="w-3.5 h-3.5 shrink-0 text-amber-200/80" />
      </div>
    </div>
  );
}

export function CatalogSection({
  books,
  user,
  onOpenScanner,
  onOpenAuth,
  onBorrowed,
  borrowRequestBook,
  onClearBorrowRequest,
}: CatalogSectionProps) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [detailBook, setDetailBook] = useState<Book | null>(null);
  const [shelfLocationBook, setShelfLocationBook] = useState<Book | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadInitialFavoriteIds);
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % HERO_BACKDROPS.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  function toggleFavorite(bookId: string) {
    setFavoriteIds((prev) => {
      const next = prev.includes(bookId)
        ? prev.filter((id) => id !== bookId)
        : [...prev, bookId];
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }

  function resetDefaultFavorites() {
    setFavoriteIds(DEFAULT_FAVORITE_IDS);
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(DEFAULT_FAVORITE_IDS));
    } catch {
      // Ignore storage write errors
    }
  }

  // Borrow form state
  const [durationDays, setDurationDays] = useState(7);
  const [barcodeVerified, setBarcodeVerified] = useState(false);
  const [memberEmail, setMemberEmail] = useState('');
  const [memberName, setMemberName] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [borrowError, setBorrowError] = useState<string | null>(null);

  const activeModalBook = borrowRequestBook || selectedBook;

  const categories = useMemo(() => {
    const set = new Set<string>(['Semua']);
    for (const b of books) set.add(b.category);
    return Array.from(set);
  }, [books]);

  const availableTitleCount = useMemo(
    () => books.filter((b) => b.availableCopies > 0).length,
    [books]
  );

  // 4 koleksi terbaru berdasarkan tanggal penambahan & tahun terbit
  const newestBooks = useMemo(() => {
    return [...books]
      .sort(
        (a, b) =>
          b.createdAt.localeCompare(a.createdAt) || b.year - a.year
      )
      .slice(0, 4);
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = books.filter((b) => {
      if (activeCategory !== 'Semua' && b.category !== activeCategory) return false;
      if (availableOnly && b.availableCopies <= 0) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.publisher.toLowerCase().includes(q) ||
        b.shelfLocation.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.barcode.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'title') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title, 'id'));
    }
    if (sortBy === 'year') {
      return [...list].sort(
        (a, b) => b.year - a.year || b.createdAt.localeCompare(a.createdAt)
      );
    }
    if (sortBy === 'available') {
      return [...list].sort((a, b) => b.availableCopies - a.availableCopies);
    }
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [books, search, activeCategory, availableOnly, sortBy]);

  function openBorrowModal(book: Book, fromScanner = false) {
    if (!user) {
      onOpenAuth('member');
      return;
    }
    setBorrowError(null);
    setDurationDays(7);
    setBarcodeVerified(fromScanner);
    setMemberEmail('');
    setMemberName('');
    setNotes('');
    setSelectedBook(book);
  }

  function closeBorrowModal() {
    setSelectedBook(null);
    onClearBorrowRequest();
  }

  async function handleBorrowSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeModalBook) return;
    setSubmitting(true);
    setBorrowError(null);

    try {
      const payload: Record<string, unknown> = {
        bookId: activeModalBook.id,
        durationDays,
        barcodeVerified: Boolean(borrowRequestBook) || barcodeVerified,
        notes,
      };
      if (user?.role === 'admin' && memberEmail.trim()) {
        payload.memberEmail = memberEmail.trim();
        payload.memberName = memberName.trim();
      }
      const res = await apiRequest<{ loan: Loan; book: Book }>('/api/loans/borrow', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      onBorrowed(res.loan, res.book);
      closeBorrowModal();
    } catch (err) {
      setBorrowError(err instanceof Error ? err.message : 'Gagal memproses peminjaman.');
    } finally {
      setSubmitting(false);
    }
  }

  const dueDatePreview = new Date(Date.now() + durationDays * 86400 * 1000).toLocaleDateString(
    'id-ID',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
  );

  const isSearchingOrFiltering =
    search.trim().length > 0 || activeCategory !== 'Semua' || availableOnly;

  const favoriteBooks = useMemo(() => {
    const favSet = new Set(favoriteIds);
    const list = books.filter((b) => favSet.has(b.id));
    if (sortBy === 'title') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title, 'id'));
    }
    if (sortBy === 'year') {
      return [...list].sort(
        (a, b) => b.year - a.year || b.createdAt.localeCompare(a.createdAt)
      );
    }
    if (sortBy === 'available') {
      return [...list].sort((a, b) => b.availableCopies - a.availableCopies);
    }
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [books, favoriteIds, sortBy]);

  const displayedCatalogBooks = isSearchingOrFiltering ? filteredBooks : favoriteBooks;

  const totalAvailableCopies = useMemo(
    () => books.reduce((sum, b) => sum + b.availableCopies, 0),
    [books]
  );

  return (
    <section className="space-y-8">
      {/* Editorial Hero Banner + Elevated Search & Filter Dock */}
      <div className="space-y-4">
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 text-white p-6 sm:p-8 shadow-sm">
          {/* Auto-Rotating Background Slideshow */}
          {HERO_BACKDROPS.map((slide, idx) => (
            <img
              key={slide.label}
              src={slide.src}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 pointer-events-none ${
                heroSlideIdx === idx ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}
          {/* Measured Contrast Scrim for WCAG AA Readability */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-slate-950/70 via-slate-950/40 to-slate-950/30"
          />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl drop-shadow-sm">
              <div className="text-xs font-medium text-amber-300 mb-2">
                Perpustakaan Digital Terintegrasi
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">
                Katalog Koleksi & Peminjaman Buku Online
              </h1>
              <p className="mt-2.5 text-sm text-white/95 leading-relaxed">
                Telusuri ketersediaan buku di Farris Library secara real-time, filter koleksi yang
                siap dipinjam, dan temukan edisi terbaru dengan lokasi rak fisik yang akurat.
              </p>

              {/* Subtle Interactive Slide Switcher */}
              <div className="mt-4 flex items-center gap-2" aria-label="Pilih latar belakang header">
                {HERO_BACKDROPS.map((slide, idx) => (
                  <button
                    key={slide.label}
                    type="button"
                    onClick={() => setHeroSlideIdx(idx)}
                    aria-label={`Tampilkan latar ${slide.label}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      heroSlideIdx === idx
                        ? 'w-7 bg-amber-400'
                        : 'w-2.5 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="bg-slate-950/55 backdrop-blur-sm border border-white/20 rounded-lg px-4 py-3">
                <div className="text-[11px] text-indigo-200">Total Koleksi</div>
                <div className="text-lg sm:text-xl font-bold font-mono tabular-nums mt-0.5">
                  {books.length} judul
                </div>
              </div>
              <div className="bg-slate-950/55 backdrop-blur-sm border border-white/20 rounded-lg px-4 py-3">
                <div className="text-[11px] text-emerald-200">Siap Dipinjam</div>
                <div className="text-lg sm:text-xl font-bold font-mono text-emerald-300 tabular-nums mt-0.5">
                  {totalAvailableCopies} eks
                </div>
              </div>
              <div className="bg-slate-950/55 backdrop-blur-sm border border-white/20 rounded-lg px-4 py-3">
                <div className="text-[11px] text-amber-200">Rilis Terbaru</div>
                <div className="text-lg sm:text-xl font-bold font-mono text-amber-300 tabular-nums mt-0.5">
                  {newestBooks.length} edisi
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Search + Availability Toggle + Sort Dock */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-xl">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari judul, penulis, kategori, penerbit, rak, atau ISBN..."
                className="w-full pl-9 pr-9 py-2 text-sm bg-slate-50/70 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Hapus kata kunci pencarian"
                  className="p-1 text-slate-400 hover:text-slate-700 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setAvailableOnly((prev) => !prev)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  availableOnly
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-300'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Hanya yang Tersedia ({availableTitleCount})
              </button>

              <div className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-300 rounded-lg hover:border-indigo-300 transition-colors">
                <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <select
                  aria-label="Urutkan koleksi"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="text-xs font-medium text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="newest">Urutkan: Koleksi Terbaru</option>
                  <option value="year">Urutkan: Tahun Terbit Terbaru</option>
                  <option value="available">Urutkan: Stok Terbanyak</option>
                  <option value="title">Urutkan: Judul (A–Z)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 rounded-lg overflow-x-auto max-w-full">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Koleksi Terbaru Showcase (Warm Amber Spotlight Band with Poster-Top Cards) */}
      {!isSearchingOrFiltering && newestBooks.length > 0 && (
        <div className="bg-amber-50/70 rounded-2xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white shadow-xs flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-amber-800">
                  Koleksi Terbaru · Pengadaan {new Date().getFullYear()}
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  Rilis &amp; Pengadaan Terbaru di Farris Library
                </h2>
              </div>
            </div>
            <span className="text-xs font-medium text-amber-900/80 tabular-nums">
              {newestBooks.length} edisi terbaru masuk katalog
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {newestBooks.map((book) => {
              const isAvailable = book.availableCopies > 0;
              const isFav = favoriteIds.includes(book.id);
              return (
                <article
                  key={`newest-${book.id}`}
                  className="group bg-white border border-amber-200/80 rounded-xl overflow-hidden flex flex-col justify-between hover:border-amber-400 hover:shadow-md transition-all duration-200"
                >
                  <div>
                    <div className="relative h-44 w-full bg-slate-100 overflow-hidden border-b border-amber-100">
                      <button
                        type="button"
                        onClick={() => setDetailBook(book)}
                        className="w-full h-full block cursor-pointer"
                      >
                        <BookCover book={book} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(book.id)}
                        aria-label={isFav ? `Hapus ${book.title} dari favorit` : `Tambahkan ${book.title} ke favorit`}
                        className={`absolute top-2.5 right-2.5 p-1.5 rounded-lg shadow-xs backdrop-blur-sm transition-colors cursor-pointer ${
                          isFav
                            ? 'bg-rose-600 text-white hover:bg-rose-700'
                            : 'bg-white/90 text-slate-600 hover:text-rose-600 hover:bg-white'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-white' : ''}`} />
                      </button>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <div className="text-[11px] font-semibold text-amber-800 truncate">
                        Rilis {book.year} · {book.category}
                      </div>
                      <button
                        type="button"
                        onClick={() => setDetailBook(book)}
                        className="text-left text-sm font-semibold text-slate-900 hover:text-indigo-700 leading-snug line-clamp-2 cursor-pointer transition-colors"
                      >
                        {book.title}
                      </button>
                      <div className="text-xs text-slate-600 truncate">{book.author}</div>
                    </div>
                  </div>

                  <div className="px-4 py-3 border-t border-amber-100/80 bg-amber-50/30 flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-medium tabular-nums truncate ${
                        isAvailable ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {isAvailable
                        ? `Tersedia (${book.availableCopies}/${book.totalCopies})`
                        : 'Dipinjam Semua'}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setDetailBook(book)}
                        className="px-2.5 py-1.5 text-xs font-medium text-amber-900 hover:text-amber-950 bg-amber-100/80 hover:bg-amber-200/80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Deskripsi
                      </button>
                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => openBorrowModal(book, false)}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-indigo-600 to-blue-700 hover:from-indigo-700 hover:to-blue-800 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-500 rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Pinjam
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Koleksi Favorit / Hasil Pencarian Band */}
      <div
        className={
          isSearchingOrFiltering
            ? 'space-y-5'
            : 'bg-gradient-to-br from-rose-50/65 via-white to-indigo-50/60 rounded-2xl p-5 sm:p-7 space-y-5'
        }
      >
        {/* Koleksi Favorit / Hasil Pencarian Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            {!isSearchingOrFiltering ? (
              <div className="w-10 h-10 rounded-xl bg-rose-600 text-white shadow-xs flex items-center justify-center shrink-0">
                <Heart className="w-5 h-5 fill-white" />
              </div>
            ) : (
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white shadow-xs flex items-center justify-center shrink-0">
                <Search className="w-5 h-5" />
              </div>
            )}
            <div>
              <div
                className={`text-xs font-semibold ${
                  isSearchingOrFiltering ? 'text-indigo-700' : 'text-rose-700'
                }`}
              >
                {isSearchingOrFiltering
                  ? 'Pencarian & Filter Katalog'
                  : 'Pilihan Pembaca · Daftar Favorit Anda'}
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                {isSearchingOrFiltering ? 'Hasil Pencarian Koleksi' : 'Koleksi Favorit'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
            <span className="font-medium">
              {isSearchingOrFiltering
                ? `Menampilkan ${displayedCatalogBooks.length} dari ${books.length} judul`
                : `${displayedCatalogBooks.length} buku favorit tersimpan`}
            </span>
            {isSearchingOrFiltering && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setActiveCategory('Semua');
                  setAvailableOnly(false);
                }}
                className="text-indigo-700 hover:text-indigo-800 font-semibold cursor-pointer"
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>

        {/* Koleksi Favorit / Search Results Grid */}
        {displayedCatalogBooks.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
            {isSearchingOrFiltering ? (
              <>
                <p className="text-sm font-medium text-slate-900">
                  Tidak ada buku yang sesuai dengan kriteria pencarian Anda.
                </p>
                <p className="text-xs text-slate-500">
                  Coba ubah kata kunci, nonaktifkan filter ketersediaan, atau pilih kategori lain.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setActiveCategory('Semua');
                    setAvailableOnly(false);
                  }}
                  className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
                >
                  Kembali ke Koleksi Favorit
                </button>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-slate-900">
                  Daftar Koleksi Favorit Anda masih kosong.
                </p>
                <p className="text-xs text-slate-500">
                  Klik ikon hati pada buku di Koleksi Terbaru atau gunakan pencarian untuk menambahkan favorit.
                </p>
                <button
                  type="button"
                  onClick={resetDefaultFavorites}
                  className="px-4 py-2 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                >
                  Muat Koleksi Favorit Pilihan
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {displayedCatalogBooks.map((book) => {
              const isAvailable = book.availableCopies > 0;
              const isFav = favoriteIds.includes(book.id);
              return (
                <article
                  key={book.id}
                  className={`group bg-white rounded-xl p-4 flex flex-col justify-between gap-3.5 hover:shadow-md transition-all duration-200 ${
                    isSearchingOrFiltering
                      ? 'border border-slate-200/90 hover:border-indigo-300'
                      : 'border border-rose-200/80 hover:border-rose-400'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start gap-3.5">
                      <button
                        type="button"
                        onClick={() => setDetailBook(book)}
                        className="w-16 aspect-[3/4] rounded-md overflow-hidden border border-slate-200 shrink-0 cursor-pointer"
                      >
                        <BookCover book={book} />
                      </button>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <div
                            className={`text-[11px] font-medium truncate ${
                              isSearchingOrFiltering ? 'text-indigo-700' : 'text-rose-700'
                            }`}
                          >
                            {book.category} · {book.shelfLocation} · {book.year}
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleFavorite(book.id)}
                            aria-label={isFav ? `Hapus ${book.title} dari favorit` : `Tambahkan ${book.title} ke favorit`}
                            className={`p-1 rounded-md transition-colors shrink-0 cursor-pointer ${
                              isFav
                                ? 'text-rose-600 bg-rose-50 hover:bg-rose-100'
                                : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-600' : ''}`} />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDetailBook(book)}
                          className="text-left text-sm font-semibold text-slate-900 hover:text-indigo-700 leading-snug line-clamp-2 cursor-pointer transition-colors"
                        >
                          {book.title}
                        </button>
                        <div className="text-xs text-slate-600 truncate">{book.author}</div>
                      </div>
                    </div>

                    {book.description && (
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {book.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-medium tabular-nums truncate ${
                        isAvailable ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {isAvailable
                        ? `Tersedia (${book.availableCopies}/${book.totalCopies})`
                        : 'Dipinjam Semua'}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setDetailBook(book)}
                        className="px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Deskripsi
                      </button>
                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => openBorrowModal(book, false)}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-indigo-600 to-blue-700 hover:from-indigo-700 hover:to-blue-800 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-500 rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isAvailable ? 'Pinjam' : 'Habis'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Book Detail Modal */}
      {detailBook && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-semibold text-slate-900">Detail Koleksi Buku</h3>
              <button
                type="button"
                onClick={() => setDetailBook(null)}
                className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className="flex flex-col sm:flex-row gap-5">
                <div className="w-32 aspect-[3/4] rounded-md overflow-hidden border border-slate-200 shrink-0">
                  <BookCover book={detailBook} />
                </div>
                <div className="space-y-2 min-w-0">
                  <div className="text-xs text-slate-500">
                    {detailBook.category} · {detailBook.shelfLocation} · Terbit {detailBook.year}
                  </div>
                  <h4 className="text-lg font-bold text-slate-900 leading-snug">
                    {detailBook.title}
                  </h4>
                  <div className="text-xs text-slate-700">
                    Penulis: <span className="font-medium">{detailBook.author}</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    Penerbit: {detailBook.publisher}
                  </div>
                  <div className="text-xs font-mono text-slate-600">
                    ISBN {detailBook.isbn} · Barcode {detailBook.barcode}
                  </div>
                  <div
                    className={`text-xs font-semibold tabular-nums pt-1 ${
                      detailBook.availableCopies > 0 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {detailBook.availableCopies > 0
                      ? `Tersedia ${detailBook.availableCopies} dari ${detailBook.totalCopies} eksemplar`
                      : `Sedang dipinjam semua (0/${detailBook.totalCopies})`}
                  </div>
                </div>
              </div>

              {detailBook.description && (
                <p className="text-xs text-slate-600 leading-relaxed border-t border-slate-200 pt-4">
                  {detailBook.description}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    const target = detailBook;
                    setDetailBook(null);
                    setShelfLocationBook(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Letak Buku ({detailBook.shelfLocation})
                </button>
                <button
                  type="button"
                  disabled={detailBook.availableCopies <= 0}
                  onClick={() => {
                    const target = detailBook;
                    setDetailBook(null);
                    openBorrowModal(target, false);
                  }}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 rounded-md cursor-pointer"
                >
                  {detailBook.availableCopies > 0 ? 'Pinjam Buku Ini' : 'Stok Habis'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Conventional Library Shelf Location Modal */}
      {shelfLocationBook && (() => {
        const guide = getConventionalShelfGuide(shelfLocationBook);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-blue-700" />
                  <h3 className="text-base font-semibold text-slate-900">
                    Letak Buku di Perpustakaan Konvensional
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShelfLocationBook(null)}
                  className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {shelfLocationBook.title}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {shelfLocationBook.author} · {shelfLocationBook.category}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-md text-xs">
                  <div>
                    <div className="text-slate-500">Kode Rak</div>
                    <div className="font-mono font-semibold text-slate-900 mt-0.5">
                      {shelfLocationBook.shelfLocation}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Lantai</div>
                    <div className="font-semibold text-slate-900 mt-0.5">{guide.floor}</div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-slate-500">Zona / Sayap Ruangan</div>
                    <div className="font-medium text-slate-900 mt-0.5">{guide.zone}</div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-slate-500">Posisi Lorong & Nomor Panggil</div>
                    <div className="font-mono text-slate-800 mt-0.5">
                      {guide.aisle} · ISBN {shelfLocationBook.isbn}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-600 leading-relaxed">
                  <span className="font-semibold text-slate-900">Petunjuk Arah: </span>
                  {guide.directions}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      const target = shelfLocationBook;
                      setShelfLocationBook(null);
                      setDetailBook(target);
                    }}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
                  >
                    Kembali ke Deskripsi
                  </button>
                  <button
                    type="button"
                    disabled={shelfLocationBook.availableCopies <= 0}
                    onClick={() => {
                      const target = shelfLocationBook;
                      setShelfLocationBook(null);
                      openBorrowModal(target, false);
                    }}
                    className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 rounded-md cursor-pointer"
                  >
                    {shelfLocationBook.availableCopies > 0 ? 'Pinjam Buku Ini' : 'Stok Habis'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}



      {/* Online Borrow Confirmation Modal */}
      {activeModalBook && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-semibold text-slate-900">
                Konfirmasi Peminjaman Buku
              </h3>
              <button
                type="button"
                onClick={closeBorrowModal}
                className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBorrowSubmit} className="p-6 space-y-4">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md">
                <div className="text-sm font-semibold text-slate-900">
                  {activeModalBook.title}
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  {activeModalBook.author} · Barcode{' '}
                  <span className="font-mono text-slate-900">{activeModalBook.barcode}</span>
                </div>
                {Boolean(borrowRequestBook) && (
                  <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Terverifikasi melalui pemindai barcode
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Durasi Peminjaman
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[3, 7, 14].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setDurationDays(days)}
                      className={`py-2 px-3 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        durationDays === days
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {days} Hari
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  Jatuh tempo pengembalian:{' '}
                  <span className="font-medium text-slate-800">{dueDatePreview}</span>. Pengingat
                  email akan dikirim otomatis 24 jam sebelum jatuh tempo.
                </p>
              </div>

              {user?.role === 'admin' && (
                <div className="pt-2 border-t border-slate-200 space-y-3">
                  <div className="text-xs font-medium text-slate-700">
                    Pinjamkan atas nama anggota (opsional)
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={memberName}
                      onChange={(e) => setMemberName(e.target.value)}
                      placeholder="Nama anggota"
                      className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                    />
                    <input
                      type="email"
                      value={memberEmail}
                      onChange={(e) => setMemberEmail(e.target.value)}
                      placeholder="Email anggota"
                      className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Sirkulasi (Opsional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Misal: Pengambilan di loket utama"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                />
              </div>

              {borrowError && (
                <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{borrowError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeBorrowModal}
                  className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md cursor-pointer"
                >
                  {submitting ? 'Menyimpan...' : 'Konfirmasi Peminjaman'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

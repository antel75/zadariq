import { useShopSundaySchedule, getLiveShopHours } from '@/hooks/useShopSundaySchedule';
import { CityHeading } from '@/components/CityShell';
import { useState, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { SearchBar } from '@/components/SearchBar';
import { BusinessCard } from '@/components/BusinessCard';
import { ReportModal } from '@/components/ReportModal';
import { searchBusinesses, isBusinessOpen, categories } from '@/data/mockData';
import { Business, CategoryId } from '@/data/types';
import { Filter, X } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { useApprovedPlaces } from '@/hooks/useApprovedPlaces';
import { PageSEO } from '@/components/PageSEO';

export default function SearchResults() {
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const initialQ = params.get('q') || '';
  const query = initialQ;
  const [openOnly, setOpenOnly] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | null>(null);
  const [reportTarget, setReportTarget] = useState<Business | null>(null);
  const { data: approvedPlaces } = useApprovedPlaces();

  const {data: sundays} = useShopSundaySchedule();
  const isOpen = useCallback((b: Business) => b.category==='shops' ? (getLiveShopHours(sundays,b.id)?.open ?? isBusinessOpen(b)) : isBusinessOpen(b),[sundays]);
  const results = useMemo(() => {
    let r = searchBusinesses(query, selectedCategory ?? undefined, approvedPlaces);
    if (openOnly) r = r.filter(isOpen);
    return r;
  }, [query, openOnly, selectedCategory, approvedPlaces,isOpen]);

  const openCount = useMemo(() => results.filter(isOpen).length, [results,isOpen]);

  return (
    <div className="city-page">
      <PageSEO
        title="Pretraživanje mjesta u Zadru | ZadarIQ"
        description="Pretraži ljekarne, zubare, dućane, kafiće, restorane i druge poslovne objekte u Zadru."
        path="/search"
      />
      <CityHeading title={t('search.results')} />
      <main className="city-content city-results">
        <SearchBar key={initialQ} initial={initialQ} />
        {/* Category filter chips */}
        <div>
          <div className="city-pills">
            {categories
              .filter(c => c.id !== 'emergency' && c.id !== 'transport' && c.id !== 'medicine')
              .map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id} aria-pressed={isActive}
                    onClick={() => setSelectedCategory(isActive ? null : cat.id)}
                    className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                    }`}
                  >
                    {t(cat.labelKey)}
                    {isActive && <X className="inline ml-1 h-3 w-3" />}
                  </button>
                );
              })}
          </div>
        </div>

        <div className="city-quick">
          <h2 className="text-sm font-semibold text-foreground">
            {query ? '„' + query + '”' : t('health.subAll')} · {results.length}
            {openOnly && (
              <span className="ml-1 text-[hsl(var(--status-open))]">
                · {openCount} {t('status.open').toLowerCase()}
              </span>
            )}
          </h2>
          <button
            aria-pressed={openOnly} onClick={() => setOpenOnly(!openOnly)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              openOnly
                ? 'bg-status-open text-status-open-foreground'
                : 'bg-secondary text-secondary-foreground'
            }`}
          >
            <Filter className="h-3 w-3" />
            {t('action.filter.openNow')}
          </button>
        </div>

        <div className="city-grid">
          {results.map((b) => (
            <BusinessCard key={b.id} business={b} onReport={setReportTarget} />
          ))}
          {results.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground text-sm mb-2">
                {query.trim()
                  ? t('search.noResults') || 'Nema rezultata za ovu pretragu'
                  : t('search.noResults') || 'Nema rezultata'}
              </p>
              {selectedCategory && (
                <button
                  onClick={() => setSelectedCategory(null)}
                  className="text-xs text-primary underline underline-offset-2"
                >
                  {t('search.clearFilter') || 'Ukloni filter kategorije'}
                </button>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
      <ReportModal business={reportTarget} open={!!reportTarget} onClose={() => setReportTarget(null)} />
    </div>
  );
}

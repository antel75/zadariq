import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { CityShell } from "@/components/CityShell";
import { lazy, Suspense } from "react";
import Discover from "./pages/Discover";

const Index = lazy(() => import("./pages/Index"));
const SearchResults = lazy(() => import("./pages/SearchResults"));
const BusinessDetail = lazy(() => import("./pages/BusinessDetail"));
const CategoryBrowse = lazy(() => import("./pages/CategoryBrowse"));
const Emergency = lazy(() => import("./pages/Emergency"));
const ForBusiness = lazy(() => import("./pages/ForBusiness"));
const Transport = lazy(() => import("./pages/Transport"));
const Parking = lazy(() => import("./pages/Parking"));
const Cinema = lazy(() => import("./pages/Cinema"));
const Watch = lazy(() => import("./pages/Watch"));
const KinoZona = lazy(() => import("./pages/KinoZona"));
const PublicServices = lazy(() => import("./pages/PublicServices"));
const PublicServicesMenu = lazy(() => import("./pages/PublicServicesMenu"));
const UtilityCompanies = lazy(() => import("./pages/UtilityCompanies"));
const DigitalZadar = lazy(() => import("./pages/DigitalZadar"));
const AdminLogin = lazy(() => import("./pages/AdminLogin"));
const AdminSignup = lazy(() => import("./pages/AdminSignup"));
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const PravneInformacije = lazy(() => import("./pages/PravneInformacije"));
const AddCafe = lazy(() => import("./pages/AddCafe"));
const EvChargers = lazy(() => import("./pages/EvChargers"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Znamenitosti = lazy(() => import("./pages/Znamenitosti"));
const ZadarQuest = lazy(() => import("./pages/ZadarQuest"));
const CityRadar = lazy(() => import("./pages/CityRadar"));
const Place = lazy(() => import("./pages/Place"));
const Join = lazy(() => import("./pages/Join"));
const OwnerLogin = lazy(() => import("./pages/owner/Login"));
const OwnerDashboard = lazy(() => import("./pages/owner/Dashboard"));
const OwnerClaim = lazy(() => import("./pages/owner/Claim"));
const OwnerCreate = lazy(() => import("./pages/owner/Create"));
const OwnerVerify = lazy(() => import("./pages/owner/Verify"));
const OwnerOffers = lazy(() => import("./pages/owner/Offers"));
const OwnerEdit = lazy(() => import("./pages/owner/Edit"));
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Events = lazy(() => import("./pages/Events"));
const EmailConfirmed = lazy(() => import("./pages/EmailConfirmed"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));

const DataSources = lazy(() => import("./pages/DataSources"));
const Marenda = lazy(() => import("./pages/Marenda"));
const Pozadine = lazy(() => import("./pages/Pozadine"));
const Autori = lazy(() => import("./pages/Autori"));
const Izlozbe = lazy(() => import("./pages/Izlozbe"));
const Puls = lazy(() => import("./pages/Puls"));
const Izleti = lazy(() => import("./pages/Izleti"));
const Prognoza = lazy(() => import("./pages/Prognoza"));
const ZadarDanas = lazy(() => import("./pages/ZadarDanas"));

const queryClient = new QueryClient();

// Keep invitation links issued before /autori became a public exhibition.
function AuthorEntry() {
  const { hash } = useLocation();
  return new URLSearchParams(hash.slice(1)).has('poziv')
    ? <Navigate replace to={{ pathname: '/autori/prijava', hash }} />
    : <Izlozbe />;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <LanguageProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Suspense fallback={<div role="status" className="p-8 text-center">Učitavanje…</div>}>
              <Routes>
                <Route path="/" element={<Discover />} />
                <Route path="/otkrice/:slug" element={<Discover />} />
                <Route path="/spremljeno" element={<Discover />} />
                <Route path="/cijene" element={<Discover />} />
                <Route element={<CityShell />}>
                  <Route path="/grad" element={<Index />} />
                  <Route path="/search" element={<SearchResults />} />
                  <Route path="/business/:id" element={<BusinessDetail />} />
                  <Route path="/business/:id/panel" element={<Navigate to="/owner/dashboard" replace />} />
                  <Route path="/category/:categoryId" element={<CategoryBrowse />} />
                  <Route path="/emergency" element={<Emergency />} />
                  <Route path="/for-business" element={<ForBusiness />} />
                  <Route path="/transport" element={<Transport />} />
                  <Route path="/parking" element={<Parking />} />
                  <Route path="/cinema" element={<Cinema />} />
                  <Route path="/gledaj/:id?" element={<Watch />} />
                  <Route path="/kino-zona" element={<KinoZona />} />
                  <Route path="/public-services" element={<PublicServicesMenu />} />
                  <Route path="/public-services/:orgId" element={<PublicServices />} />
                  <Route path="/utility-companies" element={<UtilityCompanies />} />
                  <Route path="/digital-zadar" element={<DigitalZadar />} />
                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route path="/admin/signup" element={<AdminSignup />} />
                  <Route path="/admin" element={<AdminPanel />} />
                  <Route path="/pravne-informacije" element={<PravneInformacije />} />
                  <Route path="/add-cafe" element={<AddCafe />} />
                  <Route path="/ev-chargers" element={<EvChargers />} />
                  <Route path="/data-sources" element={<DataSources />} />
                  <Route path="/events" element={<Events />} />
                  <Route path="/marenda" element={<Marenda />} />
                  <Route path="/pozadine" element={<Pozadine />} />
                  <Route path="/pozadine/:photoId" element={<Pozadine />} />
                  <Route path="/autori" element={<AuthorEntry />} />
                  <Route path="/autori/prijava" element={<Autori />} />
                  <Route path="/autori/:slug" element={<Izlozbe />} />
                  <Route path="/puls" element={<Puls />} />
                  <Route path="/izleti" element={<Izleti />} />
                  <Route path="/prognoza" element={<Prognoza />} />
                  <Route path="/danas" element={<ZadarDanas />} />
                  <Route path="/znamenitosti" element={<Znamenitosti />} />
                  <Route path="/quest" element={<ZadarQuest />} />
                  <Route path="/radar" element={<CityRadar />} />
                  <Route path="/sunday-radar" element={<Navigate to="/radar?layer=sunday" replace />} />
                  <Route path="/place" element={<Place />} />
                  <Route path="/join" element={<Join />} />
                  <Route path="/owner/reset-password" element={<ResetPassword loginPath="/owner/login" />} />
                  <Route path="/owner/login" element={<OwnerLogin />} />
                  <Route path="/owner/dashboard" element={<OwnerDashboard />} />
                  <Route path="/owner/claim" element={<OwnerClaim />} />
                  <Route path="/owner/create" element={<OwnerCreate />} />
                  <Route path="/owner/verify" element={<OwnerVerify />} />
                  <Route path="/owner/offers" element={<OwnerOffers />} />
                  <Route path="/owner/edit/:id" element={<OwnerEdit />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/email-confirmed" element={<EmailConfirmed />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
      </LanguageProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;

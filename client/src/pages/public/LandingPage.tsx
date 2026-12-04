import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Bath,
  BedDouble,
  Check,
  Heart,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useListings } from "../../hooks/ListingsContext";
import { useFavorites } from "../../hooks/FavouritesContext";
import { useAuth } from "../../hooks/AuthContext";

const photos = [
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=900&q=85",
];

const features = [
  {
    icon: Search,
    title: "A search that gets you",
    description:
      "Filter by the things that matter, from neighbourhood to monthly budget.",
  },
  {
    icon: Heart,
    title: "Keep the good ones close",
    description:
      "Save your favourites and pick up your search whenever you're ready.",
  },
  {
    icon: ShieldCheck,
    title: "A clearer way to move",
    description: "See the details upfront and reach out to landlords directly.",
  },
];

const rise = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0 },
};

export default function LandingPage() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { listings } = useListings();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { user } = useAuth();
  const homes = useMemo(
    () =>
      listings.filter((listing) => listing.status === "available").slice(0, 3),
    [listings],
  );

  const formatRent = (rent: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(rent) || 0);

  return (
    <main className="dwello-landing overflow-hidden bg-white">
      <section className="landing-hero relative isolate bg-[#f7f5f1]">
        <div className="pointer-events-none absolute -right-32 -top-40 h-[34rem] w-[34rem] rounded-full bg-[#eadfd1]/65 blur-3xl" />
        <div className="landing-hero-inner mx-auto grid max-w-[1320px] items-center gap-12 px-5 pb-16 pt-12 sm:px-8 sm:pb-20 sm:pt-16 lg:min-h-[650px] lg:grid-cols-[0.88fr_1.12fr] lg:gap-8 lg:px-12 lg:py-20">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={rise}
            transition={{
              duration: reduceMotion ? 0 : 0.65,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative z-10"
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#e7ddd1] bg-white/80 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.13em] text-[#7e6651] shadow-sm">
              <Sparkles size={14} className="text-brand" /> Find your place in
              the world
            </div>
            <h1 className="max-w-[660px] font-display text-[44px] font-medium leading-[1.08] tracking-tight text-[#242424] sm:text-6xl lg:text-[70px]">
              Come home to{" "}
              <span className="font-editorial text-brand">somewhere</span> new.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-[#68655f] sm:text-lg">
              Thoughtful rentals for the life you’re building. Explore homes,
              find your neighbourhood, and make your next move feel right.
            </p>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                const formData = new FormData(event.currentTarget);
                const location = String(formData.get("search") ?? "").trim();
                navigate(
                  location
                    ? `/properties?search=${encodeURIComponent(location)}`
                    : "/properties",
                );
              }}
              className="landing-search mt-8 flex max-w-[590px] flex-col gap-2 rounded-2xl border border-[#ece8e1] bg-white p-2 shadow-[0_18px_55px_rgba(52,43,32,0.1)] sm:flex-row sm:items-center"
            >
              <label className="flex min-h-12 flex-1 items-center gap-3 px-3">
                <MapPin size={19} className="shrink-0 text-brand" />
                <input
                  name="search"
                  aria-label="Search location"
                  placeholder="Where do you want to live?"
                  className="w-full bg-transparent text-sm font-semibold text-ink outline-none placeholder:font-medium placeholder:text-[#a09c95]"
                />
              </label>
              <Link
                to="/properties"
                className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-extrabold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-lg"
              >
                <Search size={17} /> Explore homes{" "}
                <ArrowRight
                  size={16}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>
            </form>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-[#77736c]">
              <span className="inline-flex items-center gap-2">
                <Check size={15} className="text-success" /> Browse freely, no
                sign-up needed
              </span>
              <span className="hidden h-1 w-1 rounded-full bg-[#c6beb3] sm:block" />
              <span>Made for your next chapter</span>
            </div>
          </motion.div>

          <div className="landing-collage relative mx-auto h-[390px] w-full max-w-[650px] sm:h-[490px] lg:h-[525px]">
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.75, delay: 0.12 }}
              className="landing-photo-main absolute right-0 top-2 h-[83%] w-[78%] overflow-hidden rounded-[34px] shadow-[0_30px_80px_rgba(47,37,26,0.22)] sm:rounded-[42px]"
            >
              <img
                src={photos[0]}
                alt="Sunlit modern rental home with a welcoming living space"
                className="h-full w-full object-cover transition-transform duration-1000 hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/5" />
              <div className="absolute bottom-6 left-6 text-white sm:bottom-8 sm:left-8">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-white/75">
                  A place to settle in
                </p>
                <p className="mt-2 font-display text-2xl sm:text-3xl">
                  Room for real life.
                </p>
              </div>
            </motion.div>
            <motion.div
              animate={reduceMotion ? undefined : { y: [0, -10, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className="landing-photo-small absolute bottom-0 left-0 h-[45%] w-[46%] overflow-hidden rounded-[28px] border-[7px] border-[#f7f5f1] shadow-[0_18px_45px_rgba(47,37,26,0.2)] sm:rounded-[34px] sm:border-[9px]"
            >
              <img
                src={photos[1]}
                alt="Warm, contemporary apartment interior"
                className="h-full w-full object-cover"
              />
            </motion.div>
            <motion.div
              animate={reduceMotion ? undefined : { y: [0, 8, 0] }}
              transition={{
                duration: 6,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 0.4,
              }}
              className="landing-photo-top absolute right-[1%] top-0 h-[25%] w-[30%] overflow-hidden rounded-[24px] border-[6px] border-[#f7f5f1] shadow-xl sm:rounded-[28px] sm:border-[8px]"
            >
              <img
                src={photos[2]}
                alt="Bright home with an airy dining area"
                className="h-full w-full object-cover"
              />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.65, duration: 0.5 }}
              className="landing-float-card absolute bottom-[12%] right-0 flex items-center gap-3 rounded-2xl border border-white/70 bg-white/95 p-3.5 shadow-card backdrop-blur sm:-right-3 sm:p-4"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f8eee8] text-brand">
                <Heart size={18} className="fill-brand/15" />
              </span>
              <span>
                <span className="block text-xs font-extrabold text-ink">
                  Find your kind of home
                </span>
                <span className="mt-0.5 block text-[10px] font-semibold text-muted">
                  Start with what matters to you
                </span>
              </span>
            </motion.div>
            <div className="landing-photo-ring absolute left-[4%] top-[11%] -z-10 h-24 w-24 rounded-full border border-[#d9c9b5] sm:h-32 sm:w-32" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          variants={rise}
          transition={{ duration: 0.55 }}
          className="mb-9 flex flex-col justify-between gap-5 sm:mb-11 sm:flex-row sm:items-end"
        >
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.19em] text-brand">
              A good place to begin
            </p>
            <h2 className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">
              Homes with room to be you.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-muted sm:text-base">
              A few places to spark your imagination. Your next favourite might
              be just around the corner.
            </p>
          </div>
          <Link
            to="/properties"
            className="group inline-flex items-center gap-2 self-start text-sm font-extrabold text-brand sm:self-auto"
          >
            See all homes{" "}
            <ArrowRight
              size={16}
              className="transition-transform group-hover:translate-x-1"
            />
          </Link>
        </motion.div>

        {homes.length > 0 ? (
          <div className="landing-listing-grid grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {homes.map((home, index) => (
              <motion.article
                key={home.id}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.18 }}
                variants={rise}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="group overflow-hidden rounded-[22px] border border-[#eeece8] bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-hover"
              >
                <Link to={`/properties/${home.id}`} className="block">
                  <div className="relative aspect-[1.35/1] overflow-hidden bg-surface-muted">
                    <img
                      src={home.image || photos[index]}
                      alt={home.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-success shadow-sm">
                      Available
                    </span>
                    <span className="absolute bottom-4 left-4 rounded-lg bg-ink/75 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
                      {home.propertyType}
                    </span>
                  </div>
                </Link>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={`/properties/${home.id}`}
                        className="block truncate text-base font-extrabold text-ink transition-colors hover:text-brand"
                      >
                        {home.title}
                      </Link>
                      <p className="mt-1.5 flex items-center gap-1.5 truncate text-xs font-medium text-muted">
                        <MapPin size={13} className="shrink-0 text-brand" />
                        {home.location}, {home.city}
                      </p>
                    </div>
                    {user?.role !== "landlord" && (
                      <button
                        type="button"
                        aria-label={
                          isFavorite(home.id)
                            ? "Remove from saved homes"
                            : "Save home"
                        }
                        onClick={() => void toggleFavorite(home.id)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-muted transition-colors hover:border-brand/30 hover:text-brand"
                      >
                        <Heart
                          size={16}
                          className={
                            isFavorite(home.id) ? "fill-brand text-brand" : ""
                          }
                        />
                      </button>
                    )}
                  </div>
                  <div className="mt-4 flex items-center gap-4 border-t border-border pt-3 text-xs font-semibold text-ink-secondary">
                    <span className="inline-flex items-center gap-1.5">
                      <BedDouble size={15} className="text-muted" />
                      {home.bedrooms} beds
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Bath size={15} className="text-muted" />
                      {home.bathrooms} baths
                    </span>
                    <span className="ml-auto font-extrabold text-ink">
                      {formatRent(home.rent)}
                      <span className="font-semibold text-muted"> / mo</span>
                    </span>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {photos.map((photo, index) => (
              <Link
                to="/properties"
                key={photo}
                className="group relative aspect-[1.35/1] overflow-hidden rounded-[22px] bg-surface-muted"
              >
                <img
                  src={photo}
                  alt={
                    [
                      "A calm, sunlit living room",
                      "A thoughtfully furnished modern home",
                      "A bright and welcoming rental interior",
                    ][index]
                  }
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-5 pt-14 font-display text-xl text-white">
                  Explore the possibilities{" "}
                  <ArrowRight size={16} className="ml-2 inline" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="bg-[#f7f5f1]">
        <div className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[0.19em] text-brand">
              A more considered search
            </p>
            <h2 className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">
              Good moves start with clarity.
            </h2>
            <p className="mt-4 text-sm leading-7 text-muted sm:text-base">
              Your next home is a big decision. We make the search feel a little
              more human.
            </p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3 md:gap-5">
            {features.map(({ icon: Icon, title, description }, index) => (
              <motion.article
                key={title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={rise}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="rounded-[22px] border border-[#eae6df] bg-white p-6 transition-transform duration-300 hover:-translate-y-1 sm:p-7"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-light text-brand">
                  <Icon size={21} />
                </span>
                <h3 className="mt-5 text-base font-extrabold text-ink">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-7 text-muted">
                  {description}
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="relative mx-auto max-w-[1320px] overflow-hidden rounded-[30px] bg-[#282522] px-6 py-12 text-center sm:px-12 sm:py-16"
        >
          <img
            src={photos[2]}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#282522] via-[#282522]/90 to-[#282522]/70" />
          <div className="absolute -right-20 -top-32 h-72 w-72 rounded-full bg-brand/30 blur-3xl" />
          <div className="relative mx-auto max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-red-300">
              Your next chapter starts here
            </p>
            <h2 className="landing-cta-title mt-3 font-display text-3xl font-medium text-white sm:text-5xl">
              Let’s find a place that feels like yours.
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-white/70 sm:text-base">
              Take the first step toward a home you’ll love coming back to.
            </p>
            <Link
              to="/properties"
              className="group mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-extrabold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-lg"
            >
              Browse available homes{" "}
              <ArrowRight
                size={17}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
          </div>
        </motion.div>
      </section>
    </main>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import Navbar from "../components/Navbar";
import CategoryNavbar from "../components/CategoryNavbar";
import DealCard from "../components/DealCard";
import ProductCard from "../components/ProductCard";
import HeroCarousel from "../components/HeroCarousel";
import Footer from "../components/Footer";
import useRevealOnScroll from "../hooks/useRevealOnScroll";

function getGroupPrice(deal) {
  if (deal.activeTierPrice !== undefined && deal.activeTierPrice !== null) {
    return Number(deal.activeTierPrice);
  }
  if (!Array.isArray(deal.tiers) || deal.tiers.length === 0) {
    return Number(deal.originalPrice) || Number.POSITIVE_INFINITY;
  }
  const joined = deal.joinedUsers ?? 0;
  const sortedTiers = [...deal.tiers].sort((a, b) => b.minUsers - a.minUsers);
  const activeTier = sortedTiers.find((tier) => joined >= tier.minUsers);
  return Number(activeTier?.price ?? sortedTiers[sortedTiers.length - 1].price);
}

function getDiscount(deal) {
  const original = Number(deal.originalPrice);
  const current = getGroupPrice(deal);
  return original > 0 && Number.isFinite(current)
    ? Math.max(0, Math.round(((original - current) / original) * 100))
    : 0;
}

function getCategory(deal) {
  const category = deal.category ?? deal.product?.category ?? "";
  if (typeof category === "string") return category.trim();
  return category?.name ?? category?.label ?? "";
}

function DealCardEntry({ deal }) {
  return (
    <DealCard
      id={deal._id}
      title={deal.title}
      image={deal.image}
      originalPrice={deal.originalPrice}
      tiers={deal.tiers}
      activeTierPrice={deal.activeTierPrice}
      joined={deal.joinedUsers}
      target={deal.targetMembers}
      seller={deal.seller}
      daysLeft={deal.daysLeft}
    />
  );
}

function DealSkeletonCard() {
  return (
    <div className="card h-100 overflow-hidden">
      <div className="shimmer-skeleton shimmer-image" />
      <div className="card-body p-4">
        <div className="shimmer-skeleton shimmer-line medium" />
        <div className="shimmer-skeleton shimmer-line short" />
        <div className="shimmer-skeleton shimmer-line medium mt-4" />
        <div className="shimmer-skeleton shimmer-line" />
        <div className="shimmer-skeleton shimmer-action" />
      </div>
    </div>
  );
}

function DealShelf({ title, eyebrow, deals, emptyText, loading }) {
  const shelfRef = useRef(null);
  const moveShelf = (direction) => {
    shelfRef.current?.scrollBy({
      left: direction * Math.max(280, shelfRef.current.clientWidth * 0.72),
      behavior: "smooth",
    });
  };

  return (
    <section className="market-shelf-section reveal-up">
      <div className="shelf-heading">
        <div>
          <span className="shelf-kicker">{eyebrow}</span>
          <h2 className="shelf-title">{title}</h2>
        </div>
        <div className="shelf-controls">
          <button type="button" className="shelf-arrow" onClick={() => moveShelf(-1)} aria-label={`Scroll ${title} left`}>
            <i className="bi bi-arrow-left" />
          </button>
          <button type="button" className="shelf-arrow" onClick={() => moveShelf(1)} aria-label={`Scroll ${title} right`}>
            <i className="bi bi-arrow-right" />
          </button>
        </div>
      </div>
      {loading ? (
        <div className="shelf-track">
          {[0, 1, 2].map((item) => (
            <div className="shelf-slide" key={item}><DealSkeletonCard /></div>
          ))}
        </div>
      ) : deals.length > 0 ? (
        <div className="shelf-viewport">
          <div className="shelf-track" ref={shelfRef} tabIndex={0} aria-label={`${title} deals`}>
            {deals.map((deal) => (
              <div className="shelf-slide" key={deal._id}><DealCardEntry deal={deal} /></div>
            ))}
          </div>
        </div>
      ) : (
        <div className="shelf-empty">{emptyText}</div>
      )}
    </section>
  );
}

function Home() {
  const [deals, setDeals] = useState([]);
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingDeals, setLoadingDeals] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState("ending");

  useRevealOnScroll();

  useEffect(() => {
    Promise.all([
      axios.get("/deals"),
      axios.get("/products"),
    ])
      .then(([dealRes, prodRes]) => {
        if (dealRes.data.success && Array.isArray(dealRes.data.deals)) {
          setDeals(dealRes.data.deals);
        }
        if (prodRes.data.success && Array.isArray(prodRes.data.products)) {
          setProducts(prodRes.data.products);
        }
      })
      .catch((err) => console.error("Database fetch failed on deployment sequence:", err))
      .finally(() => setLoadingDeals(false));
  }, []);

  const activeDeals = useMemo(
    () => deals.filter((deal) => deal && deal.status === "active" && deal.title),
    [deals]
  );
  const query = searchTerm.trim().toLowerCase();
  const categories = useMemo(
    () => [...new Set(activeDeals.map(getCategory).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [activeDeals]
  );

  const filteredDeals = useMemo(() => {
    const matches = activeDeals.filter((deal) => {
      const matchesSearch = deal.title.toLowerCase().includes(query);
      const matchesCategory =
        selectedCategory === "all" ||
        getCategory(deal).toLowerCase() === selectedCategory.toLowerCase();
      return matchesSearch && matchesCategory;
    });

    return matches.sort((a, b) => {
      if (sortBy === "discount") return getDiscount(b) - getDiscount(a);
      if (sortBy === "joined") return (b.joinedUsers ?? 0) - (a.joinedUsers ?? 0);
      if (sortBy === "price") return getGroupPrice(a) - getGroupPrice(b);
      return (a.daysLeft ?? Number.POSITIVE_INFINITY) - (b.daysLeft ?? Number.POSITIVE_INFINITY);
    });
  }, [activeDeals, query, selectedCategory, sortBy]);

  const spotlightDeals = useMemo(
    () => [...activeDeals].sort((a, b) => getDiscount(b) - getDiscount(a)).slice(0, 4),
    [activeDeals]
  );

  const endingSoonDeals = useMemo(
    () => [...filteredDeals].sort((a, b) => (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity)).slice(0, 8),
    [filteredDeals]
  );

  const almostUnlockedDeals = useMemo(
    () =>
      [...filteredDeals]
        .filter((deal) => Number(deal.targetMembers) > 0)
        .sort(
          (a, b) =>
            Math.max(0, a.targetMembers - (a.joinedUsers ?? 0)) -
            Math.max(0, b.targetMembers - (b.joinedUsers ?? 0))
        )
        .slice(0, 8),
    [filteredDeals]
  );

  const filteredProducts = useMemo(
    () =>
      products.filter(
        (product) => product?.title && product.title.toLowerCase().includes(query)
      ),
    [products, query]
  );

  const avgSavings = useMemo(() => {
    const savings = activeDeals
      .map((deal) => {
        const original = Number(deal.originalPrice);
        const current = getGroupPrice(deal);
        return original > 0 && Number.isFinite(current)
          ? Math.max(0, ((original - current) / original) * 100)
          : null;
      })
      .filter((saving) => saving !== null);
    return savings.length
      ? `${Math.round(savings.reduce((sum, saving) => sum + saving, 0) / savings.length)}%`
      : "—";
  }, [activeDeals]);

  const unlockedTierCount = activeDeals.reduce(
    (count, deal) =>
      count + (deal.tiers || []).filter((tier) => (deal.joinedUsers ?? 0) >= tier.minUsers).length,
    0
  );
  const hasFilters = selectedCategory !== "all" || sortBy !== "ending" || Boolean(query);

  const clearFilters = () => {
    setSelectedCategory("all");
    setSortBy("ending");
    setSearchTerm("");
  };

  return (
    <>
      <Navbar searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
      <CategoryNavbar />

      <main>
        <HeroCarousel deals={spotlightDeals} />

        <div className="container">
          <section className="market-metrics reveal-up" aria-label="Marketplace live metrics">
            <div className="market-metric">
              <span className="market-metric-icon"><i className="bi bi-broadcast-pin" /></span>
              <span><strong className="numeric">{activeDeals.length}</strong><small>Active deals</small></span>
            </div>
            <div className="market-metric">
              <span className="market-metric-icon"><i className="bi bi-graph-down-arrow" /></span>
              <span><strong className="numeric">{avgSavings}</strong><small>Avg. group savings</small></span>
            </div>
            <div className="market-metric">
              <span className="market-metric-icon"><i className="bi bi-unlock" /></span>
              <span><strong className="numeric">{unlockedTierCount}</strong><small>Tiers unlocked</small></span>
            </div>
            <div className="market-metric">
              <span className="market-metric-icon"><i className="bi bi-shield-check" /></span>
              <span><strong>Buyer protection</strong><small>Secure checkout</small></span>
            </div>
          </section>

          <DealShelf
            title="Ending soon"
            eyebrow="A LITTLE TIME LEFT"
            deals={endingSoonDeals}
            emptyText="No active deals are ending soon. Check back for the next drop."
            loading={loadingDeals}
          />
          <DealShelf
            title="Almost unlocked"
            eyebrow="THE NEXT PRICE IS CLOSE"
            deals={almostUnlockedDeals}
            emptyText="More groups are forming. Join a deal to get the next price drop moving."
            loading={loadingDeals}
          />
        </div>

        <section className="market-filter-sticky">
          <div className="container">
            <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3 market-filter-row">
              <div className="category-filter-list" role="group" aria-label="Filter deals by category">
                <button
                  type="button"
                  className={`filter-chip ${selectedCategory === "all" ? "active" : ""}`}
                  onClick={() => setSelectedCategory("all")}
                  aria-pressed={selectedCategory === "all"}
                >
                  All categories
                </button>
                {categories.map((category) => (
                  <button
                    type="button"
                    className={`filter-chip ${selectedCategory === category ? "active" : ""}`}
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    aria-pressed={selectedCategory === category}
                  >
                    {category}
                  </button>
                ))}
              </div>
              <div className="d-flex align-items-center gap-3 market-filter-actions">
                {hasFilters && (
                  <button type="button" className="clear-filter-chip" onClick={clearFilters}>
                    <i className="bi bi-x-circle" /> Clear filters
                  </button>
                )}
                <label className="d-flex align-items-center gap-2 mb-0">
                  <span className="d-none d-sm-inline small text-muted">Sort</span>
                  <select
                    className="form-select market-sort"
                    value={sortBy}
                    onChange={(event) => setSortBy(event.target.value)}
                    aria-label="Sort group deals"
                  >
                    <option value="ending">Ending soon</option>
                    <option value="discount">Biggest discount</option>
                    <option value="joined">Most joined</option>
                    <option value="price">Price: Low–High</option>
                  </select>
                </label>
                <span className="results-count">{filteredDeals.length} results</span>
              </div>
            </div>
          </div>
        </section>

        <section className="container pb-3 reveal-up" id="marketplace">
          <div className="d-flex align-items-end justify-content-between gap-3 mb-3">
            <div>
              <span className="shelf-kicker">FIND YOUR NEXT DROP</span>
              <h2 className="shelf-title">Explore group deals</h2>
            </div>
            <span className="results-count d-none d-sm-inline">{filteredDeals.length} live deals</span>
          </div>

          {loadingDeals ? (
            <div className="marketplace-grid">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((item) => (
                <DealSkeletonCard key={item} />
              ))}
            </div>
          ) : filteredDeals.length > 0 ? (
            <div className="marketplace-grid">
              {filteredDeals.map((deal) => (
                <div key={deal._id}><DealCardEntry deal={deal} /></div>
              ))}
            </div>
          ) : (
            <div className="shelf-empty">
              <i className="bi bi-search me-2" />
              {query || selectedCategory !== "all"
                ? "No group deals match those filters."
                : "There are no active group deals right now. Check back soon."}
            </div>
          )}
        </section>

        <section className="drop-explainer reveal-up">
          <div className="container">
            <div className="text-center">
              <span className="shelf-kicker text-uppercase" style={{ color: "#93c5fd" }}>A BETTER PRICE, BY DESIGN</span>
              <h2 className="h2 mt-2">How GroupBuy drops prices</h2>
              <p className="drop-explainer-lede">
                A simple group goal turns shared interest into a better price for everyone.
              </p>
            </div>
            <div className="row g-3">
              {[
                { icon: "bi-people", step: "01", title: "Join a live deal", copy: "Choose a product and join its active buying group." },
                { icon: "bi-unlock", step: "02", title: "Unlock lower tiers", copy: "As the group grows, it moves toward better price milestones." },
                { icon: "bi-bag-check", step: "03", title: "Everyone saves", copy: "The unlocked group price is there for members to enjoy." },
              ].map((item) => (
                <div className="col-md-4" key={item.step}>
                  <article className="drop-step">
                    <span className="drop-step-icon"><i className={`bi ${item.icon}`} /></span>
                    <span className="drop-step-number">STEP {item.step}</span>
                    <h3>{item.title}</h3>
                    <p>{item.copy}</p>
                  </article>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="container market-products reveal-up">
          <div className="d-flex align-items-end justify-content-between gap-3 mb-3">
            <div>
              <span className="shelf-kicker">JUST LANDED</span>
              <h2 className="shelf-title">Marketplace finds</h2>
            </div>
            <Link to="/search?q=" className="small fw-semibold text-decoration-none">
              Browse products <i className="bi bi-arrow-right ms-1" />
            </Link>
          </div>
          {loadingDeals ? (
            <div className="marketplace-grid">
              {[0, 1, 2, 3].map((item) => (
                <div className="card p-3" key={item}>
                  <div className="shimmer-skeleton shimmer-image" />
                  <div className="shimmer-skeleton shimmer-line medium mt-3" />
                  <div className="shimmer-skeleton shimmer-line short" />
                </div>
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="product-shelf">
              {filteredProducts.slice(0, 8).map((product) => (
                <ProductCard
                  key={product._id}
                  id={product._id}
                  title={product.title}
                  image={product.image}
                  price={product.price}
                  category={product.category}
                  seller={product.seller}
                  stock={product.stock}
                />
              ))}
            </div>
          ) : (
            <div className="shelf-empty">
              {query ? `No products match "${searchTerm}".` : "New marketplace picks are on their way."}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Home;

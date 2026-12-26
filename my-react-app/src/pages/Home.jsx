import Navbar from "../components/Navbar";
import CategoryCard from "../components/CategoryCard";
import CategoryNavbar from "../components/CategoryNavbar";
import Footer from "../components/Footer";
import DealCard from "../components/DealCard";
import ProductCard from "../components/ProductCard";
import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import axios from "axios";

function getDealPrice(deal) {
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

function Home() {
  const [deals, setDeals] = useState([]);
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingDeals, setLoadingDeals] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all");
  const [sortBy, setSortBy] = useState("popular");

  useEffect(() => {
    // axios automatically prepends the baseURL + /api from App.jsx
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

  const activeDealsOnly = useMemo(
    () => deals.filter((deal) => deal && deal.status === "active" && deal.title),
    [deals]
  );
  const query = searchTerm.trim().toLowerCase();

  const filteredDeals = useMemo(() => {
    const matches = activeDealsOnly.filter((deal) =>
      deal.title.toLowerCase().includes(query)
    );
    return matches.sort((a, b) => {
      if (sortBy === "ending") return (a.daysLeft ?? 0) - (b.daysLeft ?? 0);
      if (sortBy === "price-low") return getDealPrice(a) - getDealPrice(b);
      return (b.joinedUsers ?? 0) - (a.joinedUsers ?? 0);
    });
  }, [activeDealsOnly, query, sortBy]);

  const filteredProducts = useMemo(() => {
    const matches = products.filter(
      (product) => product?.title && product.title.toLowerCase().includes(query)
    );
    if (sortBy === "price-low") {
      return matches.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    }
    return matches;
  }, [products, query, sortBy]);

  const totalJoined = activeDealsOnly.reduce(
    (sum, deal) => sum + (Number(deal.joinedUsers) || 0),
    0
  );

  const categoryCards = [
    {
      title: "Top Electronics | Up to 55% off",
      items: [
        { image: "/earph.jpg", label: "Headphones" },
        { image: "/smartw.jpg", label: "Smart Watch" },
        { image: "/key.jpg", label: "Keyboard" },
        { image: "/mouse.avif", label: "Mouse" },
      ],
    },
    {
      title: "Upgrade your kitchen | Up to 50% off",
      items: [
        { image: "/cookware.jpg", label: "Cookware" },
        { image: "/mixer.jpg", label: "Mixer" },
        { image: "/store.jpg", label: "Storage" },
        { image: "/furniture.jpg", label: "Furniture" },
      ],
    },
    {
      title: "Fashion picks | Up to 70% off",
      items: [
        { image: "/shoe.jpg", label: "Shoes" },
        { image: "/dumbells.jpg", label: "Dumbbells" },
        { image: "/bicyle.jpg", label: "Bicycle" },
        { image: "/football.jpg", label: "Football" },
      ],
    },
  ];

  const DealRow = ({ list, emptyMsg }) =>
    list.length === 0 ? (
      <div className="text-center py-5 bg-white rounded-4 border">
        <i className="bi bi-search fs-2 text-secondary" />
        <p className="text-muted mt-2 mb-0">{emptyMsg}</p>
      </div>
    ) : (
      <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
        {list.map((deal) => (
          <div key={deal._id} className="col">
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
          </div>
        ))}
      </div>
    );

  const DealSkeletons = () => (
    <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4 placeholder-glow" aria-label="Loading group deals">
      {[0, 1, 2].map((item) => (
        <div className="col" key={item}>
          <div className="card h-100 overflow-hidden">
            <div className="placeholder w-100 skeleton-image" />
            <div className="card-body p-4">
              <span className="placeholder col-8 mb-3" />
              <span className="placeholder col-5 mb-4" />
              <span className="placeholder col-4 mb-2" />
              <span className="placeholder col-12 skeleton-bar mb-4" />
              <span className="placeholder col-12 skeleton-cta" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <>
      <Navbar searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
      <CategoryNavbar />

      <main>
        <section className="container home-hero-section py-4 py-lg-5">
          <div className="home-hero rounded-4 overflow-hidden">
            <div className="row align-items-center g-0">
              <div className="col-lg-7 p-4 p-md-5">
                <span className="hero-eyebrow"><span className="live-dot" /> COMMUNITY-POWERED SAVINGS</span>
                <h1 className="display-5 fw-bold mt-4 mb-3">
                  Better prices happen <span>together.</span>
                </h1>
                <p className="hero-copy mb-4">
                  Join a group, unlock a better price, and make every purchase go further.
                </p>
                <div className="d-flex flex-wrap gap-2">
                  <a href="#deals" className="btn btn-primary px-4 py-3">
                    Explore group deals <i className="bi bi-arrow-down-right ms-1" />
                  </a>
                  <Link to="/electronics" className="btn btn-light border px-4 py-3">
                    Browse categories
                  </Link>
                </div>
              </div>
              <div className="col-lg-5 d-none d-lg-flex justify-content-center align-items-center p-4">
                <div className="hero-art-wrap">
                  <div className="hero-art-glow" />
                  <img className="hero-art-image" src="/shopping.png" alt="Shop together and save" />
                  <div className="hero-art-note">
                    <span className="hero-note-icon"><i className="bi bi-people-fill" /></span>
                    <span><strong>More people.</strong><small>Better group prices.</small></span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="hero-stats row g-3 mx-0">
            <div className="col-4">
              <div className="hero-stat">
                <strong className="numeric">{activeDealsOnly.length}</strong>
                <span>Live group deals</span>
              </div>
            </div>
            <div className="col-4">
              <div className="hero-stat">
                <strong className="numeric">{products.length}</strong>
                <span>Marketplace finds</span>
              </div>
            </div>
            <div className="col-4">
              <div className="hero-stat">
                <strong className="numeric">{totalJoined.toLocaleString("en-IN")}</strong>
                <span>People buying together</span>
              </div>
            </div>
          </div>
        </section>

        <section className="container pb-3 pb-lg-4">
          <div className="d-flex align-items-end justify-content-between gap-3 mb-3">
            <div>
              <span className="section-kicker">SHOP BY INTEREST</span>
              <h2 className="h3 mb-0 mt-1">Find your next favorite</h2>
            </div>
            <Link to="/electronics" className="link-action text-decoration-none small fw-semibold">
              All categories <i className="bi bi-arrow-right" />
            </Link>
          </div>
          <div className="row g-3">
            {categoryCards.map((category, index) => (
              <div key={index} className="col-lg-4 col-md-6">
                <CategoryCard title={category.title} items={category.items} linkText="Explore deals" />
              </div>
            ))}
          </div>
        </section>

        <section id="deals" className="container py-4 py-lg-5">
          <div className="d-flex flex-column flex-lg-row align-items-lg-end justify-content-between gap-3 mb-4">
            <div>
              <span className="section-kicker">THE MORE, THE MERRIER</span>
              <h2 className="h3 mb-1 mt-1">Shop together, save more</h2>
              <p className="mb-0">Every new member brings the group closer to its next price drop.</p>
            </div>
            <Link to="/search?q=" className="link-action text-decoration-none fw-semibold">
              Discover all deals <i className="bi bi-arrow-right ms-1" />
            </Link>
          </div>

          <div className="deal-toolbar d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
            <div className="filter-pills d-flex flex-wrap gap-2" role="group" aria-label="Marketplace filters">
              {[
                { id: "all", label: "Everything" },
                { id: "deals", label: "Group deals" },
                { id: "products", label: "Products" },
              ].map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  className={`btn btn-sm ${activeFilter === filter.id ? "btn-primary" : "btn-light border"}`}
                  onClick={() => setActiveFilter(filter.id)}
                  aria-pressed={activeFilter === filter.id}
                >
                  {filter.label}
                </button>
              ))}
            </div>
            <label className="d-flex align-items-center gap-2 small text-muted">
              Sort by
              <select className="form-select form-select-sm sort-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="popular">Most popular</option>
                <option value="ending">Ending soon</option>
                <option value="price-low">Lowest price</option>
              </select>
            </label>
          </div>

          {(activeFilter === "all" || activeFilter === "deals") && (
            <div className="mb-5">
              <div className="d-flex align-items-center gap-2 mb-3">
                <span className="section-icon"><i className="bi bi-lightning-charge-fill" /></span>
                <h3 className="h5 mb-0">Live group deals</h3>
                <span className="pill-badge ms-1">{filteredDeals.length} active</span>
              </div>
              {loadingDeals ? (
                <DealSkeletons />
              ) : (
                <DealRow
                  list={filteredDeals.slice(0, 6)}
                  emptyMsg={searchTerm ? `No deals match "${searchTerm}"` : "No active deals just yet. Check back soon."}
                />
              )}
            </div>
          )}

          {(activeFilter === "all" || activeFilter === "products") && (
            <div>
              <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
                <div className="d-flex align-items-center gap-2">
                  <span className="section-icon section-icon-blue"><i className="bi bi-stars" /></span>
                  <h3 className="h5 mb-0">Marketplace picks</h3>
                </div>
                <Link to="/search?q=" className="small fw-semibold text-decoration-none">Browse all <i className="bi bi-arrow-right" /></Link>
              </div>
              {filteredProducts.length > 0 ? (
                <div className="row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-xl-4 g-4">
                  {filteredProducts.slice(0, 8).map((product) => (
                    <div key={product._id} className="col">
                      <ProductCard
                        id={product._id}
                        title={product.title}
                        image={product.image}
                        price={product.price}
                        category={product.category}
                        seller={product.seller}
                        stock={product.stock}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                !loadingDeals && (
                  <div className="text-center py-4 bg-white rounded-4 border">
                    <p className="text-muted mb-0">{searchTerm ? `No products match "${searchTerm}"` : "New marketplace picks are on their way."}</p>
                  </div>
                )
              )}
            </div>
          )}
        </section>

        <section className="container pb-5">
          <div className="trust-panel rounded-4 p-4 p-md-5">
            <div className="row align-items-center g-4">
              <div className="col-lg-4">
                <span className="section-kicker">MADE FOR THE GROUP CHAT</span>
                <h2 className="h3 mt-2 mb-2">Good deals are better shared.</h2>
                <p className="mb-0">Shop with a community, watch the group grow, and see savings unlock together.</p>
              </div>
              {[
                { icon: "bi-graph-down-arrow", title: "Better prices", copy: "Group milestones unlock bigger savings." },
                { icon: "bi-people", title: "Shared momentum", copy: "Every member moves the deal forward." },
                { icon: "bi-shield-check", title: "Trusted marketplace", copy: "Discover deals from marketplace sellers." },
              ].map((value) => (
                <div className="col-md-4 col-lg-2" key={value.title}>
                  <div className="trust-value">
                    <span className="trust-icon"><i className={`bi ${value.icon}`} /></span>
                    <h3 className="h6 mt-3">{value.title}</h3>
                    <p className="small mb-0">{value.copy}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Home;

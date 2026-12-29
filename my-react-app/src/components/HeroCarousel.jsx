import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

const FALLBACK_SLIDE = {
  _id: "groupbuy-spotlight",
  title: "The best things are better together.",
  image: "/shopping.png",
  originalPrice: null,
  activeTierPrice: null,
  joinedUsers: 0,
  targetMembers: 0,
  daysLeft: 7,
};

function getGroupPrice(deal) {
  if (deal.activeTierPrice !== undefined && deal.activeTierPrice !== null) {
    return deal.activeTierPrice;
  }
  if (!Array.isArray(deal.tiers) || deal.tiers.length === 0) return null;

  const tiers = [...deal.tiers].sort((a, b) => b.minUsers - a.minUsers);
  const activeTier = tiers.find((tier) => (deal.joinedUsers ?? 0) >= tier.minUsers);
  return activeTier?.price ?? tiers[tiers.length - 1].price;
}

function formatPrice(value) {
  if (value === null || value === undefined || value === "") return "—";
  const amount = Number(value);
  return Number.isFinite(amount) ? `₹${amount.toLocaleString("en-IN")}` : "—";
}

function HeroCarousel({ deals = [] }) {
  const slides = deals.length > 0 ? deals.slice(0, 4) : [FALLBACK_SLIDE];
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStart = useRef(null);
  const activeDeal = slides[activeIndex] || slides[0];
  const groupPrice = getGroupPrice(activeDeal);
  const joined = activeDeal.joinedUsers ?? 0;
  const target = activeDeal.targetMembers ?? 0;
  const progress = target > 0 ? Math.min((joined / target) * 100, 100) : 0;
  const discount =
    activeDeal.originalPrice && groupPrice
      ? Math.max(
          0,
          Math.round(
            ((activeDeal.originalPrice - groupPrice) / activeDeal.originalPrice) * 100
          )
        )
      : 0;
  const productHref = deals.length > 0
    ? `/product/${activeDeal._id}`
    : "/search?q=";

  useEffect(() => {
    setActiveIndex(0);
  }, [deals.length]);

  useEffect(() => {
    if (paused || slides.length < 2) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [activeIndex, paused, slides.length]);

  const showSlide = (index) => {
    setActiveIndex((index + slides.length) % slides.length);
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      showSlide(activeIndex + 1);
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showSlide(activeIndex - 1);
    }
  };

  const handleTouchStart = (event) => {
    touchStart.current = event.changedTouches[0].clientX;
  };

  const handleTouchEnd = (event) => {
    if (touchStart.current === null) return;
    const delta = event.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(delta) > 48) showSlide(activeIndex + (delta < 0 ? 1 : -1));
    touchStart.current = null;
  };

  return (
    <section
      className="spotlight-hero container reveal-up"
      aria-label="Featured group deals"
      aria-roledescription="carousel"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="spotlight-stage">
        <div className="spotlight-copy" key={`copy-${activeDeal._id}`}>
          <div className="spotlight-kicker">
            <span className="spotlight-live-dot" />
            {deals.length > 0 ? "LIVE GROUP SPOTLIGHT" : "WELCOME TO GROUPBUY"}
          </div>
          <p className="spotlight-edition">THE COLLECTIVE PRICE DROP</p>
          <h1>{activeDeal.title}</h1>
          <p className="spotlight-description">
            {deals.length > 0
              ? "Join the group and unlock a better price together. Every member moves the deal forward."
              : "Discover standout products, join a group, and unlock a better price together."}
          </p>
          <div className="spotlight-actions">
            <Link to={productHref} className="btn spotlight-cta">
              {deals.length > 0 ? "Join this group" : "Explore group deals"}
              <i className="bi bi-arrow-up-right ms-2" />
            </Link>
            {discount > 0 && (
              <span className="spotlight-discount">
                <i className="bi bi-lightning-charge-fill me-1" />
                Save {discount}%
              </span>
            )}
          </div>
        </div>

        <div className="spotlight-visual" key={`visual-${activeDeal._id}`}>
          <div className="spotlight-orbit spotlight-orbit-one" />
          <div className="spotlight-orbit spotlight-orbit-two" />
          <div className="spotlight-image-frame">
            <img
              src={activeDeal.image || "/shopping.png"}
              alt={activeDeal.title}
              className="spotlight-product-image"
            />
          </div>
          <div className="spotlight-deal-card">
            <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
              <span className="spotlight-card-label">UNLOCKED GROUP PRICE</span>
              <span className="spotlight-card-live"><span /> LIVE</span>
            </div>
            <div className="d-flex align-items-baseline gap-2">
              <strong className="spotlight-price numeric">{formatPrice(groupPrice)}</strong>
              {activeDeal.originalPrice && (
                <span className="spotlight-retail numeric">
                  {formatPrice(activeDeal.originalPrice)}
                </span>
              )}
            </div>
            <div className="spotlight-card-meta">
              <span className="numeric"><i className="bi bi-clock me-1" />{activeDeal.daysLeft ?? 0} days left</span>
              <span className="numeric">{joined.toLocaleString("en-IN")} joined</span>
            </div>
            <div
              className="spotlight-mini-progress"
              role="progressbar"
              aria-label="Group deal progress"
              aria-valuenow={progress}
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <span style={{ width: `${progress}%` }} />
            </div>
            <div className="spotlight-card-foot numeric">
              {target > 0 ? `${joined} of ${target} members` : "Join the group to unlock"}
              <i className="bi bi-people ms-1" />
            </div>
          </div>
        </div>

        {slides.length > 1 && (
          <div className="spotlight-controls" aria-label="Carousel controls">
            <button
              type="button"
              className="spotlight-arrow"
              onClick={() => showSlide(activeIndex - 1)}
              aria-label="Previous featured deal"
            >
              <i className="bi bi-arrow-left" />
            </button>
            <div className="spotlight-indicators">
              {slides.map((slide, index) => (
                <button
                  type="button"
                  key={slide._id || index}
                  className={`spotlight-indicator ${index === activeIndex ? "active" : ""}`}
                  onClick={() => showSlide(index)}
                  aria-label={`Show featured deal ${index + 1}`}
                  aria-current={index === activeIndex ? "true" : undefined}
                >
                  {index === activeIndex && (
                    <span
                      key={activeIndex}
                      className="spotlight-indicator-fill"
                      style={{ animationPlayState: paused ? "paused" : "running" }}
                    />
                  )}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="spotlight-arrow"
              onClick={() => showSlide(activeIndex + 1)}
              aria-label="Next featured deal"
            >
              <i className="bi bi-arrow-right" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default HeroCarousel;

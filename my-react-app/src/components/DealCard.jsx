import { Link } from "react-router-dom";

// ─────────────────────────────────────────────────────────────
// Helper: given the tiers array and the current joinedUsers count,
// return the currently-active group price.
// Falls back to the lowest tier price so there's always a number
// to show even before the first threshold is crossed.
// ─────────────────────────────────────────────────────────────
function resolveActiveTierPrice(tiers, joinedUsers) {
  if (!Array.isArray(tiers) || tiers.length === 0) return null;
  const sorted = [...tiers].sort((a, b) => b.minUsers - a.minUsers);
  const active = sorted.find((t) => joinedUsers >= t.minUsers);
  return active ? active.price : sorted[sorted.length - 1].price;
}

function DealCard({
  id,
  title,
  image,
  originalPrice,
  // `tiers` is the new dynamic pricing matrix: [{ minUsers, price }]
  // `activeTierPrice` may be pre-computed by the API response;
  // if not present we compute it from tiers + joined.
  tiers,
  activeTierPrice: activeTierPriceProp,
  joined,
  target,
  seller,
  daysLeft,
}) {
  // Resolve the displayed group price from whichever prop is available
  const groupPrice =
    activeTierPriceProp !== undefined && activeTierPriceProp !== null
      ? activeTierPriceProp
      : resolveActiveTierPrice(tiers, joined ?? 0);

  const joinedCount = joined ?? 0;
  const targetCount = target ?? 0;
  const progress =
    targetCount > 0 ? Math.min((joinedCount / targetCount) * 100, 100) : 0;

  const discount =
    originalPrice && groupPrice
      ? Math.round(((originalPrice - groupPrice) / originalPrice) * 100)
      : 0;

  // Find the next unlock milestone so we can show a teaser
  const nextTier =
    Array.isArray(tiers) && tiers.length > 0
      ? [...tiers]
            .sort((a, b) => a.minUsers - b.minUsers)
            .find((t) => t.minUsers > joinedCount)
      : null;
  const nextMilestone = nextTier?.minUsers ?? targetCount;
  const remaining = Math.max(0, nextMilestone - joinedCount);
  const progressMarkers =
    targetCount > 0 && Array.isArray(tiers)
      ? tiers
          .map((tier) => Number(tier.minUsers))
          .filter((milestone) => milestone > 0 && milestone < targetCount)
          .map((milestone) => (milestone / targetCount) * 100)
      : [];

  return (
    <div className="card deal-card h-100 overflow-hidden">
      <Link to={`/product/${id}`} className="text-decoration-none text-dark">
        <div className="deal-image-wrap position-relative">
          <img
            src={image || "/shopping.png"}
            alt={title}
            className="w-100 h-100 object-fit-cover"
          />
          {(discount > 0 || (Array.isArray(tiers) && tiers.length > 0)) && (
            <span className="deal-discount pill-badge">
              <i className="bi bi-lightning-charge-fill" />
              {discount > 0 ? `${discount}% off` : "Tiered deal"}
            </span>
          )}
          <span className={`deal-live-pill numeric ${daysLeft <= 2 ? "deal-urgent" : ""}`}>
            <span className="live-dot" />
            <i className="bi bi-clock" /> {daysLeft ?? 0} days left
          </span>
        </div>
      </Link>

      <div className="card-body d-flex flex-column p-4">
        <Link to={`/product/${id}`} className="text-decoration-none text-dark">
          <h5 className="deal-title fw-bold mb-2">{title}</h5>
        </Link>

        <p className="deal-seller small mb-2">
          <i className="bi bi-shop me-1" /> {seller || "GroupBuy Store"}
        </p>

        <div className="d-flex align-items-end gap-2 mb-3">
          <span className="deal-price numeric">
            {groupPrice !== null ? `₹${Number(groupPrice).toLocaleString("en-IN")}` : "—"}
          </span>
          {originalPrice && (
            <span className="text-muted text-decoration-line-through small numeric mb-1">
              ₹{Number(originalPrice).toLocaleString("en-IN")}
            </span>
          )}
          <span className="pill-badge deal-group-badge ms-auto">
            <i className="bi bi-people-fill" /> Group price
          </span>
        </div>

        {nextTier && (
          <p className="deal-next-tier small mb-3">
            <i className="bi bi-unlock me-1" />
            {remaining} more to unlock ₹{Number(nextTier.price).toLocaleString("en-IN")}
          </p>
        )}

        {Array.isArray(tiers) && tiers.length > 1 && (
          <div className="d-flex flex-wrap gap-1 mb-3">
            {[...tiers].sort((a, b) => a.minUsers - b.minUsers).map((t, i) => {
              const isActive = groupPrice === t.price;
              return (
                <span key={i} className={`pill-badge tier-badge ${isActive ? "tier-active" : ""}`}>
                  {t.minUsers}+ · ₹{Number(t.price).toLocaleString("en-IN")}
                </span>
              );
            })}
          </div>
        )}

        <div className="mt-auto">
          <div className="d-flex justify-content-between align-items-center mb-2 small">
            <span className="text-muted numeric">
              <i className="bi bi-people me-1" />
              {joinedCount} / {targetCount} joined
              {targetCount > 0 && joinedCount < targetCount
                ? ` — ${remaining} away from next drop`
                : ""}
            </span>
            <span className="fw-semibold numeric">{Math.round(progress)}%</span>
          </div>
          <div
            className="tier-segment-track mb-3"
            role="progressbar"
            aria-label="Group deal progress"
            aria-valuenow={progress}
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div className="tier-segment-fill" style={{ width: `${progress}%` }} />
            {progressMarkers.map((marker, index) => (
              <span className="tier-segment-marker" style={{ left: `${marker}%` }} key={`${marker}-${index}`} />
            ))}
          </div>

          <Link to={`/product/${id}`} className="btn btn-primary w-100 py-2">
            View group deal <i className="bi bi-arrow-up-right ms-1" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default DealCard;

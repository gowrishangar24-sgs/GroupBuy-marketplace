import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";
import GroupBuyOffcanvas from "./GroupBuyOffCanvas";

function Navbar({ searchTerm, setSearchTerm }) {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);

  const user = JSON.parse(localStorage.getItem("user"));
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!user || !token) return;

    axios
      .get("/cart", {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (res.data.success) {
          const items = res.data.cart?.items || [];
          setCartCount(items.reduce((sum, i) => sum + i.quantity, 0));
        }
      })
      .catch(() => {});

    axios
      .get("/wishlist", {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (res.data.success) {
          const items = res.data.wishlist?.products || [];
          setWishlistCount(items.length);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/";
  };

  return (
    <>
      <nav className={`navbar glass-navbar px-3 ${isScrolled ? "nav-scrolled" : ""}`}>
        <div className="container-fluid px-0 d-flex align-items-center gap-3">
          <Link className="navbar-brand fw-bold flex-shrink-0 m-0 text-decoration-none" to="/">
            <span className="d-inline-flex align-items-center gap-2">
              <span className="brand-mark"><i className="bi bi-bag-heart-fill" /></span>
              <span className="text-dark">Group<span className="text-primary">Buy</span></span>
            </span>
          </Link>

          <form
            className="d-none d-sm-flex flex-grow-1 mx-md-3"
            style={{ maxWidth: "560px" }}
            onSubmit={(e) => {
              e.preventDefault();
              const q = searchTerm?.trim();
              if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
            }}
          >
            <div className="input-group navbar-search">
              <span className="input-group-text bg-white border-end-0 ps-3">
                <i className="bi bi-search text-secondary" />
              </span>
              <input
                className="form-control border-start-0 border-end-0 bg-white shadow-none"
                type="text"
                placeholder="Search products, deals, categories..."
                value={setSearchTerm ? (searchTerm || "") : ""}
                onChange={(e) => {
                  if (setSearchTerm) {
                    setSearchTerm(e.target.value);
                  }
                }}
                aria-label="Search products and deals"
              />
              <button
                className="btn btn-primary px-4"
                type="submit"
              >
                Search
              </button>
            </div>
          </form>

          <div className="d-flex align-items-center gap-2 flex-shrink-0 ms-auto">
            <div className="d-none d-md-flex align-items-center gap-2">
              {user ? (
                <>
                  <Link className="nav-icon-link" to="/cart" title="Cart" aria-label="Cart">
                    <i className="bi bi-bag" />
                    {cartCount > 0 && <span className="nav-count numeric">{cartCount > 99 ? "99+" : cartCount}</span>}
                  </Link>
                  <Link className="nav-icon-link" to="/wishlist" title="Wishlist" aria-label="Wishlist">
                    <i className="bi bi-heart" />
                    {wishlistCount > 0 && <span className="nav-count numeric">{wishlistCount > 99 ? "99+" : wishlistCount}</span>}
                  </Link>
                  <div className="dropdown">
                    <button
                      className="btn btn-light border d-flex align-items-center gap-2 px-3"
                      type="button"
                      data-bs-toggle="dropdown"
                      aria-expanded="false"
                    >
                      <span className="user-avatar">{user.name?.charAt(0)?.toUpperCase() || "U"}</span>
                      <span className="d-none d-lg-inline">{user.name?.split(" ")[0] || "Account"}</span>
                      <i className="bi bi-chevron-down small" />
                    </button>
                    <ul className="dropdown-menu dropdown-menu-end shadow border-0 mt-2">
                      <li><Link className="dropdown-item py-2" to="/account"><i className="bi bi-person me-2" />My account</Link></li>
                      <li><Link className="dropdown-item py-2" to="/orders"><i className="bi bi-box-seam me-2" />My orders</Link></li>
                      {user.role === "seller" && (
                        <li><Link className="dropdown-item py-2" to="/SellerDashboard"><i className="bi bi-shop me-2" />Seller dashboard</Link></li>
                      )}
                      <li><hr className="dropdown-divider" /></li>
                      <li>
                        <button className="dropdown-item py-2 text-danger" onClick={handleLogout}>
                          <i className="bi bi-box-arrow-right me-2" />Log out
                        </button>
                      </li>
                    </ul>
                  </div>
                </>
              ) : (
                <div className="d-flex align-items-center gap-2">
                  <Link className="btn btn-link text-dark text-decoration-none" to="/login">
                    Login
                  </Link>
                  <Link className="btn btn-primary px-3" to="/signup">
                    Get started
                  </Link>
                </div>
              )}
            </div>

            <button
              className="btn btn-light border d-md-none px-3"
              onClick={() => setIsOpen(true)}
              type="button"
              aria-label="Open Navigation Drawer"
            >
              <i className="bi bi-list fs-5" />
            </button>
          </div>
        </div>
      </nav>

      <GroupBuyOffcanvas 
        isOpen={isOpen} 
        onClose={() => setIsOpen(false)} 
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
      />
    </>
  );
}

export default Navbar;
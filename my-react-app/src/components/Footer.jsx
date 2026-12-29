import { Link } from "react-router-dom";

function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="dark-market-footer pt-5 pb-3">
      <div className="container">
        <div className="row g-4 pb-4">
          <div className="col-lg-4 col-md-6">
            <Link to="/" className="footer-brand d-inline-flex align-items-center gap-2 text-decoration-none fs-5">
              <span className="brand-mark"><i className="bi bi-bag-heart-fill" /></span>
              <span>Group<span className="text-primary">Buy</span></span>
            </Link>
            <p className="mt-3 mb-3 text-secondary small lh-lg" style={{ maxWidth: "350px" }}>
              A more collaborative way to shop. Join a group, move toward a better tier, and save together.
            </p>
            <div className="d-flex flex-wrap gap-2">
              <span className="footer-trust-badge"><i className="bi bi-shield-check" /> Secure checkout</span>
              <span className="footer-trust-badge"><i className="bi bi-people" /> Community buying</span>
            </div>
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <h2 className="footer-column-title text-uppercase mb-3">Marketplace</h2>
            <ul className="list-unstyled d-grid gap-2 mb-0">
              <li><Link className="footer-link" to="/">Browse deals</Link></li>
              <li><Link className="footer-link" to="/electronics">Categories</Link></li>
              <li><Link className="footer-link" to="/wishlist">Wishlist</Link></li>
              <li><Link className="footer-link" to="/search?q=">Search products</Link></li>
            </ul>
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <h2 className="footer-column-title text-uppercase mb-3">Seller center</h2>
            <ul className="list-unstyled d-grid gap-2 mb-0">
              <li><Link className="footer-link" to="/SellerDashboard">Dashboard</Link></li>
              <li><Link className="footer-link" to="/AddProduct">Add a product</Link></li>
              <li><Link className="footer-link" to="/CreateDeal">Launch a deal</Link></li>
              <li><Link className="footer-link" to="/orders">Orders</Link></li>
            </ul>
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <h2 className="footer-column-title text-uppercase mb-3">Support</h2>
            <ul className="list-unstyled d-grid gap-2 mb-0">
              <li><Link className="footer-link" to="/help-center">Help center</Link></li>
              <li><Link className="footer-link" to="/contact-us">Contact us</Link></li>
              <li><Link className="footer-link" to="/faqs">FAQs</Link></li>
              <li><Link className="footer-link" to="/account">My account</Link></li>
            </ul>
          </div>
        </div>

        <hr className="border-secondary opacity-25 my-3" />
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
          <p className="mb-0 text-secondary small">© {currentYear} GroupBuy Marketplace.</p>
          <span className="text-secondary small">Buy together. Save together.</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;

import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const TERMINAL_STATUSES = ["cancelled", "shipped", "delivered"];

function OrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = Boolean(JSON.parse(localStorage.getItem("user") || "null"));
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [success, setSuccess] = useState("");
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!user || !token) {
      navigate("/login");
      return;
    }

    axios
      .get(`/orders/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((response) => setOrder(response.data.order))
      .catch((error) => {
        setLoadError(error.response?.data?.message || "Unable to load this order.");
      })
      .finally(() => setLoading(false));
  }, [id, navigate, token, user]);

  const cancelOrder = async () => {
    setCancelling(true);
    setCancelError("");
    try {
      const response = await axios.put(
        `/orders/cancel/${id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setOrder(response.data.order);
      setSuccess(response.data.message || "Order cancelled successfully.");
      setShowCancelConfirm(false);
    } catch (error) {
      setCancelError(error.response?.data?.message || "Unable to cancel this order. Please try again.");
    } finally {
      setCancelling(false);
    }
  };

  if (!user) return null;

  const terminalStatus = [order?.status, order?.orderStatus]
    .filter(Boolean)
    .find((value) => TERMINAL_STATUSES.includes(value.toLowerCase()));
  const status = (terminalStatus || order?.status || order?.orderStatus || "placed").toLowerCase();
  const statusLabel = status.replace(/_/g, " ").replace(/^\w/, (letter) => letter.toUpperCase());
  const isTerminal = Boolean(terminalStatus);
  const title = order?.deal?.title || order?.product?.title || "Group Buy Order";
  const image = order?.deal?.image || order?.product?.image || "/shopping.png";
  const unitPrice =
    order?.selectedTierPrice ||
    order?.product?.price ||
    (order?.quantity ? order.totalPrice / order.quantity : order?.totalPrice) ||
    0;
  const pincode =
    order?.pincode ||
    order?.shippingAddress?.match(/(?:^|\D)(\d{6})\s*$/)?.[1] ||
    "Not provided";

  return (
    <>
      <Navbar />
      <main className="container py-5" style={{ minHeight: "75vh" }}>
        <div className="d-flex justify-content-between align-items-center gap-3 flex-wrap mb-4">
          <div>
            <Link to="/orders" className="text-decoration-none">
              ← My Orders
            </Link>
            <h1 className="h2 fw-bold mt-2 mb-0">Order Details</h1>
          </div>
          {order && (
            <span className={`badge fs-6 px-3 py-2 ${status === "cancelled" ? "bg-danger" : isTerminal ? "bg-secondary" : "bg-success"}`}>
              {statusLabel}
            </span>
          )}
        </div>

        {success && <div className="alert alert-success" role="status">{success}</div>}
        {cancelError && <div className="alert alert-danger" role="alert">{cancelError}</div>}
        {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status" />
            <p className="text-muted mt-3 mb-0">Loading order details...</p>
          </div>
        ) : order ? (
          <div className="row g-4">
            <div className="col-lg-7">
              <section className="card border-0 shadow-sm rounded-4">
                <div className="card-body p-4">
                  <div className="d-flex align-items-center gap-3 mb-4">
                    <img
                      src={image}
                      alt={title}
                      className="rounded-3 border flex-shrink-0"
                      style={{ width: "100px", height: "100px", objectFit: "cover" }}
                    />
                    <div className="min-w-0">
                      {order.product?._id ? (
                        <Link to={`/product/${order.product._id}`} className="h4 fw-bold text-decoration-none">
                          {title}
                        </Link>
                      ) : (
                        <h2 className="h4 fw-bold">{title}</h2>
                      )}
                      {order.deal?.status && (
                        <div className="mt-2">
                          <span className={`badge ${order.deal.status === "active" ? "bg-primary" : "bg-secondary"}`}>
                            Pool: {order.deal.status}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <h2 className="h5 fw-bold border-bottom pb-3">Order information</h2>
                  <dl className="row mb-0">
                    <dt className="col-sm-5 text-muted fw-normal">Order ID</dt>
                    <dd className="col-sm-7 font-monospace text-break">{order._id}</dd>
                    <dt className="col-sm-5 text-muted fw-normal">Order date</dt>
                    <dd className="col-sm-7">
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })
                        : "Not available"}
                    </dd>
                    <dt className="col-sm-5 text-muted fw-normal">Payment method</dt>
                    <dd className="col-sm-7">Cash on Delivery</dd>
                    <dt className="col-sm-5 text-muted fw-normal">Quantity</dt>
                    <dd className="col-sm-7">{order.quantity}</dd>
                    <dt className="col-sm-5 text-muted fw-normal">Unit price</dt>
                    <dd className="col-sm-7">₹{unitPrice.toLocaleString("en-IN")}</dd>
                    <dt className="col-sm-5 text-muted fw-normal">Subtotal</dt>
                    <dd className="col-sm-7">₹{order.totalPrice?.toLocaleString("en-IN")}</dd>
                  </dl>

                  <div className="d-flex justify-content-between border-top pt-3 mt-2 fw-bold fs-5">
                    <span>Total</span>
                    <span className="text-success">₹{order.totalPrice?.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </section>

              <section className="card border-0 shadow-sm rounded-4 mt-4">
                <div className="card-body p-4">
                  <h2 className="h5 fw-bold mb-3">Shipping address</h2>
                  <p className="mb-2 text-break">{order.shippingAddress || "No shipping address provided."}</p>
                  <div className="text-muted">
                    Pincode: <span className="text-dark fw-semibold">{pincode}</span>
                  </div>
                </div>
              </section>
            </div>

            <div className="col-lg-5">
              <section className="card border-0 shadow-sm rounded-4">
                <div className="card-body p-4">
                  <h2 className="h5 fw-bold">Order status</h2>
                  <p className="text-muted mb-3">
                    Current status: <span className="text-dark text-capitalize fw-semibold">{statusLabel}</span>
                  </p>

                  {!isTerminal ? (
                    <>
                      {!showCancelConfirm ? (
                        <button
                          type="button"
                          className="btn btn-outline-danger fw-semibold"
                          onClick={() => {
                            setCancelError("");
                            setShowCancelConfirm(true);
                          }}
                        >
                          Cancel Order
                        </button>
                      ) : (
                        <div className="alert alert-warning mb-0">
                          <p className="fw-semibold mb-3">Are you sure you want to cancel this order?</p>
                          <div className="d-flex gap-2">
                            <button
                              type="button"
                              className="btn btn-danger"
                              onClick={cancelOrder}
                              disabled={cancelling}
                            >
                              {cancelling ? "Cancelling..." : "Yes, cancel order"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-secondary"
                              onClick={() => setShowCancelConfirm(false)}
                              disabled={cancelling}
                            >
                              Keep order
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className={`mb-0 fw-semibold ${status === "cancelled" ? "text-danger" : "text-muted"}`}>
                      {status === "cancelled" ? "This order has been cancelled." : `This order is ${status} and can no longer be cancelled.`}
                    </p>
                  )}
                </div>
              </section>
            </div>
          </div>
        ) : null}
      </main>
      <Footer />
    </>
  );
}

export default OrderDetails;

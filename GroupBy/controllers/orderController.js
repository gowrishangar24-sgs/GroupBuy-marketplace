const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Deal = require("../models/Deal");
const User = require("../models/User");
const { sendOrderConfirmationEmail } = require("../utils/mailer");

// HELPER: Validate Mongoose ObjectId format
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// CREATE ORDER
exports.createOrder = async (req, res, next) => {
  try {
    const { productId, quantity, shippingAddress, pincode, paymentMethod = "COD" } = req.body;

    if (paymentMethod !== "COD") {
      return res.status(400).json({
        success: false,
        message: "Only Cash on Delivery is supported",
      });
    }

    if (!/^\d{6}$/.test(pincode || "")) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 6-digit pincode",
      });
    }

    if (!productId || !isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid or missing Product ID",
      });
    }

    const parsedQuantity = Number(quantity);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive whole number",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const totalPrice = product.price * parsedQuantity;

    const order = await Order.create({
      buyer: req.user.id,
      product: productId,
      quantity: parsedQuantity,
      totalPrice,
      shippingAddress: shippingAddress?.trim() || "",
      pincode,
      paymentMethod,
    });

    const reservedProduct = await Product.findOneAndUpdate(
      { _id: productId, stock: { $gte: parsedQuantity } },
      { $inc: { stock: -parsedQuantity } },
      { new: true }
    );
    if (!reservedProduct) {
      await Order.deleteOne({ _id: order._id });
      return res.status(400).json({
        success: false,
        message: "Insufficient stock",
      });
    }

    // Select only safe fields during population
    await order.populate("product", "title image price -_id");

    // Send order confirmation email — non-blocking, doesn't fail the order if mail fails
    try {
      const buyer = await User.findById(req.user.id).select("email");
      if (buyer?.email) {
        await sendOrderConfirmationEmail(buyer.email, order, order.product);
      }
    } catch (mailErr) {
      console.error("Order confirmation email failed:", mailErr.message);
    }

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });

  } catch (error) {
    next(error);
  }
};

// GET MY ORDERS (Fixed to show personal purchases for all roles)
exports.getMyOrders = async (req, res, next) => {
  try {
    const query = { buyer: req.user.id };

    const orders = await Order.find(query)
      .populate("product", "title image price seller")
      .populate("deal", "title image originalPrice seller tiers")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });

  } catch (error) {
    next(error);
  }
};

// CONFIRM ORDER (from ready_to_confirm to placed)
exports.confirmOrder = async (req, res, next) => {
  try {
    const orderId = req.params.orderId || req.params.id;

    if (!isValidObjectId(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Order ID format",
      });
    }

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.buyer.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to confirm this order",
      });
    }

    const currentStatus = order.status || order.orderStatus;
    if (currentStatus !== "ready_to_confirm") {
      return res.status(400).json({
        success: false,
        message: `Order cannot be confirmed. Current status is '${currentStatus}'`,
      });
    }

    order.status = "placed";
    order.orderStatus = "placed";
    await order.save();

    await order.populate([
      { path: "product", select: "title image price seller" },
      { path: "deal", select: "title image originalPrice seller tiers" },
    ]);

    res.status(200).json({
      success: true,
      message: "Order confirmed and officially placed!",
      order,
    });

  } catch (error) {
    next(error);
  }
};

// GET SINGLE ORDER (Dual Authorization for both Buyer and Seller)
exports.getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Order ID format",
      });
    }

    const order = await Order.findById(id)
      .populate("product", "title image price seller")
      .populate("deal", "title image originalPrice seller tiers status");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const isBuyer = order.buyer.toString() === req.user.id.toString();
    const isAdmin = req.user.role === "admin";

    if (!isBuyer && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view this order",
      });
    }

    res.status(200).json({
      success: true,
      order,
    });

  } catch (error) {
    next(error);
  }
};

// CANCEL ORDER
exports.cancelOrder = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Order ID format",
      });
    }

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Only the order owner or an administrator can initiate a cancellation.
    const isBuyer = order.buyer.toString() === req.user.id.toString();
    const isAdmin = req.user.role === "admin";
    if (!isBuyer && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to cancel this order",
      });
    }

    const cancellableStatuses = [
      "pledged",
      "ready_to_confirm",
      "pending",
      "active",
      "placed",
      "confirmed",
      "processing",
      "completed",
    ];
    const cancelledOrder = await Order.findOneAndUpdate(
      {
        _id: id,
        status: { $in: cancellableStatuses },
        orderStatus: { $in: cancellableStatuses },
      },
      {
        $set: {
          status: "cancelled",
          orderStatus: "cancelled",
        },
      },
      { new: true, runValidators: true }
    );

    if (!cancelledOrder) {
      return res.status(400).json({
        success: false,
        message: "This order is already cancelled or can no longer be cancelled",
      });
    }

    if (cancelledOrder.deal) {
      const updatedDeal = await Deal.findOneAndUpdate(
        {
          _id: cancelledOrder.deal,
          status: "active",
          joinedUsers: { $gt: 0 },
          "participants.user": cancelledOrder.buyer,
        },
        {
          $pull: { participants: { user: cancelledOrder.buyer } },
          $inc: { joinedUsers: -1 },
        },
        { new: true }
      );

      if (updatedDeal) {
        await Order.updateMany(
          {
            deal: updatedDeal._id,
            status: "ready_to_confirm",
            targetMinBuyers: { $gt: updatedDeal.joinedUsers },
          },
          {
            $set: {
              status: "pledged",
              orderStatus: "pledged",
            },
          }
        );
      }
    } else if (cancelledOrder.product) {
      await Product.findByIdAndUpdate(cancelledOrder.product, {
        $inc: { stock: cancelledOrder.quantity },
      });
    }

    await cancelledOrder.populate([
      { path: "product", select: "title image price seller" },
      { path: "deal", select: "title image originalPrice seller tiers status" },
    ]);

    res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      order: cancelledOrder,
    });

  } catch (error) {
    next(error);
  }
};
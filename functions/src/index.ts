
import { setGlobalOptions } from "firebase-functions";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { requireAuth } from "./middleware/auth";

setGlobalOptions({ maxInstances: 5 });

// Verify the authenticated user's account and role.
export const getMyAccount = onCall(async (request) => {
  try {
    const user = await requireAuth(request);

    return {
      success: true,
      message: "Account verified successfully.",
      account: {
        uid: user.uid,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    };
  } catch (error) {
    if (error instanceof HttpsError) {
      throw error;
    }

    throw new HttpsError(
      "internal",
      "Unable to verify your account."
    );
  }
});

export {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from "./products/product";

export {
  getCustomerProducts,
  getCustomerProductById,
} from "./products/customerProduct";

export {
  getCustomers,
  getCustomerById,
  updateCustomerStatus,
} from "./customers/customer";

export {
  getMyCart,
  saveMyCart,
  getActiveCategories,
  getCategories,
  saveCategory,
  deactivateCategory,
  createCustomerOrder,
  getMyOrders,
  getOrders,
  updateOrderStatus,
  cancelMyOrder,
  submitDealerApplication,
  getMyDealerApplication,
  getDealerApplications,
  reviewDealerApplication,
  subscribeToProduct,
  restockProduct,
  getDashboardSummary,
  createRazorpayPaymentLink,
  verifyRazorpayPayment,
  getMyAddresses,
  saveMyAddress,
  deleteMyAddress,
  getMyNotifications,
  markNotificationRead,
  refundCancelledOrder,
} from "./commerce/commerce";

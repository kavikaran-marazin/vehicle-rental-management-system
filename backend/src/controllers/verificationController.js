import sendResponse from "../utils/apiResponse.js";
import * as verificationService from "../services/verificationService.js";

export const submitDocument = async (req, res, next) => {
  try {
    const customerId = req.user._id?.toString() || req.user.id;
    const document = await verificationService.submitVerificationDocument(req.body, customerId);
    return sendResponse(res, 201, "Verification document submitted successfully", document);
  } catch (error) {
    return next(error);
  }
};

export const getVerificationStatus = async (req, res, next) => {
  try {
    const customerId = req.user._id?.toString() || req.user.id;
    const result = await verificationService.getCustomerVerificationStatus(customerId);
    return sendResponse(res, 200, "Verification status retrieved successfully", result);
  } catch (error) {
    return next(error);
  }
};

export const reviewDocument = async (req, res, next) => {
  try {
    const reviewerId = req.user._id?.toString() || req.user.id;
    const document = await verificationService.reviewVerificationDocument(
      req.params.id,
      req.body,
      reviewerId
    );
    return sendResponse(res, 200, "Verification document reviewed successfully", document);
  } catch (error) {
    return next(error);
  }
};
export const updateDocument = async (req, res, next) => {
  try {
    const document = await verificationService.updateVerificationDocument(req.params.id, req.body, req.user._id);
    return sendResponse(res, 200, "Verification document updated", document);
  } catch (error) {
    return next(error);
  }
};

export const deleteDocument = async (req, res, next) => {
  try {
    await verificationService.deleteVerificationDocument(req.params.id, req.user._id);
    return sendResponse(res, 200, "Verification document deleted");
  } catch (error) {
    return next(error);
  }
};
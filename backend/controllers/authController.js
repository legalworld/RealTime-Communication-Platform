//! this controller is mainly for User Schema...

const User = require("../models/User");
const sendOtpToEmail = require("../services/emailService");
const otpGenerate = require("../utils/otpGenerator");
const response = require("../utils/responseHandler");
const twilioService = require("../services/twilioService");
const generateToken = require("../utils/generateToken");
const { uploadFileToCloudinary } = require("../config/cloudinaryConfig");
const Conversation = require("../models/Conversation");

// -------------------------------------

//* step-1 (send otp)
const sendOtp = async (req, res) => {
  const { phoneNumber, phonePrefix, email } = req.body;
  const otp = otpGenerate();
  const expiry = new Date(Date.now() + 5 * 60 * 1000);
  let user;

  try {
    if (email) {
      user = await User.findOne({ email });

      if (!user) {
        user = new User({ email });
      }
      user.emailOtp = otp;
      user.emailOtpExpire = expiry;
      await user.save();
      await sendOtpToEmail(email, otp);
      return response(res, 200, "otp send to your email", { email });
    }

    if (!phoneNumber || !phonePrefix) {
      return response(res, 400, "phone number & phone Prefix are required");
    }

    const fullPhoneNumber = `${phonePrefix}${phoneNumber}`;
    user = await User.findOne({ phoneNumber });
    if (!user) {
      user = new User({ phoneNumber, phonePrefix });
    }

    await twilioService.sendOtp(fullPhoneNumber);

    await user.save();
    return response(res, 200, "Otp send successfully", user);
  } catch (error) {
    console.error(error);
    return response(res, 500, "Internal server error");
  }
};

// * step-2 (verify otp)

const verifyOtp = async (req, res) => {
  const { phoneNumber, phonePrefix, email, otp } = req.body;

  try {
    let user;
    if (email) {
      user = await User.findOne({ email });
      if (!user) {
        return response(res, 404, "User not found");
      }

      const now = new Date();
      if (
        !user.emailOtp ||
        String(user.emailOtp) !== String(otp) ||
        now > new Date(user.emailOtpExpire)
      ) {
        return response(res, 400, "invalid or expired otp");
      }
      user.isVerified = true;
      user.emailOtp = null;
      user.emailOtpExpire = null;
      await user.save();
    } else {
      if (!phoneNumber || !phonePrefix) {
        return response(res, 400, "phone number & phone Prefix are required");
      }

      const fullPhoneNumber = `${phonePrefix}${phoneNumber}`;
      user = await User.findOne({ phoneNumber });
      if (!user) {
        return response(res, 404, "User not found");
      }

      const result = await twilioService.verifyOtp(fullPhoneNumber, otp);

      if (result.status !== "approved") {
        return response(res, 400, "invalid otp");
      }
      user.isVerified = true;
      await user.save();
    }

    const token = generateToken(user?._id);
    res.cookie("auth_token", token, {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24 * 365,
    });
    return response(res, 200, "Otp verified successfully", { token, user });
  } catch (error) {
    console.error(error);
    return response(res, 500, "Internal server error");
  }
};

// * Update User Profile API & Cloudinary Setup

// jokhon amra otp verify kori, tokhon token store hoye jai.
// tai amra userId k grab korbo, middleware er through...

const updateProfile = async (req, res) => {
  const { username, agreed, about } = req.body;
  const userId = req.user.userId;
  try {
    const user = await User.findById(userId);
    const file = req.file;
    if (file) {
      const uploadResult = await uploadFileToCloudinary(file);
      user.profilePicture = uploadResult?.secure_url;
    } else if (req.body.profilePicture) {
      user.profilePicture = req.body.profilePicture;
    }

    if (username) user.username = username;
    if (agreed) user.agreed = agreed;
    if (about) user.about = about;
    await user.save();
    console.log(user);

    return response(res, 200, "user profile updated successfully", user);
  } catch (error) {
    console.error(error);
    return response(res, 500, "Internal server error");
  }
};

// * Authorization
const checkAuthenticated = async (req, res) => {
  try {
    const userId = req.user.userId;
    if (!userId) {
      return response(
        res,
        404,
        "unauthorized! please login before access our apps",
      );
    }

    const user = await User.findById(userId);
    if (!user) {
      return response(res, 404, "user not found");
    }
    return response(res, 200, "user retrieved and allow to use whatsapp", user);
  } catch (error) {
    console.error(error);
    return response(res, 500, "internal server error");
  }
};

// * logout
const logout = (req, res) => {
  try {
    res.cookie("auth_token", "", {
      expires: new Date(0),
    });
    return response(res, 200, "user logout successfully");
  } catch (error) {
    console.error(error);
    return response(res, 500, "internal server error");
  }
};

// *------------------------------------------

// ! except you.
const getAllUsers = async (req, res) => {
  const loggedInUser = req.user.userId;
  try {
    const users = await User.find({ _id: { $ne: loggedInUser } })
      .select(
        "username profilePicture lastSeen isOnline about phoneNumber phonePrefix",
      )
      .lean();

    const usersWithConversation = await Promise.all(
      users.map(async (user) => {
        const conversation = await Conversation.findOne({
          participants: { $all: [loggedInUser, user?._id] },
        })
          .populate({
            path: "lastMessage",
            select: "content createdAt sender receiver",
          })
          .lean();

        return {
          ...user,
          conversation: conversation || null,
        };
      }),
    );

    return response(
      res,
      200,
      "users retrieved successfully",
      usersWithConversation,
    );
  } catch (error) {
    console.error(error);
    return response(res, 500, "internal server error");
  }
};

module.exports = {
  sendOtp,
  verifyOtp,
  updateProfile,
  logout,
  checkAuthenticated,
  getAllUsers,
};

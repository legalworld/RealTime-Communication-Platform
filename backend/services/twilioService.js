const twilio = require("twilio");

// * Twilio credentials from env

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN,
);

const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID;

// Send SMS OTP
const sendOtp = async (phoneNumber) => {
  try {
    console.log("sending otp to this number", phoneNumber);
    if (!phoneNumber) {
      throw new Error("phone number is required");
    }
    return await client.verify.v2
      .services(serviceSid)
      .verifications.create({ to: phoneNumber, channel: "sms" });
  } catch (error) {
    console.error(error);
    throw new Error("Failed to send OTP");
  }
};

// Verify SMS OTP
const verifyOtp = async (phoneNumber, code) => {
  try {
    console.log("this is my otp", code);
    console.log("this number", phoneNumber);

    return await client.verify.v2
      .services(serviceSid)
      .verificationChecks.create({
        to: phoneNumber,
        code,
      });
  } catch (error) {
    console.error(error);
    throw new Error("otp verification failed");
  }
};

module.exports = { sendOtp, verifyOtp };

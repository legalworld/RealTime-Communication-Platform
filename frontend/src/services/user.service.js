import axiosInstance from "./url.service";

// ! sendOtp
export const sendOtp = async (phoneNumber, phonePrefix, email) => {
  try {
    const response = await axiosInstance.post("/auth/send-otp", {
      phoneNumber,
      phonePrefix,
      email,
    });

    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : error.message;
  }
};

// ! verifyOtp
export const verifyOtp = async (phoneNumber, phonePrefix, email, otp) => {
  try {
    const response = await axiosInstance.post("/auth/verify-otp", {
      phoneNumber,
      phonePrefix,
      email,
      otp,
    });

    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : error.message;
  }
};

// ! updateUserProfile
export const updateUserProfile = async (updateData) => {
  try {
    const response = await axiosInstance.put(
      "/auth/update-profile",
      updateData,
    );

    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : error.message;
  }
};

// ! checkUserAuth
export const checkUserAuth = async () => {
  try {
    const response = await axiosInstance.get("/auth/check-auth");
    if (response.data.status === "success") {
      return { isAuthenticated: true, user: response?.data?.data };
    } else if (response.data.status === "error") {
      return { isAuthenticated: false };
    }
  } catch (error) {
    throw error.response ? error.response.data : error.message;
  }
};

// ! logoutUser
export const logoutUser = async () => {
  try {
    const response = await axiosInstance.get("/auth/logout");

    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : error.message;
  }
};

// ! getAllUsers
export const getAllUsers = async () => {
  try {
    const response = await axiosInstance.get("/auth/users");
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : error.message;
  }
};

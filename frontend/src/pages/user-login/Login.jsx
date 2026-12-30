// ! global imports
import { useState } from 'react';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import {
  FaChevronDown,
  FaWhatsapp,
  FaUser,
  FaArrowLeft,
  FaPlus,
} from 'react-icons/fa6';
import { toast } from 'react-toastify';

// ! local imports
import useLoginStore from '../../store/useLoginStore';
import countries from '../../utils/Countries';
import Spinner from '../../utils/Spinner.jsx';
import useUserStore from '../../store/useUserStore';
import useThemeStore from '../../store/useThemeStore';
import {
  sendOtp,
  updateUserProfile,
  verifyOtp,
} from '../../services/user.service';

// * validation Schema
const loginValidationSchema = yup
  .object()
  .shape({
    phoneNumber: yup
      .string()
      .nullable()
      .notRequired()
      .matches(/^\d+$/, 'phone number must be digit')
      .transform((value, originalValue) =>
        originalValue.trim() === '' ? null : value
      ),

    email: yup
      .string()
      .nullable()
      .notRequired()
      .email('please enter valid email')
      .transform((value, originalValue) =>
        originalValue.trim() === '' ? null : value
      ),
  })
  .test(
    'at-least-one',
    'Either email or phone number is required',
    function (value) {
      return !!(value.phoneNumber || value.email);
    }
  );

const otpValidationSchema = yup.object().shape({
  otp: yup
    .string()
    .matches(/^\d{5,6}$/, 'OTP must be 5 or 6 digits')
    .required('OTP is required'),
});

const profileValidationSchema = yup.object().shape({
  username: yup.string().required('username is required'),
  agreed: yup.bool().oneOf([true], 'you must agree to the terms'),
});

const avatars = [
  'https://api.dicebear.com/6.x/avataaars/svg?seed=Felix',
  'https://api.dicebear.com/6.x/avataaars/svg?seed=Aneka',
  'https://api.dicebear.com/6.x/avataaars/svg?seed=Mimi',
  'https://api.dicebear.com/6.x/avataaars/svg?seed=Jasper',
  'https://api.dicebear.com/6.x/avataaars/svg?seed=Luna',
  'https://api.dicebear.com/6.x/avataaars/svg?seed=Zoe',
];

const Login = () => {
  const { step, userPhoneData, setStep, setUserPhoneData, resetLoginState } =
    useLoginStore();
  const otpLength = userPhoneData?.email ? 5 : 6;
  const [phoneNumber, setPhoneNumber] = useState('');
  const [selectedCountry, setSelectedCountry] = useState(countries[0]);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [email, setEmail] = useState('');
  const [profilePicture, setProfilePicture] = useState(null);
  const [selectedAvatar, setSelectedAvatar] = useState(avatars[0]);
  const [profilePictureFile, setProfilePictureFile] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { setUser } = useUserStore();
  const { theme, setTheme } = useThemeStore();

  const {
    register: loginRegister,
    handleSubmit: handleLoginSubmit,
    formState: { errors: loginErrors },
  } = useForm({
    resolver: yupResolver(loginValidationSchema),
  });

  const {
    handleSubmit: handleOtpSubmit,
    formState: { errors: otpErrors },
    setValue: setOtpValue,
  } = useForm({
    resolver: yupResolver(otpValidationSchema),
  });

  const {
    register: profileRegister,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
    watch,
  } = useForm({
    resolver: yupResolver(profileValidationSchema),
  });

  const filterCountries = countries.filter(
    (country) =>
      country.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      country.dialCode.includes(searchTerm)
  );

  const onLoginSubmit = async () => {
    try {
      setLoading(true);
      if (email) {
        const response = await sendOtp(null, null, email);
        if (response.status === 'success') {
          toast.info('OTP is Send to Your Email');
          setUserPhoneData({ email });
          setStep(2);
        }
      } else {
        const response = await sendOtp(phoneNumber, selectedCountry.dialCode);
        if (response.status === 'success') {
          toast.info('OTP is Send to Phone Number');
          setUserPhoneData({
            phoneNumber,
            phonePrefix: selectedCountry.dialCode,
          });
          setStep(2);
        }
      }
    } catch (error) {
      console.log(error);
      setError(error.message || 'failed to send otp');
    } finally {
      setLoading(false);
    }
  };

  const onOtpSubmit = async () => {
    try {
      setLoading(true);
      if (!userPhoneData) {
        throw new Error('Phone or Email data is missing ');
      }
      const otpString = otp.slice(0, otpLength).join('');
      if (otpString.length !== otpLength) {
        setError(`Please enter the ${otpLength}-digit OTP.`);
        return;
      }
      let response;

      if (userPhoneData?.email) {
        response = await verifyOtp(null, null, userPhoneData.email, otpString);
      } else {
        response = await verifyOtp(
          userPhoneData.phoneNumber,
          userPhoneData.phonePrefix,
          null,
          otpString
        );
      }

      if (response.status === 'success') {
        toast.success('OTP Verify Successfully');

        const token = response.data?.token;
        localStorage.setItem('auth_token', token);

        const user = response.data?.user;
        if (user?.username && user?.profilePicture) {
          setUser(user);
          toast.success('welcome back to WhatsApp');
          navigate('/');
          resetLoginState();
        } else {
          setStep(3);
        }
      }
    } catch (error) {
      console.log(error);
      setError(error.message || 'failed to verify otp');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfilePictureFile(file);
      setProfilePicture(URL.createObjectURL(file));
    }
  };

  const onProfileSubmit = async (data) => {
    try {
      setLoading(true);

      const formData = new FormData();
      formData.append('username', data.username);
      formData.append('agreed', data.agreed);

      if (profilePictureFile) {
        formData.append('media', profilePictureFile);
      } else {
        formData.append('profilePicture', selectedAvatar);
      }

      const response = await updateUserProfile(formData);

      if (response.status === 'success') {
        setUser(response.data);

        toast.success('welcome back to WhatsApp');
        navigate('/');
        resetLoginState();
      }
    } catch (error) {
      console.log(error);
      setError(error.message || 'failed to update user Profile');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    const newOtp = [...otp];
    newOtp[index] = value;

    setOtp(newOtp);
    setOtpValue('otp', newOtp.join(''));

    if (value && index < otp.length - 1) {
      document.getElementById(`otp-${index + 1}`).focus();
    }
  };

  const ProgressBar = () => (
    <div
      className={`w-full ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}
        h2.5 mb-6 rounded-full`}
    >
      <div
        className="h-2.5 rounded-full bg-green-500 transition-all duration-500
          ease-in-out"
        style={{ width: `${(step / 3) * 100}%` }}
      ></div>
    </div>
  );

  const handleBack = () => {
    setStep(1);
    setUserPhoneData(null);
    setOtp(['', '', '', '', '', '']);
    setOtpValue('otp', '');
    setError('');
  };

  return (
    <div
      className={`min-h-screen
        ${theme === 'dark' ? 'bg-gray-900' : 'bg-linear-to-br from-green-400 to-blue-500'}
        flex items-center justify-center overflow-hidden p-4`}
    >
      <motion.div
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className={`${theme === 'dark' ? 'bg-gray-800 text-white' : 'bg-white'}
          relative z-10 w-full max-w-md rounded-lg p-6 shadow-2xl md:p-8`}
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            duration: 0.2,
            type: 'spring',
            stiffness: 260,
            damping: 20,
          }}
          className="mx-auto mb-6 flex h-24 w-24 items-center justify-center
            rounded-full bg-green-500"
        >
          <FaWhatsapp className="h-16 w-16 text-white" />
        </motion.div>

        <h1
          className={`mb-6 text-center text-3xl font-bold
            ${theme === 'dark' ? 'text-white' : 'text-gray-800'}`}
        >
          Whatsapp Login
        </h1>
        <ProgressBar />
        {error && <p className="mb-4 text-center text-red-500">{error}</p>}

        {step === 1 && (
          <form
            className="space-y-4"
            onSubmit={handleLoginSubmit(onLoginSubmit)}
          >
            <p
              className={`text-center
              ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'} mb-4`}
            >
              Enter your phone number to receive an OTP
            </p>

            <div className="relative">
              <div className="flex">
                <div className="relative w-1/3">
                  <button
                    type="button"
                    className={`z-10 inline-flex shrink-0 items-center px-4
                    py-2.5 text-center text-sm font-medium ${
                      theme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-gray-100 text-gray-900'
                    } rounded-s-lg border hover:bg-gray-200 focus:right-4
                    focus:ring-gray-100 focus:outline-none`}
                    onClick={() => setShowDropdown(!showDropdown)}
                  >
                    <span>
                      {selectedCountry.flag} {selectedCountry.dialCode}
                    </span>

                    <FaChevronDown className="ml-2" />
                  </button>

                  {showDropdown && (
                    <div
                      className={`absolute z-10 mt-1 w-full
                      ${theme === 'dark' ? 'border-gray-600 bg-gray-700' : 'border-gray-300 bg-white '}
                      max-h-60 overflow-auto rounded-md border shadow-lg`}
                    >
                      <div
                        className={`sticky top-0
                        ${theme === 'dark' ? 'bg-gray-700' : 'bg-white'} p-2`}
                      >
                        <input
                          type="text"
                          placeholder="Search Countries..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className={`w-full border px-2 py-1 ${
                            theme === 'dark'
                              ? 'border-gray-500 bg-gray-600 text-white'
                              : 'border-gray-300 bg-white'
                          } rounded-md text-sm focus:right-2
                          focus:ring-green-500 focus:outline-none`}
                        />
                      </div>
                      {filterCountries.map((country) => {
                        return (
                          <button
                            key={country.alpha2}
                            type="button"
                            className={`w-full px-3 py-2 text-left
                            ${theme === 'dark' ? 'hover:bg-gray-600' : 'bg-gray-100'}
                            focus:bg-gray-100 focus:outline-none`}
                            onClick={() => {
                              setSelectedCountry(country);
                              setShowDropdown(false);
                            }}
                          >
                            {country.flag} {country.dialCode} {country.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="Phone Number"
                  {...loginRegister('phoneNumber')}
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className={`w-2/3 border px-4 py-2 ${
                    theme === 'dark'
                      ? 'border-gray-600 bg-gray-700 text-white'
                      : 'border-gray-300 bg-white'
                  } rounded-md focus:ring-2 focus:ring-green-500
                  focus:outline-none
                  ${loginErrors.phoneNumber ? 'border-red-500' : ''}`}
                />
              </div>
              {loginErrors.phoneNumber && (
                <p className="text-sm text-red-500">
                  {loginErrors.phoneNumber.message}
                </p>
              )}
            </div>

            {/* divider with or */}

            <div className="my-4 flex items-center">
              <div className="h-px grow bg-gray-300" />
              <span className="mx-3 text-sm font-medium text-gray-500">Or</span>
              <div className="h-px grow bg-gray-300" />
            </div>

            {/* email input box */}

            <div
              className={`flex items-center rounded-md border px-3 py-2
              ${theme === 'dark' ? 'border-gray-600 bg-gray-700 ' : 'border-gray-300 bg-white'}`}
            >
              <FaUser
                className={`mr-2 text-gray-400
                ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}
              />

              <input
                type="email"
                placeholder="Email (optional)"
                {...loginRegister('email')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full bg-transparent focus:outline-none
                ${theme === 'dark' ? ' text-white' : 'text-black'}
                ${loginErrors.email ? 'border-red-500' : ''}`}
              />

              {loginErrors.email && (
                <p className="text-sm text-red-500">
                  {loginErrors.email.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full rounded-md bg-green-500 py-2 text-white
                transition hover:bg-green-600"
            >
              {loading ? <Spinner /> : 'Send Otp'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleOtpSubmit(onOtpSubmit)} className="space-y-4">
            <p
              className={`text-center
              ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'} mb-4`}
            >
              Please enter the 5-digit OTP sent to Your
              {userPhoneData ? userPhoneData.phonePrefix : 'Email'}{' '}
              {userPhoneData.phoneNumber && userPhoneData?.phoneNumber}
            </p>
            <div className="flex justify-between">
              {otp.slice(0, otpLength).map((digit, index) => {
                return (
                  <input
                    key={index}
                    id={`otp-${index}`}
                    type="text"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    className={`h-12 w-12 border text-center ${
                      theme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-white text-gray-500'
                    } rounded-md focus:ring-2 focus:ring-green-500
                    focus:outline-none ${otpErrors.otp ? 'border-red-500' : ''}`}
                  />
                );
              })}
            </div>
            {otpErrors.otp && (
              <p className="text-sm text-red-500">{otpErrors.otp.message}</p>
            )}

            <button
              type="submit"
              className="w-full rounded-md bg-green-500 py-2 text-white
                transition hover:bg-green-600"
            >
              {loading ? <Spinner /> : 'Verify Otp'}
            </button>

            <button
              type="button"
              onClick={handleBack}
              className={`mt-2 w-full
              ${theme === 'dark' ? 'text-white-300 bg-gray-700' : 'bg-gray-200 text-gray-700'}
              flex items-center justify-center rounded-md py-2 transition
              hover:bg-gray-300`}
            >
              <FaArrowLeft className="mr-2" />
              Wrong number? Go back
            </button>
          </form>
        )}

        {step === 3 && (
          <form
            onSubmit={handleProfileSubmit(onProfileSubmit)}
            className="space-y-4"
          >
            <div className="mb-4 flex flex-col items-center">
              <div className="relative mb-2 h-24 w-24">
                <img
                  src={profilePicture || selectedAvatar}
                  alt="profile"
                  className="h-full w-full rounded-full object-cover"
                />
                <label
                  htmlFor="profile-picture"
                  className="absolute right-0 bottom-0 cursor-pointer
                    rounded-full bg-green-500 p-2 text-white transition
                    duration-300 hover:bg-green-600"
                >
                  <FaPlus className="h-4 w-4" />
                </label>
                <input
                  type="file"
                  id="profile-picture"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
              <p
                className={`text-sm
                ${theme === 'dark' ? 'text-gray-300' : 'text-gray-500'} mb-2`}
              >
                Choose an Avatar
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {avatars.map((avatar, index) => {
                  return (
                    <img
                      key={index}
                      src={avatar}
                      alt={`Avatar ${index + 1}`}
                      className={`h-12 w-12 transform cursor-pointer
                      rounded-full transition duration-300 ease-in-out
                      hover:scale-110
                      ${selectedAvatar === avatar ? 'ring-2 ring-green-500' : ''}`}
                      onClick={() => setSelectedAvatar(avatar)}
                    />
                  );
                })}
              </div>
            </div>

            <div className="relative">
              <FaUser
                className={`absolute top-1/2 left-3 -translate-y-1/2 transform
                ${theme === 'dark' ? 'text-gray-400' : 'text-gray-400'}`}
              />

              <input
                {...profileRegister('username')}
                type="text"
                placeholder="Username"
                className={`w-full border py-2 pr-3 pl-10 ${
                  theme === 'dark'
                    ? 'border-gray-600 bg-gray-700 text-white'
                    : 'border-gray-300 bg-white'
                } rounded-md text-lg focus:ring-2 focus:ring-green-500
                focus:outline-none`}
              />

              {profileErrors.username && (
                <p className="mt-1 text-sm text-red-500">
                  {profileErrors.username.message}
                </p>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <input
                {...profileRegister('agreed')}
                type="checkbox"
                className={`rounded
                ${theme === 'dark' ? 'bg-gray-700 text-green-500' : 'text-green-500'}
                focus:ring-green-500`}
              />
              <label
                htmlFor="terms"
                className={`text-sm
                ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}
              >
                I agree to the{' '}
                <a href="#" className="text-red-500 hover:underline">
                  Terms and Conditions
                </a>
              </label>

              {profileErrors.agreed && (
                <p className="mt-1 text-sm text-red-500">
                  {profileErrors.agreed.message}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={!watch('agreed') || loading}
              className={`flex w-full transform items-center justify-center
              rounded-md bg-green-500 px-4 py-3 text-lg font-bold text-white
              transition duration-300 ease-in-out hover:scale-105
              ${loading ? 'cursor-not-allowed opacity-50' : ''}`}
            >
              {loading ? <Spinner /> : 'Create Profile'}
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
};

export default Login;

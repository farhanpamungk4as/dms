'use client';

import { useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

interface LoginResponse {
  message: string;
  user?: {
    id: string;
    name: string;
    role: string;
  };
  token?: string;
}

// sfdsf

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  
  const [formData, setFormData] = useState({
    username: '',
    password: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('error');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    setMessage('');

    try {
      console.log('🚀 Starting login process...');
      console.log('📝 Form data:', { username: formData.username, password: '***' });

      // Use the auth hook for login
      const result = await login(formData.username, formData.password);

      if (result.success) {
        console.log('✅ Login successful');
        setMessageType('success');
        setMessage('Login berhasil!');

        // Get redirect URL from search params or default to dashboard
        const redirectUrl = searchParams.get('redirect') || '/dashboard';
        
        setTimeout(() => {
          router.push(redirectUrl);
        }, 1000);
      } else {
        console.log('❌ Login failed:', result.error);
        setMessageType('error');
        setMessage(result.error || 'Login gagal');
      }
    } catch (error) {
      console.error('💥 Login error:', error);
      setMessageType('error');
      setMessage('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Login Form */}
      <div className="flex-1 flex items-center justify-center px-8 py-12 bg-white">
        <div className="max-w-md w-full">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Selamat Datang! 👋
            </h1>
            <h2 className="text-xl text-gray-600 mb-2">di <span className="font-bold">CMS</span></h2>
            <p className="text-gray-500">Silahkan login untuk melanjutkan</p>
          </div>



          {/* Form */}
          <div className="space-y-6">
            {/* Email Field */}
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                className="block w-full px-4 py-3 border border-gray-300 rounded-lg placeholder-gray-400 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                placeholder="Input text"
                value={formData.username}
                onChange={handleInputChange}
                disabled={isLoading}
              />
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  className="block w-full px-4 py-3 border border-gray-300 rounded-lg placeholder-gray-400 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  placeholder="Input text"
                  value={formData.password}
                  onChange={handleInputChange}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <span className="text-sm text-gray-500 hover:text-gray-700">
                    {showPassword ? 'Hide' : 'Show'}
                  </span>
                </button>
              </div>
            </div>

            {/* Remember Me and Forgot Password */}
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900">
                  Ingat saya
                </label>
              </div>
              <div className="text-sm">
                <a href="#" className="font-medium text-orange-600 hover:text-orange-500">
                  Lupa password?
                </a>
              </div>
            </div>

            {/* Error/Success Message */}
            {message && (
              <div
                className={`p-3 rounded-lg text-sm ${
                  messageType === 'success'
                    ? 'bg-green-50 text-green-800 border border-green-200'
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}
              >
                {message}
                {messageType === 'success' && (
                  <div className="mt-1 text-xs text-green-600">
                    Mengarahkan ke dashboard...
                  </div>
                )}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isLoading}
              className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:bg-orange-400 disabled:cursor-not-allowed transition-colors duration-200"
            >
              {isLoading ? (
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : null}
              {isLoading ? 'Masuk...' : 'MASUK'}
            </button>
          </div>
        </div>
      </div>

      {/* Right Side - Image */}
      <div className="flex-1 relative overflow-hidden bg-gradient-to-br from-orange-400 via-red-500 to-pink-600">
        {/* HD Background Image */}
        <img
          src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2671&q=80"
          alt="Professional Team Working"
          className="w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        
        {/* Subtle gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-tr from-orange-600/40 via-transparent to-pink-500/30"></div>
        
        {/* Logo */}
        <div className="absolute top-8 left-8 z-20">

        </div>
        
        {/* Content overlay */}
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="text-center text-white p-8 max-w-md">

          </div>
        </div>
        
        {/* Beautiful decorative elements */}
        <div className="absolute top-20 right-16 w-24 h-24 rounded-full bg-gradient-to-br from-yellow-300/30 to-orange-400/40 backdrop-blur-sm shadow-xl animate-pulse"></div>
        
        <div className="absolute bottom-32 right-12 w-32 h-32 rounded-full bg-gradient-to-br from-pink-300/25 to-red-400/35 backdrop-blur-md shadow-2xl"></div>
        
        <div className="absolute top-1/2 right-8 w-16 h-16 rounded-full bg-gradient-to-br from-white/20 to-orange-200/30 backdrop-blur-sm shadow-lg"></div>
        
        <div className="absolute bottom-16 left-1/3 w-20 h-20 rounded-full bg-gradient-to-br from-orange-200/20 to-yellow-300/25 backdrop-blur-sm shadow-xl"></div>
        
        <div className="absolute top-32 right-1/3 w-12 h-12 rounded-full bg-gradient-to-br from-white/30 to-pink-200/40 backdrop-blur-md shadow-lg animate-bounce" style={{animationDuration: '3s'}}></div>
        
        {/* Floating particles effect */}
        <div className="absolute top-1/4 left-1/4 w-3 h-3 rounded-full bg-white/40 animate-ping"></div>
        <div className="absolute bottom-1/3 right-1/4 w-2 h-2 rounded-full bg-yellow-300/60 animate-pulse"></div>
        <div className="absolute top-2/3 left-1/2 w-4 h-4 rounded-full bg-orange-300/50 animate-bounce" style={{animationDelay: '1s', animationDuration: '2s'}}></div>
      </div>
    </div>
  );
}

// Loading fallback component
function LoginLoading() {
  return (
    <div className="min-h-screen flex">
      <div className="flex-1 flex items-center justify-center px-8 py-12 bg-white">
        <div className="max-w-md w-full space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded-md mb-4"></div>
            <div className="h-6 bg-gray-200 rounded-md mb-6 w-3/4"></div>
            <div className="h-12 bg-gray-200 rounded-lg mb-4"></div>
            <div className="h-12 bg-gray-200 rounded-lg mb-4"></div>
            <div className="h-12 bg-gray-200 rounded-lg"></div>
          </div>
        </div>
      </div>
      <div className="flex-1 bg-gray-200 animate-pulse"></div>
    </div>
  );
}

// Main page component
export default function LoginPage() {
  return (
    <Suspense fallback={<LoginLoading />}>
      <LoginForm />
    </Suspense>
  );
}
'use client';

import { useState } from 'react';
import { usePaymentDemo } from '@/hooks/usePaymentDemo';
import ResponseDisplay from '@/components/ResponseDisplay';
import PaymentStatus from '@/components/PaymentStatus';
import WalletConnect from '@/components/WalletConnect';
import Toast from '@/components/Toast';

export default function DemoPage() {
  const {
    paymentStatus,
    apiResponse,
    isLoading,
    paymentStatusMessage,
    requestHeaders,
    walletProvider,
    usePrivateKey,
    setUsePrivateKey,
    makeRequest,
    startOver,
    handleWalletConnected,
    handleWalletDisconnected,
  } = usePaymentDemo();

  const [showToast, setShowToast] = useState(false);

  const handleComposerClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setShowToast(true);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Toast Notification */}
      <Toast
        message="Coming Soon"
        isVisible={showToast}
        onClose={() => setShowToast(false)}
      />

      {/* Navigation Bar */}
      <nav className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <span className="text-xl font-bold text-pink-600">Push x402</span>
            </div>
            <div className="flex items-center gap-6">
              <a
                href="#"
                onClick={handleComposerClick}
                className="text-gray-600 hover:text-pink-600 text-sm transition-colors"
              >
                Composer
              </a>
              <a href="/demo" className="text-pink-600 font-medium text-sm">Demo</a>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-pink-600 text-sm transition-colors">
                GitHub
              </a>
              <a
                href="https://www.npmjs.com/package/push-x402?activeTab=readme"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-600 hover:text-pink-600 text-sm transition-colors"
              >
                NPM
              </a>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">x402 Payment Protocol Demo</h1>
          <p className="text-lg text-pink-600">HTTP 402 on Push Chain</p>
        </div>

        {/* Payment Mode Toggle */}
        <div className="mb-6 bg-gray-50 border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={usePrivateKey}
                  onChange={(e) => setUsePrivateKey(e.target.checked)}
                  className="w-4 h-4 text-pink-600 rounded focus:ring-pink-500"
                />
                <span className="text-sm font-medium text-gray-700">
                  Seamless Mode (Private Key)
                </span>
              </label>
              <p className="text-xs text-gray-500 mt-1 ml-6">
                {usePrivateKey 
                  ? 'Payments are processed automatically using server-side private key'
                  : 'Payments require wallet approval'}
              </p>
            </div>
          </div>
        </div>

        {/* Wallet Connect - Only show if not using private key */}
        {!usePrivateKey && (
          <WalletConnect
            onWalletConnected={handleWalletConnected}
            onDisconnect={handleWalletDisconnected}
          />
        )}

        {/* Action Button */}
        <div className="mb-8">
          <button
            onClick={makeRequest}
            disabled={isLoading || (!usePrivateKey && !walletProvider)}
            className="bg-pink-600 text-white px-6 py-3 rounded-lg hover:bg-pink-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Processing Payment...' : 'Make Request'}
          </button>
          {paymentStatusMessage && (
            <p className="mt-2 text-sm text-gray-600">{paymentStatusMessage}</p>
          )}
          {!usePrivateKey && !walletProvider && (
            <p className="mt-2 text-sm text-amber-600">Please connect your wallet to make a request</p>
          )}
          {usePrivateKey && (
            <p className="mt-2 text-sm text-pink-600">✓ Seamless mode: Payments will be processed automatically</p>
          )}
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column - API Response */}
          <div>
            <ResponseDisplay apiResponse={apiResponse} />
          </div>

          {/* Right Column - Payment Status and Info */}
          <div>
            <PaymentStatus
              paymentStatus={paymentStatus}
              requestHeaders={requestHeaders}
              onStartOver={startOver}
            />
          </div>
        </div>
      </main>
    </div>
  );
}


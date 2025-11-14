'use client';

interface PaymentStatusProps {
  paymentStatus: {
    success: boolean;
    txHash?: string;
    error?: string;
  } | null;
  requestHeaders: Record<string, string>;
  onStartOver: () => void;
}

export default function PaymentStatus({ paymentStatus, requestHeaders, onStartOver }: PaymentStatusProps) {
  const getExplorerUrl = (txHash: string) => {
    // Push Chain donut testnet explorer
    return `https://donut.push.network/tx/${txHash}`;
  };

  return (
    <div className="space-y-6">
      {/* Payment Successful Card */}
      <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
        <div className="flex items-center gap-3 mb-4">
          {paymentStatus?.success && (
            <svg className="w-6 h-6 text-pink-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          )}
          <h2 className="text-xl font-semibold text-gray-900">Payment Successful</h2>
        </div>

        {!paymentStatus && (
          <p className="text-gray-500">No payment processed yet.</p>
        )}

        {paymentStatus?.success && (
          <>
            <p className="text-gray-700 mb-4">
              Payment verified and settled. The protected resource has been delivered.
            </p>
            
            {/* Server-Side Processing Indicator */}
            <div className="mb-4 flex items-center gap-2 text-sm text-gray-600">
              <svg className="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span>Server-Side - Payment processed using ethers.js</span>
            </div>

            {paymentStatus.txHash && (
              <div className="mb-4">
                <div className="text-sm font-medium text-gray-700 mb-2">TRANSACTION HASH:</div>
                <div className="font-mono text-sm text-gray-900 break-all mb-2">
                  {paymentStatus.txHash}
                </div>
                <a
                  href={getExplorerUrl(paymentStatus.txHash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 text-sm"
                >
                  View on Explorer →
                </a>
              </div>
            )}

            {/* Facilitator Contract Info */}
            <div className="mb-4 p-3 bg-gray-100 rounded border border-gray-200">
              <div className="text-sm font-medium text-gray-700 mb-2">FACILITATOR CONTRACT:</div>
              <div className="space-y-1 text-xs text-gray-600">
                <div>Address: <span className="font-mono text-gray-900">0x30C833dB38be25869B20FdA61f2ED97196Ad4aC7</span></div>
                <div>Chain ID: <span className="font-mono text-gray-900">42101</span></div>
                <div>Network: <span className="font-mono text-gray-900">push</span></div>
              </div>
            </div>

            <button
              onClick={onStartOver}
              className="mt-4 bg-pink-600 text-white px-4 py-2 rounded hover:bg-pink-700 transition-colors"
            >
              Start Over →
            </button>
          </>
        )}

        {paymentStatus && !paymentStatus.success && (
          <div className="text-red-600">
            <p className="font-medium mb-2">Payment Failed</p>
            <p className="text-sm">{paymentStatus.error}</p>
          </div>
        )}
      </div>

      {/* Request Headers Card */}
      <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
        <h2 className="text-xl font-semibold mb-4 text-gray-900">Request Headers</h2>
        <pre className="bg-gray-100 p-4 rounded text-xs overflow-x-auto text-gray-800 font-mono">
          {Object.keys(requestHeaders).length > 0
            ? JSON.stringify(requestHeaders, null, 2)
            : 'No headers sent yet'}
        </pre>
      </div>

      {/* How x402Axios works Card */}
      <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
        <h2 className="text-xl font-semibold mb-4 text-gray-900">How x402Axios works</h2>
        <ol className="space-y-3 text-sm text-gray-700 list-decimal list-inside">
          <li>
            <strong>Initial Request:</strong> Tries to access resource (no payment)
          </li>
          <li>
            <strong>402 Response:</strong> Server responds with payment requirements
          </li>
          <li>
            <strong>Automatic Payment:</strong> SDK processes payment via facilitator
          </li>
          <li>
            <strong>Retry with Proof:</strong> Request retried with payment proof header
          </li>
          <li>
            <strong>Success:</strong> Protected resource delivered after verification
          </li>
        </ol>
      </div>
    </div>
  );
}


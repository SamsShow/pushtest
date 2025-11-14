'use client';

interface ResponseDisplayProps {
  apiResponse: {
    status: number;
    statusText: string;
    headers: Record<string, string>;
    responseTime: {
      total: number;
      verification: number;
      settlement: number;
      apiProcessing: number;
    };
  } | null;
}

export default function ResponseDisplay({ apiResponse }: ResponseDisplayProps) {
  if (!apiResponse) {
    return (
      <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
        <h2 className="text-xl font-semibold mb-4 text-gray-900">API Response</h2>
        <p className="text-gray-500">No response yet. Click "Make Request" to start.</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
      <h2 className="text-xl font-semibold mb-4 text-gray-900">API Response</h2>
      
      <div className="mb-6">
        <div className={`text-3xl font-bold mb-2 ${
          apiResponse.status === 200 ? 'text-pink-600' : 
          apiResponse.status === 402 ? 'text-amber-600' : 
          'text-gray-900'
        }`}>
          STATUS: {apiResponse.status} {apiResponse.statusText}
        </div>
        {apiResponse.status === 200 && (
          <div className="mt-2 text-xs text-gray-500 italic">
            Note: The SDK automatically intercepted the initial 402 Payment Required response, processed the payment, and retried the request. The browser network tab only shows the final 200 response.
          </div>
        )}
      </div>

      <div className="mb-6 space-y-2">
        <div className="text-sm font-medium text-gray-700">RESPONSE TIME:</div>
        <div className="space-y-1 text-sm text-gray-600">
          <div>Total: {apiResponse.responseTime.total}ms</div>
          <div>Verification: {apiResponse.responseTime.verification}ms</div>
          <div>Settlement: {apiResponse.responseTime.settlement}ms</div>
          <div>API Processing: {apiResponse.responseTime.apiProcessing}ms</div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-sm font-medium text-gray-700">RESPONSE HEADERS:</div>
        <pre className="bg-gray-100 p-4 rounded text-xs overflow-x-auto text-gray-800 font-mono">
          {JSON.stringify(apiResponse.headers, null, 2)}
        </pre>
      </div>
    </div>
  );
}


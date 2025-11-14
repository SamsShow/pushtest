import { NextRequest, NextResponse } from 'next/server';
import { createX402Client } from 'push-x402';

export async function POST(request: NextRequest) {
  try {
    const privateKey = process.env.WALLET_PRIVATE_KEY;

    if (!privateKey) {
      return NextResponse.json(
        { error: 'WALLET_PRIVATE_KEY not configured in environment variables' },
        { status: 500 }
      );
    }

    // Track payment status and timing
    let paymentStatusMessage = '';
    let paymentProof: any = null;
    let verificationTime = 0;
    let settlementTime = 0;
    let paymentStartTime = 0;
    let paymentEndTime = 0;
    let transactionTime = 0;

    // Get the base URL from the request
    const protocol = request.headers.get('x-forwarded-proto') || 'http';
    const host = request.headers.get('host') || 'localhost:3000';
    const baseURL = `${protocol}://${host}`;

    // Create x402 client with private key for seamless payments
    // SDK now calls facilitator contract directly - no payment endpoint needed!
    // SDK automatically reads from environment variables (PUSH_X402_*) if set
    // All config options are optional - SDK uses sensible defaults
    const client = createX402Client({
      privateKey: privateKey,
      // facilitatorAddress, chainId, and pushChainRpcUrl have defaults or can use env vars
      // Can also use network: 'push-testnet' or 'push-mainnet' preset
      debug: process.env.NODE_ENV === 'development', // Enable debug logging in dev
      onPaymentStatus: (status: string) => {
        paymentStatusMessage = status;
        console.log('[Payment status]:', status);
        
        // Track payment processing timing
        if (status.includes('Processing payment') || status.includes('Payment required')) {
          paymentStartTime = Date.now();
        }
        if (status.includes('Transaction sent') || status.includes('waiting for confirmation')) {
          // Transaction is being sent
        }
        if (status.includes('confirmed') || status.includes('Payment complete') || status.includes('successful')) {
          paymentEndTime = Date.now();
          if (paymentStartTime > 0) {
            transactionTime = paymentEndTime - paymentStartTime;
          }
        }
        
        // Extract timing information from status messages if available
        const verificationMatch = status.match(/[Vv]erification[:\s]+(\d+)\s*ms/i);
        if (verificationMatch) {
          verificationTime = parseInt(verificationMatch[1]);
        }
        const settlementMatch = status.match(/[Ss]ettlement[:\s]+(\d+)\s*ms/i);
        if (settlementMatch) {
          settlementTime = parseInt(settlementMatch[1]);
        }
      },
    });

    const startTime = Date.now();

    // Make request to protected endpoint using full URL
    const protectedUrl = `${baseURL}/api/protected/weather`;
    console.log('[Making request to]:', protectedUrl);
    console.log('[Expected flow]: Request → 402 Payment Required → SDK processes payment → Retry with proof → 200 OK');
    
    // Track the initial request (before SDK intercepts)
    const requestStartTime = Date.now();
    const response = await client.get(protectedUrl);
    const requestEndTime = Date.now();
    
    console.log(`[Request completed]: ${response.status} ${response.statusText} in ${requestEndTime - requestStartTime}ms`);
    console.log('[Note]: The SDK automatically intercepted the 402, processed payment, and retried. The browser only sees the final 200 response.');

    // Extract payment proof from response if available
    const responseAny = response as any;
    
    // Check response config for payment proof
    if (responseAny.config?.x402PaymentProof) {
      paymentProof = responseAny.config.x402PaymentProof;
    }
    
    // Check for payment proof in response data
    if (responseAny.data?.paymentProof && !paymentProof) {
      paymentProof = responseAny.data.paymentProof;
    }
    
    // Check response headers for payment response
    const paymentProofHeader = response.headers['x-payment-response'];
    if (paymentProofHeader && !paymentProof) {
      try {
        paymentProof = JSON.parse(Buffer.from(paymentProofHeader, 'base64').toString());
      } catch (e) {
        // Ignore parsing errors
      }
    }
    
    // If we still don't have payment proof, check if there's a transaction hash in the response
    if (!paymentProof && responseAny.config) {
      const possibleProof = responseAny.config.metadata?.paymentProof || 
                           responseAny.config.x402Proof ||
                           responseAny.config._x402PaymentProof;
      if (possibleProof) {
        paymentProof = possibleProof;
      }
    }

    // Extract verification and settlement times from headers (if provided by protected endpoint)
    const verificationTimeHeader = response.headers['x-verification-time'];
    const settlementTimeHeader = response.headers['x-settlement-time'];
    
    // Use actual timing if available, otherwise calculate from transaction time
    if (verificationTimeHeader) {
      verificationTime = parseInt(verificationTimeHeader);
    } else if (transactionTime > 0) {
      // Estimate: verification is typically faster, settlement includes confirmation
      verificationTime = Math.max(100, Math.floor(transactionTime * 0.3)); // ~30% for verification
    }
    
    if (settlementTimeHeader) {
      settlementTime = parseInt(settlementTimeHeader);
    } else if (transactionTime > 0) {
      // Settlement includes transaction confirmation time
      settlementTime = Math.max(100, Math.floor(transactionTime * 0.7)); // ~70% for settlement
    }

    // If we still don't have timing, use transaction time split
    if (verificationTime === 0 && settlementTime === 0 && transactionTime > 0) {
      verificationTime = Math.max(100, Math.floor(transactionTime * 0.3));
      settlementTime = Math.max(100, transactionTime - verificationTime);
    }

    return NextResponse.json({
      status: response.status,
      statusText: response.statusText,
      data: response.data,
      headers: response.headers,
      paymentProof: paymentProof,
      verificationTime: verificationTime || 0,
      settlementTime: settlementTime || 0,
      paymentStatusMessage: paymentStatusMessage,
      transactionTime: transactionTime,
    });
  } catch (error: any) {
    console.error('Payment request error:', error);
    console.error('Error details:', {
      message: error.message,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      config: error.config?.url,
      method: error.config?.method,
    });
    return NextResponse.json(
      {
        error: error.message || 'Failed to process payment request',
        details: error.response?.data || error.message,
        status: error.response?.status,
        url: error.config?.url,
      },
      { status: 500 }
    );
  }
}

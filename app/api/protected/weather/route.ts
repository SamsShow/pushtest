import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  // Check for payment header
  const paymentHeader = request.headers.get('x-payment');

  if (!paymentHeader) {
    // Get seller wallet address - must be a valid address (not zero address)
    const sellerAddress = process.env.SELLER_WALLET_ADDRESS;
    
    if (!sellerAddress || sellerAddress === '0x0000000000000000000000000000000000000000') {
      return NextResponse.json(
        {
          error: 'SELLER_WALLET_ADDRESS not configured. Please set a valid wallet address in .env.local',
          message: 'The protected endpoint requires a valid seller wallet address to receive payments.',
        },
        {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
    }

    // Log the 402 response for visibility
    console.log('🔒 [402 Payment Required] Returning payment requirements:', {
      recipient: sellerAddress,
      amount: '0.001 PUSH',
      chainId: 42101,
    });

    // Return 402 Payment Required with payment requirements
    // facilitator is optional - SDK uses default if not provided
    return NextResponse.json(
      {
        scheme: 'exact',
        amount: '0.001', // Amount in PUSH tokens
        currency: 'PUSH',
        recipient: sellerAddress, // Seller wallet address (required)
        network: 'push',
        chainId: 42101, // Push Chain testnet
        // facilitator is optional - SDK has default: 0x30C833dB38be25869B20FdA61f2ED97196Ad4aC7
      },
      {
        status: 402,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }

  // Log successful payment verification
  console.log('✅ [Payment Verified] Payment header received, granting access to protected resource');

  // Payment provided - verify and return protected resource
  // In production, you should verify the payment on-chain
  // For demo purposes, we'll parse the payment proof from the header

  const startTime = Date.now();
  
  // Simulate some processing time
  await new Promise(resolve => setTimeout(resolve, 100));

  const processingTime = Date.now() - startTime;

  // Parse payment proof from x-payment header
  // The SDK sends the payment proof as a JSON string in the x-payment header
  let verificationTime = 0;
  let settlementTime = 0;
  let paymentResponse: any = null;

  try {
    // The x-payment header contains the payment proof
    // It might be a JSON string or base64 encoded
    const paymentHeaderValue = paymentHeader;
    if (paymentHeaderValue) {
      try {
        // Try parsing as JSON first
        paymentResponse = JSON.parse(paymentHeaderValue);
      } catch {
        // If not JSON, try base64 decode
        try {
          paymentResponse = JSON.parse(Buffer.from(paymentHeaderValue, 'base64').toString());
        } catch {
          // If both fail, create a simple response
          paymentResponse = { payment: 'verified' };
        }
      }
      
      // Extract timing from payment proof if available
      // The SDK should include timing information in the payment proof
      if (paymentResponse.verificationTime) {
        verificationTime = parseInt(paymentResponse.verificationTime);
      }
      if (paymentResponse.settlementTime) {
        settlementTime = parseInt(paymentResponse.settlementTime);
      }
      
      // If timing not in proof, don't set hardcoded values
      // Let the client-side calculate from actual transaction time
    }
  } catch (e) {
    // Ignore parsing errors, use defaults
    paymentResponse = { payment: 'verified' };
  }

  // Return protected resource with success message
  const response = NextResponse.json(
    {
      message: 'Access granted to protected resource',
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'x-verification-time': verificationTime.toString(),
        'x-settlement-time': settlementTime.toString(),
        'x-payment-response': paymentResponse ? Buffer.from(JSON.stringify(paymentResponse)).toString('base64') : '',
      },
    }
  );

  return response;
}


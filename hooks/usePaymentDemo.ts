'use client';

import { useState } from 'react';
import { createX402Client } from 'push-x402';
// ethers.js is now lazy-loaded by the SDK - no need to import it here

interface PaymentStatus {
  success: boolean;
  txHash?: string;
  error?: string;
}

interface ApiResponse {
  status: number;
  statusText: string;
  data: any;
  headers: Record<string, string>;
  responseTime: {
    total: number;
    verification: number;
    settlement: number;
    apiProcessing: number;
  };
}

export function usePaymentDemo() {
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | null>(null);
  const [apiResponse, setApiResponse] = useState<ApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [paymentStatusMessage, setPaymentStatusMessage] = useState<string>('Ready');
  const [requestHeaders, setRequestHeaders] = useState<Record<string, string>>({});
  const [walletProvider, setWalletProvider] = useState<any>(null);
  const [usePrivateKey, setUsePrivateKey] = useState<boolean>(true); // Default to private key for seamless flow

  const makeRequest = async () => {
    // Use private key mode (seamless) if enabled, otherwise require wallet
    if (!usePrivateKey && !walletProvider) {
      setPaymentStatus({
        success: false,
        error: 'Please connect your wallet first',
      });
      setPaymentStatusMessage('Error: Please connect your wallet');
      return;
    }

    setIsLoading(true);
    setPaymentStatus(null);
    setApiResponse(null);
    setPaymentStatusMessage('Initializing request...');
    setRequestHeaders({});

    const startTime = Date.now();
    let verificationTime = 0;
    let settlementTime = 0;

    try {
      let response;
      
      if (usePrivateKey) {
        // For seamless mode: Make initial request client-side to show 402 in network tab
        // Then process payment server-side, then retry with proof
        
        // Step 1: Make initial request (will get 402) - visible in browser network tab
        setPaymentStatusMessage('Making initial request...');
        const initialResponse = await fetch('/api/protected/weather');
        
        if (initialResponse.status === 402) {
          // Got 402 - now visible in network tab!
          console.log('✅ [402 Visible] Browser network tab will show 402 Payment Required');
          setPaymentStatusMessage('402 Payment Required - Processing payment...');
          
          const paymentRequirements = await initialResponse.json();
          console.log('[Payment requirements]:', paymentRequirements);
          
          // Step 2: Process payment server-side with private key
          const paymentResponse = await fetch('/api/process-payment', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(paymentRequirements),
          });

          const paymentResult = await paymentResponse.json();

          if (paymentResult.error || !paymentResult.success) {
            setPaymentStatus({
              success: false,
              error: paymentResult.error || 'Payment processing failed',
            });
            setPaymentStatusMessage(`Error: ${paymentResult.error || 'Payment failed'}`);
            setIsLoading(false);
            return;
          }

          // Step 3: Retry request with payment proof - visible in network tab as 200
          setPaymentStatusMessage('Retrying request with payment proof...');
          const finalResponse = await fetch('/api/protected/weather', {
            headers: {
              'X-PAYMENT': JSON.stringify(paymentResult.paymentProof),
            },
          });

          const finalData = await finalResponse.json();
          const totalTime = Date.now() - startTime;
          
          verificationTime = paymentResult.verificationTime || 0;
          settlementTime = paymentResult.settlementTime || 0;
          const apiProcessingTime = totalTime - verificationTime - settlementTime;

          // Extract response headers
          const responseHeaders: Record<string, string> = {};
          finalResponse.headers.forEach((value, key) => {
            responseHeaders[key.toLowerCase()] = value;
          });

          setApiResponse({
            status: finalResponse.status || 200,
            statusText: finalResponse.statusText || 'OK',
            data: finalData,
            headers: responseHeaders,
            responseTime: {
              total: totalTime,
              verification: verificationTime,
              settlement: settlementTime,
              apiProcessing: apiProcessingTime,
            },
          });

          // Extract payment info
          if (paymentResult.paymentProof) {
            setPaymentStatus({
              success: true,
              txHash: paymentResult.paymentProof.txHash,
            });
            setPaymentStatusMessage('Payment successful');
          } else {
            setPaymentStatus({
              success: true,
            });
            setPaymentStatusMessage('Request successful');
          }

          // Set request headers
          setRequestHeaders({
            'X-PAYMENT': 'Automatically handled by x402Axios',
          });
        } else {
          // Unexpected response
          setPaymentStatus({
            success: false,
            error: `Unexpected status: ${initialResponse.status}`,
          });
          setPaymentStatusMessage(`Error: Unexpected response ${initialResponse.status}`);
        }
        
        setIsLoading(false);
        return;
      } else {
        // Use wallet provider mode (requires user approval)
        const client = createX402Client({
          baseURL: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000',
          walletProvider: walletProvider,
          facilitatorAddress: '0x30C833dB38be25869B20FdA61f2ED97196Ad4aC7',
          chainId: 42101,
          pushChainRpcUrl: 'https://evm.rpc-testnet-donut-node1.push.org/',
          onPaymentStatus: (status: string) => {
            setPaymentStatusMessage(status);
            console.log('[Payment status]:', status);
          },
        });

        // Make request to protected endpoint
        const protectedUrl = '/api/protected/weather';
        console.log('[Making request to]:', protectedUrl);
        
        response = await client.get(protectedUrl);
      }
      
      const totalTime = Date.now() - startTime;

      // Extract response headers
      const responseHeaders: Record<string, string> = {};
      if (response.headers) {
        Object.entries(response.headers).forEach(([key, value]) => {
          responseHeaders[key.toLowerCase()] = String(value);
        });
      }

      // Extract timing from headers
      const verificationTimeHeader = response.headers['x-verification-time'];
      const settlementTimeHeader = response.headers['x-settlement-time'];
      
      if (verificationTimeHeader) {
        verificationTime = parseInt(verificationTimeHeader);
      }
      if (settlementTimeHeader) {
        settlementTime = parseInt(settlementTimeHeader);
      }
      const apiProcessingTime = totalTime - verificationTime - settlementTime;

      setApiResponse({
        status: response.status || 200,
        statusText: response.statusText || 'OK',
        data: response.data,
        headers: responseHeaders,
        responseTime: {
          total: totalTime,
          verification: verificationTime,
          settlement: settlementTime,
          apiProcessing: apiProcessingTime,
        },
      });

      // Extract payment proof from response config
      const responseAny = response as any;
      let paymentProof = null;
      
      if (responseAny.config?.x402PaymentProof) {
        paymentProof = responseAny.config.x402PaymentProof;
      } else if (responseAny.data?.paymentProof) {
        paymentProof = responseAny.data.paymentProof;
      }

      // Extract payment info from response
      if (paymentProof) {
        setPaymentStatus({
          success: true,
          txHash: paymentProof.txHash,
        });
        setPaymentStatusMessage('Payment successful');
      } else {
        setPaymentStatus({
          success: true,
        });
        setPaymentStatusMessage('Request successful');
      }

      // Set request headers
      setRequestHeaders({
        'X-PAYMENT': 'Automatically handled by x402Axios',
      });
    } catch (error: any) {
      setPaymentStatus({
        success: false,
        error: error.message || 'Unknown error occurred',
      });
      setPaymentStatusMessage(`Error: ${error.message || 'Unknown error'}`);
    } finally {
      setIsLoading(false);
    }
  };

  const startOver = () => {
    setPaymentStatus(null);
    setApiResponse(null);
    setPaymentStatusMessage('Ready');
    setRequestHeaders({});
  };

  const handleWalletConnected = (provider: any) => {
    setWalletProvider(provider);
  };

  const handleWalletDisconnected = () => {
    setWalletProvider(null);
    setPaymentStatus(null);
    setApiResponse(null);
    setPaymentStatusMessage('Ready');
    setRequestHeaders({});
  };

  return {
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
  };
}

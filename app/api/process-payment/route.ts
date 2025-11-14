import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const privateKey = process.env.WALLET_PRIVATE_KEY;

    if (!privateKey) {
      return NextResponse.json(
        { error: 'WALLET_PRIVATE_KEY not configured in environment variables' },
        { status: 500 }
      );
    }

    const paymentRequirements = await request.json();
    
    // Track payment status and timing
    let paymentStatusMessage = '';
    let paymentProof: any = null;
    let verificationTime = 0;
    let settlementTime = 0;
    let paymentStartTime = 0;
    let paymentEndTime = 0;
    let transactionTime = 0;

    // Track payment status messages
    paymentStatusMessage = 'Processing payment on blockchain...';

    // Process payment directly using facilitator contract
    const recipient = paymentRequirements.recipient || paymentRequirements.payTo;
    const amount = paymentRequirements.amount || paymentRequirements.maxAmountRequired;

    if (!recipient || !amount) {
      return NextResponse.json(
        { error: 'Missing recipient or amount in payment requirements' },
        { status: 400 }
      );
    }

    paymentStartTime = Date.now();
    
    try {
      // Process payment using facilitator contract directly (same as SDK does)
      const { ethers } = await import('ethers');
      const provider = new ethers.JsonRpcProvider('https://evm.rpc-testnet-donut-node1.push.org/');
      const wallet = new ethers.Wallet(privateKey, provider);
      
      const facilitatorAddress = paymentRequirements.facilitator || '0x30C833dB38be25869B20FdA61f2ED97196Ad4aC7';
      const facilitatorAbi = [
        "function facilitateNativeTransfer(address recipient, uint256 amount) external payable"
      ];
      
      const contract = new ethers.Contract(facilitatorAddress, facilitatorAbi, wallet);
      const amountWei = ethers.parseEther(amount.toString());
      
      console.log('[Processing payment]', { recipient, amount, facilitatorAddress });
      
      const gasEstimate = await contract.facilitateNativeTransfer.estimateGas(
        recipient,
        amountWei,
        { value: amountWei }
      );
      
      const tx = await contract.facilitateNativeTransfer(recipient, amountWei, {
        value: amountWei,
        gasLimit: gasEstimate
      });
      
      console.log('[Transaction sent]:', tx.hash);
      
      const receipt = await tx.wait();
      const network = await provider.getNetwork();
      
      paymentEndTime = Date.now();
      transactionTime = paymentEndTime - paymentStartTime;

      // Calculate timing
      if (verificationTime === 0 && settlementTime === 0 && transactionTime > 0) {
        verificationTime = Math.max(100, Math.floor(transactionTime * 0.2)); // ~20% for verification
        settlementTime = Math.max(100, transactionTime - verificationTime); // Rest for settlement
      }

      const paymentProof = {
        scheme: paymentRequirements.scheme || 'exact',
        amount: amount.toString(),
        currency: paymentRequirements.currency || 'PUSH',
        recipient: recipient,
        facilitator: facilitatorAddress,
        network: paymentRequirements.network || 'push',
        chainId: network.chainId.toString(),
        txHash: tx.hash,
        timestamp: Date.now(),
        blockNumber: receipt.blockNumber,
      };

      return NextResponse.json({
        success: true,
        paymentProof: paymentProof,
        verificationTime: verificationTime || 0,
        settlementTime: settlementTime || 0,
        transactionTime: transactionTime,
        paymentStatusMessage: paymentStatusMessage || 'Payment processed successfully',
      });
    } catch (error: any) {
      console.error('Payment processing error:', error);
      return NextResponse.json(
        {
          success: false,
          error: error.message || 'Payment processing failed',
        },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('Process payment error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to process payment',
      },
      { status: 500 }
    );
  }
}



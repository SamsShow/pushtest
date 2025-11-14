# x402 Payment Protocol Demo

A Next.js demo application showcasing the x402 payment protocol flow on Push Chain using the `push-x402` SDK.

## Features

- **Protected API Endpoint**: Demonstrates a resource protected by HTTP 402 Payment Required
- **Automatic Payment Processing**: Uses `push-x402` SDK to automatically handle payments
- **Real-time Status Updates**: Shows payment status, transaction hash, and response metrics
- **Beautiful UI**: Clean, modern interface matching the x402 protocol demo design

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.local.example .env.local
   ```
   
   Then edit `.env.local` and add your wallet private key:
   ```
   WALLET_PRIVATE_KEY=your_private_key_here
   ```

   **⚠️ WARNING**: Never commit your private key to version control!

3. **Run the development server:**
   ```bash
   npm run dev
   ```

4. **Open the demo:**
   Navigate to [http://localhost:3000/demo](http://localhost:3000/demo)

## How It Works

1. **Initial Request**: The demo makes a request to the protected endpoint `/api/protected/weather`
2. **402 Response**: The server responds with `402 Payment Required` and payment requirements
3. **Automatic Payment**: The `push-x402` SDK automatically:
   - Detects the 402 response
   - Processes payment via the public facilitator
   - Creates payment proof with transaction hash
   - Retries the request with payment proof
4. **Success**: The protected resource is delivered after payment verification

## Project Structure

```
├── app/
│   ├── api/
│   │   ├── protected/
│   │   │   └── weather/
│   │   │       └── route.ts      # Protected API endpoint
│   │   └── make-payment-request/
│   │       └── route.ts          # API route for payment requests
│   ├── demo/
│   │   └── page.tsx              # Demo page
│   └── layout.tsx                 # Root layout
├── components/
│   ├── ResponseDisplay.tsx       # API response display component
│   └── PaymentStatus.tsx         # Payment status component
├── hooks/
│   └── usePaymentDemo.ts         # Payment demo hook
└── .env.local                    # Environment variables (not in git)
```

## API Endpoints

### `GET /api/protected/weather`

Protected endpoint that requires payment via x402 protocol.

- **Without payment**: Returns `402 Payment Required` with payment requirements
- **With payment**: Returns success message with protected resource

### `POST /api/make-payment-request`

Internal API route that handles payment requests using the SDK.

- Uses `WALLET_PRIVATE_KEY` from environment variables
- Creates x402 client and makes request to protected endpoint
- Returns response with payment proof and metrics

## Technologies

- **Next.js 16**: React framework with App Router
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first CSS framework
- **push-x402**: x402 payment protocol SDK
- **axios**: HTTP client (used by push-x402)

## Notes

- The wallet private key is used server-side only (in API routes)
- Payment processing happens automatically via the public facilitator
- Transaction verification times are simulated for demo purposes
- In production, you should verify payments on-chain

## License

MIT

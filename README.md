# Anchor — Web Portals

> Part of the **[Anchor](https://github.com/osaamasaleem)** decentralized academic credential platform.

This repository contains the web-based portals for the Anchor ecosystem — a landing page and role-specific interfaces for universities (issuers) and employers/verifiers to interact with blockchain-anchored academic credentials.

---

## Overview

Anchor is a decentralized academic credential system built on the **Polygon Amoy Testnet**, using **W3C Verifiable Credentials** for tamper-proof, privacy-preserving certificate issuance and verification — without relying on any central authority.

This repo houses the **frontend portals**:

| Portal | Description |
|---|---|
| Landing Page (`index.html`) | Entry point — directs users to the Issuer or Verifier portal |
| Issuer Portal (`admin-portal/`) | University-side interface to issue credentials to graduates |
| Verifier Portal (`verifier-portal/`) | Employer/third-party interface to scan and verify credentials via QR code |

---

## Screenshots

### Issuer Portal

<table>
  <tr>
    <td align="center"><img src="screenshots/Login/Issuer Login.png" width="280"/><br/><sub>Issuer Login</sub></td>
    <td align="center"><img src="screenshots/Issuer Side Dashboard.png" width="280"/><br/><sub>Dashboard</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/Issue Credential Screen.png" width="280"/><br/><sub>Issue Credential</sub></td>
    <td align="center"><img src="screenshots/Successful Issuance Screen.png" width="280"/><br/><sub>Successful Issuance</sub></td>
  </tr>
</table>

### Verifier Portal

<table>
  <tr>
    <td align="center"><img src="screenshots/Verifier Welcome Page.png" width="280"/><br/><sub>Welcome Page</sub></td>
    <td align="center"><img src="screenshots/Verifier Page.png" width="280"/><br/><sub>QR Scan Page</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/Verifier Details1.png" width="280"/><br/><sub>Verification Result</sub></td>
    <td align="center"><img src="screenshots/Verifier Details2.png" width="280"/><br/><sub>Credential Details</sub></td>
  </tr>
</table>

---

## Tech Stack

- **HTML5 / CSS3 / Vanilla JavaScript** — lightweight, no framework dependency
- **Web3.js** — interacts with the Polygon smart contract from the browser
- **MetaMask** — wallet-based authentication for issuer actions
- **QR Code scanning** — credential presentation via `anchor-wallet` mobile app
- **REST API** — communicates with `anchor-backend` for credential data

---

## System Architecture

```
┌─────────────────────────────────────────────────────┐
│                  anchor-portals                     │
│                                                     │
│  index.html ──► Issuer Portal (admin-portal/)       │
│             └──► Verifier Portal (verifier-portal/) │
└────────────────────┬────────────────────────────────┘
                     │ REST API
                     ▼
              anchor-backend
             (Node.js + MongoDB)
                     │
                     ▼
           Polygon Amoy Testnet
           (AnchorRegistry Smart Contract)
                     ▲
                     │ QR Scan / VP Presentation
              anchor-wallet
              (React Native / Expo)
```

---

## Getting Started

These are static HTML/JS files — no build step required.

### Prerequisites

- [MetaMask](https://metamask.io/) browser extension installed
- MetaMask configured for **Polygon Amoy Testnet**:
  - Network Name: `Polygon Amoy Testnet`
  - RPC URL: `https://rpc-amoy.polygon.technology`
  - Chain ID: `80002`
  - Currency Symbol: `MATIC`
- `anchor-backend` running locally or deployed

### Running Locally

```bash
git clone https://github.com/osaamasaleem/anchor-portals.git
cd anchor-portals
```

Open `index.html` in your browser, or serve with any static file server:

```bash
npx serve .
```

### Configuration

In the JavaScript files, update the backend API base URL:

```js
const API_BASE_URL = "http://localhost:5000"; // or your deployed URL
```

---

## Portal Walkthrough

### Issuer Portal
- University staff connect their MetaMask wallet
- The backend verifies the institution's on-chain status via `AnchorRegistry` before allowing access
- Staff fill in graduate details (name, degree, graduation year, etc.)
- A W3C Verifiable Credential is issued and linked to the student's wallet address

### Verifier Portal
- Employer scans a QR code presented from the student's `anchor-wallet` app
- The Verifiable Presentation is decoded and validated
- Contract state on Polygon is checked to confirm the credential is authentic and unrevoked

---

## Related Repositories

| Repo | Description |
|---|---|
| [`anchor-backend`](https://github.com/osaamasaleem/anchor-backend) | Node.js/Express API — credential management and smart contract interaction |
| [`anchor-wallet`](https://github.com/osaamasaleem/anchor-wallet) | React Native mobile app — student credential wallet with QR presentation |

---

## Project Context

Anchor is a Final Year Project developed at **Foundation University Islamabad (FUSST Campus)** for the BS Information Technology program. It addresses credential fraud and slow manual verification in academic institutions by leveraging blockchain immutability and decentralized identity standards.

---

## License

This project is for academic purposes. All rights reserved.
